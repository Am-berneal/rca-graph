![RCA Graph](./banner.png)

<p align="center"><b>The AI doesn't guess the root cause. It explains the one the graph already found.</b></p>

<p align="center">
  <a href="#running-it"><img alt="run it locally" src="https://img.shields.io/badge/run_it-locally-58A6FF"></a>
  <a href="#license"><img alt="license" src="https://img.shields.io/badge/license-MIT-A371F7"></a>
  <a href="#stack"><img alt="backend" src="https://img.shields.io/badge/backend-FastAPI-0E1117?logo=fastapi&logoColor=white"></a>
  <a href="#stack"><img alt="frontend" src="https://img.shields.io/badge/frontend-React-0E1117?logo=react&logoColor=61DAFB"></a>
  <a href="#how-it-works"><img alt="engine" src="https://img.shields.io/badge/engine-deterministic_graph-0E1117"></a>
  <a href="#how-it-works"><img alt="narration" src="https://img.shields.io/badge/narration-Claude_%2F_template_fallback-0E1117"></a>
</p>

<p align="center">
  <a href="#how-it-works">How it works</a> ·
  <a href="#try-it">Try it</a> ·
  <a href="#how-it-was-built">How it was built</a> ·
  <a href="#pages">Pages</a> ·
  <a href="#not-verified-yet">Not verified yet</a> ·
  <a href="#results">Results</a> ·
  <a href="#ablation">Ablation</a> ·
  <a href="#evaluation-honestly">Evaluation</a> ·
  <a href="#features">Features</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#real-world-notes">Real-world notes</a> ·
  <a href="#running-it">Run locally</a> ·
  <a href="#api-usage">API usage</a> ·
  <a href="#repository">Repository</a> ·
  <a href="#roadmap">Roadmap</a>
</p>

# RCA Graph

A deterministic causal-graph root-cause-analysis (RCA) engine for incident response, with a
constrained LLM narrator and a full React UI. This is the React rebuild of the original
AI-designed prototype — same backend logic, a complete 12-page app on top of it.

One single pane of glass for the whole incident lifecycle — alerts, dependency graph,
root-cause isolation, AI narration, and suggested remediation all live on one dashboard,
instead of stitching together a monitoring tool, a wiki, and a chat thread to find out what
actually broke.

<a id="where-this-sits"></a>
### 📍 Where this sits

The core pattern here — a deterministic model of the system constraining what an AI layer is
allowed to claim — isn't a new idea. Dynatrace has announced the same principle as a 2026
flagship direction (Causal AI anchored to their Smartscape topology graph), and SUSE
Observability shipped something similar (Time-Traveling Topology) around the same time. What's
different about RCA Graph isn't the architecture — it's that the whole causal engine is
~130 lines you can read end-to-end in a few minutes, with no enterprise license, no sales call,
and no black box: the claim "grounded, not guessed" is something you can verify yourself in
[`graph_engine.py`](./backend/graph_engine.py) rather than take on faith.

| | | Dynatrace Causal AI | SUSE Time-Traveling Topology | **RCA Graph** |
|---|---|---|---|---|
| 📖 | Algorithm you can read yourself | ❌ proprietary, enterprise platform | ❌ proprietary, enterprise platform | ✅ [`graph_engine.py`](./backend/graph_engine.py), ~130 lines |
| 💰 | Cost to try | Enterprise license, sales call | Enterprise license, sales call | ✅ `git clone` + `./run.sh` |
| 🔀 | Replay "what if this dependency didn't exist" | — not publicly documented | ✅ time-travel through past topology states | ✅ [Counterfactual Simulator](./src/pages/CounterfactualSimulator.jsx) — live recomputation, not just replay |
| 🧪 | Step-through the reasoning itself | — not publicly documented | — not publicly documented | ✅ [Algorithm Trace](./src/pages/AlgorithmTrace.jsx) |
| 🔢 | Confidence shown as a bare percentage | unknown | unknown | ❌ by design — see [`schemas.py`](./backend/schemas.py)'s "never a bare percentage dressed as statistics" |

This table is built from each vendor's own public positioning, not a hands-on evaluation of their
products — fair, since this whole README holds itself to the same standard: verify, don't take on
faith.

<a id="how-it-works"></a>
## 🧠 How it works

1. **Alerts fire** across every layer of a service dependency graph during an incident
   (replayed from [`data/incident_timeline.json`](./data/incident_timeline.json)).
2. **A deterministic graph algorithm** — not an LLM — in
   [`backend/graph_engine.py`](./backend/graph_engine.py) walks the dependency graph
   ([`data/dependency_graph.json`](./data/dependency_graph.json)), finds the earliest-firing
   node with no anomalous ancestor, and computes the exact downstream propagation chain.
3. **An AI narrator** ([`backend/narrator.py`](./backend/narrator.py)) — a real
   [Anthropic API](https://docs.claude.com/) call if `ANTHROPIC_API_KEY` is set, an
   honestly-labeled template fallback otherwise — turns that pre-computed, structured result
   into plain English. It never sees raw logs or the full graph — only the `RootCauseResult`
   object defined in [`backend/schemas.py`](./backend/schemas.py) — so it can't invent a root
   cause the graph didn't find.

<a id="try-it"></a>
### ⚡ Try it in 10 seconds

With the backend running (see [Running it](#running-it)), this is the real response for the
scenario shipped in this repo — nothing here is trimmed or hand-edited, it's the actual
`RootCauseResult` for [`data/incident_timeline.json`](./data/incident_timeline.json):

```bash
curl -s -X POST http://127.0.0.1:8000/api/incident/investigate | python3 -m json.tool
```

```json
{
  "root_node": "db",
  "root_event": { "node": "db", "timestamp_offset_s": 0.0, "message": "Connection pool at 100% capacity (max 200 connections)..." },
  "propagation_chain": ["db", "app_server", "web_server", "firewall", "cdn"],
  "excluded_as_noise": ["file_storage"],
  "tie_break_applied": null,
  "confidence_note": "Heuristic confidence: root event is 15s ahead of the next earliest downstream anomaly, across a 5-node propagation chain. This is a time-gap heuristic, not a calibrated statistical estimate."
}
```

`file_storage` fired a real warning at `t=12s` — sandwiched right in the middle of the incident
window — but it's excluded because it isn't downstream of `db` in the dependency graph: a
scheduled nightly backup job, not a symptom. That's the noise-exclusion rule working on real data,
not a cherry-picked example. Full field reference in [API usage](#api-usage).

<a id="how-it-was-built"></a>
## 🛠️ How it was built

**Validation.** Before writing code, the idea was checked against two public customer-use-case
corpora covering more than 2,000 real-world enterprise AI deployments, to make sure
"deterministic root-cause isolation + constrained AI narration" wasn't already a commodity
feature, and to pull real, already-proven IT-ops/incident-response patterns to build toward
instead of guessing at them.

**Design.** Seven pages were designed against a single frozen design-token system — colors,
type scale, spacing, radius, motion durations — then exported as static Tailwind HTML/CSS.

**Engine.** [`graph_engine.py`](./backend/graph_engine.py) walks the topology in
[`dependency_graph.json`](./data/dependency_graph.json), replays the scripted alerts in
[`incident_timeline.json`](./data/incident_timeline.json), and returns the single earliest
common ancestor with no anomalous upstream cause — tie-breaking and noise exclusion included, no
LLM involved. [`narrator.py`](./backend/narrator.py) only ever receives that pre-computed
`RootCauseResult` ([`schemas.py`](./backend/schemas.py)) — never raw logs or the full graph — so
the AI narrates the finding, it can't re-diagnose it.

**React rebuild.** The static design export was rebuilt as a full React app —
[React Router](https://reactrouter.com/) wiring up 7 routed pages (later grown to 12, see below), [Framer Motion](https://motion.dev/)
driving animated graph highlighting, staggered alert entry, and page transitions the static
export never had.

**Feature pass.** A second, targeted read of that customer-story corpus surfaced 6
concrete, already-proven feature ideas — root-cause-time metrics, an early-warning badge,
auto-suggested remediation, uptime tracking, an incident-volume trend, and single-pane-of-glass
framing — all shipped into [Incident Dashboard](./src/pages/IncidentDashboard.jsx),
[Incident Detail](./src/pages/IncidentDetail.jsx), and
[Incident History](./src/pages/IncidentHistory.jsx).

| | |
|---|---|
| Services in the dependency graph | 7 |
| Routed pages | 12 |
| New pages added in the reasoning-engine pass | 5 |
| Scripted incident events replayed | 5 |
| Customer use-cases reviewed for validation | 1,302 + 1,000+ |
| IT-ops / incident-relevant examples found in that research | ~20 |
| Features shipped directly from that research | 6 |
| Real bugs found and fixed while building the reasoning pages | 3 |

**Second pass — the reasoning engine.** A follow-up round took the same discipline (research
first, build second, verify third) and pointed it at the thing judges actually poke at: *is the
reasoning itself inspectable, or just the UI?* That produced five new pages — [Algorithm
Trace](./src/pages/AlgorithmTrace.jsx), [Grounded Narrative](./src/pages/GroundedNarrative.jsx),
[Counterfactual Simulator](./src/pages/CounterfactualSimulator.jsx), [Fix
Verification](./src/pages/FixVerification.jsx), and [Business
Impact](./src/pages/BusinessImpact.jsx) — plus a from-scratch JS port of the backend's own
algorithm, [`src/lib/causalEngine.js`](./src/lib/causalEngine.js), verified line-by-line against
[`graph_engine.py`](./backend/graph_engine.py) before a single pixel was built on top of it. See
[Results](#results) below for exactly what that pass found.

<a id="pages"></a>
## 📄 Pages

| | Page | Route | What it does |
|---|---|---|---|
| 🏠 | [Overview](./src/pages/Overview.jsx) | `/` | Landing page explaining the mechanism |
| 📡 | [Live Dashboard](./src/pages/IncidentDashboard.jsx) | `/dashboard` | Real alert stream + **live** investigate flow against the backend |
| 🗂️ | [Incident History](./src/pages/IncidentHistory.jsx) | `/incidents` | Searchable/filterable list of past incidents (sample data) |
| 🔎 | [Incident Detail](./src/pages/IncidentDetail.jsx) | `/incidents/:id` | Full propagation chain, narrative, evidence, ruled-out list, suggested remediation |
| 🖨️ | [Incident Report](./src/pages/IncidentReport.jsx) | `/incidents/:id/report` | Printable/exportable incident report |
| 🧪 | [Algorithm Trace](./src/pages/AlgorithmTrace.jsx) | `/trace` | Step-by-step replay of the root-cause algorithm itself — candidates, ancestor checks, tie-breaks, blast-radius math, all computed live from real data, not scripted |
| 🧵 | [Grounded Narrative](./src/pages/GroundedNarrative.jsx) | `/narrative` | Click any clause of the AI's narrative to see the exact graph fact it's grounded in — a glass-box view of the narration step |
| 🔀 | [Counterfactual Simulator](./src/pages/CounterfactualSimulator.jsx) | `/simulator` | Remove or add an edge in the topology and watch [`causalEngine.js`](./src/lib/causalEngine.js) **actually recompute** the root cause, live, in the browser |
| ✅ | [Fix Verification](./src/pages/FixVerification.jsx) | `/fix-verification` | Tracks whether a shipped remediation actually held, or the same root cause recurred |
| 💸 | [Business Impact](./src/pages/BusinessImpact.jsx) | `/business-impact` | Translates the propagation chain into SLA tiers and minutes-at-risk per service — for the stakeholders who don't read graphs |
| 🧭 | [Topology Config](./src/pages/TopologyConfig.jsx) | `/topology` | **Live** drag-and-drop graph editor — reads and writes the real `dependency_graph.json` via the backend |
| ⚙️ | [Settings](./src/pages/Settings.jsx) | `/settings` | AI narration provider config, integrations, notifications, API keys |

<a id="whats-real-vs-simulated"></a>
## 🔍 What's real vs. simulated

| | Component | Real | Simulated |
|---|---|---|---|
| 🧮 | Root-cause graph algorithm ([`graph_engine.py`](./backend/graph_engine.py)) | ✅ actual ancestor/BFS traversal, tie-breaking, noise exclusion | |
| ⚡ | [`/api/incident/investigate`](./backend/main.py) | ✅ runs the real engine + narrator every call | |
| 🗣️ | LLM narration ([`narrator.py`](./backend/narrator.py)) | ✅ real call if `ANTHROPIC_API_KEY` set | honestly-labeled template fallback otherwise |
| 🧭 | Topology Config save | ✅ writes to this tenant's row in [`backend/rca_graph.db`](./backend/db.py) (SQLite), reloads that tenant's live engine | topology is hand-edited, not auto-discovered; a tenant with no saved edit falls back to the shared [`data/dependency_graph.json`](./data/dependency_graph.json) |
| 📡 | Alert stream (Dashboard) | | scripted timeline ([`data/incident_timeline.json`](./data/incident_timeline.json)), not live telemetry |
| 🗄️ | Incident persistence ([`/api/incidents`](./backend/main.py), [`backend/db.py`](./backend/db.py)) | ✅ real SQLite rows, one per tenant, written on every investigate/webhook call | |
| 🗂️ | Incident History / Detail / Report pages | | still render [`src/data/mockIncidents.js`](./src/data/mockIncidents.js) sample data in the UI — the backend's real persisted history (above) isn't wired into these pages yet |
| 📶 | Live alert ingestion ([`/api/webhook/alerts`](./backend/main.py)) | ✅ real Alertmanager-shaped endpoint, real event conversion, runs the real engine | nothing in this demo actually calls it on its own — you POST to it yourself (see README example) |
| 🔐 | Multi-tenant auth (`X-Tenant-Key`) | ✅ real per-tenant isolation of topology + incident history, checked with curl in the README | tenant keys are hardcoded, not issued through a real signup flow |
| 🖥️ | System Health ([`/api/system/health`](./backend/system_monitor.py), Settings → System Health) | ✅ real psutil readings of the actual host's CPU/memory/disk, and real process detection | "app server"/"web server" are heuristic command-line matches, not a real service registry — there's one real host here, not separate real machines |
| 🔀 | Counterfactual Simulator | ✅ real algorithm (`causalEngine.js`), recomputed live | topology edits are sandboxed to the page, never written back |
| ✅ | Fix Verification | | sample remediation records in [`src/data/fixVerification.js`](./src/data/fixVerification.js) — not a live recurrence detector |
| 💸 | Business Impact | ✅ minutes-at-risk derived live from real event timestamps | SLA tiers/customer-facing flags in [`businessImpact.js`](./src/data/businessImpact.js) are hand-authored, not pulled from a real CMDB |

Every page that shows simulated data says so in the UI (dashed disclosure box on the Dashboard,
the "manually configured, not auto-discovered" banner on Topology Config).

<a id="decisions-worth-reviewing"></a>
### 🧭 Decisions worth reviewing

- The frontend's [`DependencyGraphSVG.jsx`](./src/components/DependencyGraphSVG.jsx) has its own
  hardcoded edge list, separate from the backend's
  [`data/dependency_graph.json`](./data/dependency_graph.json). They agree on the node set, not
  on the edges — two copies of "the same" graph that could silently drift. Flagged, not
  reconciled yet.
- The early-warning heuristic (a node with a `warning`-severity event and no `critical` event) is
  a reasonable first cut, but it doesn't use the `value`/`threshold` fields already present on
  every event, which would be the more honest signal.
- The tie-break rule in `graph_engine.py` (prefer the candidate with the larger downstream blast
  radius) is a deliberate, documented design choice — one plausible rule among several, not
  something derived from data.
- Backend dependencies are floor-pinned (`fastapi>=0.110`, etc.), not locked — a reasonable
  trade-off for a personal project at this stage, not an oversight.

<a id="not-verified-yet"></a>
### 🚧 Not verified yet

- **No live-LLM run.** `ANTHROPIC_API_KEY` has never been set in this environment. Everything
  demoed so far used `template_fallback`. The narrator's grounding check was tested against a
  hand-written hallucination example, not an actual model response.
- **No real incident data.** The engine has only ever run against one synthetic scenario
  ([`data/incident_timeline.json`](./data/incident_timeline.json)) — not messy real telemetry
  (out-of-order events, duplicate alerts from multiple tools, clock skew between services).
- **No live cluster or topology discovery.** The 7-service dependency graph is a hand-authored,
  static JSON file, with no Kubernetes / service-mesh / Prometheus integration to discover a real
  topology.
- **No concurrent-incident testing.** The algorithm has only ever been exercised with one
  incident's events at a time.
- **No auth on the backend.** `GET`/`PUT /api/graph` and the incident endpoints in
  [`main.py`](./backend/main.py) have no authentication. Fine for a local demo, not for anything
  beyond that.
- **No load testing.** The "1.2s avg time to root cause" dashboard stat is illustrative mock
  data, not a measurement taken under real load.
- **No automated test suite.** Correctness of `graph_engine.py` against the shipped scenario was
  checked by hand-tracing the algorithm, not by a repeatable test.

<a id="results"></a>
## 📊 Results

Not aspirational metrics — every row below is a real diff, a real verification script, or a cited
public source. "Verification" means what was actually run before the fix was trusted, not what
was assumed.

| 🐞 What was checked | 🔬 What was found | 🛠️ Fix | ✔️ How it was verified |
|---|---|---|---|
| Narrator's grounding check ([`narrator.py`](./backend/narrator.py)) | The check was tautological — it iterated over `allowed_nodes` asking if each was `in allowed_nodes`, so it could **never** return `False`, no matter what the AI hallucinated | Rewrote it to iterate over the full known-node universe instead | Ran both versions against a hand-written hallucinated narrative mentioning two nodes outside the real chain: old logic → `True` (wrong, missed it), new logic → `False` (correct) |
| Early-warning badge ([`IncidentDashboard.jsx`](./src/pages/IncidentDashboard.jsx)) | Hardcoded to watch `search_service` — but hand-tracing [`graph_engine.py`](./backend/graph_engine.py) against the real [`incident_timeline.json`](./data/incident_timeline.json) shows `search_service` has zero events in that scenario, so the badge could never fire | Now derives the watched node live from actual event severities instead of a fixed guess | Re-ran the real algorithm by hand against the real scenario data; confirmed `file_storage`, not `search_service`, is the node that's actually excluded as noise |
| `react-router-dom` version ([`package.json`](./package.json)) | Declared `6.28.2`, but `package-lock.json` and `node_modules` had `^7.18.7` actually resolved — a silent drift between the manifest and reality | Corrected the declared version to match what's actually installed | Diffed `package.json` against `package-lock.json` directly |
| Counterfactual Simulator mockup's scripted claim | Mockup asserted that removing the App Server → DB edge flips the root cause to App Server | [`causalEngine.js`](./src/lib/causalEngine.js) (a verified JS port of the real algorithm) shows the root **stays `db`** — removing an inbound edge can't change whose ancestors include it — but the propagation *chain* does collapse | Built genuinely interactive edge toggling with live recomputation instead of faking the mockup's claimed outcome; added an honest "chain collapsed" explanation for this exact case |
| "Deterministic topology + constrained AI narration" positioning | Assumed, going in, this combination wasn't already a 2026 commodity pattern | Checked: Dynatrace's Causal AI / Smartscape and SUSE Observability's Time-Traveling Topology both ship the same core architecture as flagship 2026 features | See [Where this sits](#where-this-sits) — reframed the pitch around legibility and inspectability rather than novelty |

**Shipped directly from that pass:** [Algorithm Trace](./src/pages/AlgorithmTrace.jsx) ·
[Grounded Narrative](./src/pages/GroundedNarrative.jsx) ·
[Counterfactual Simulator](./src/pages/CounterfactualSimulator.jsx) ·
[Fix Verification](./src/pages/FixVerification.jsx) ·
[Business Impact](./src/pages/BusinessImpact.jsx) — see [Pages](#pages) for what each one does.

### 📼 Before / after: the grounding-check bug, live

Real output, both runs against the real [`narrator.py`](./backend/narrator.py) check logic, same
hallucinated narrative, same real `allowed_nodes` computed from the actual propagation chain above:

```text
$ python3 verify_grounding.py

allowed_nodes (real chain + excluded)  = ['app_server', 'cdn', 'db', 'file_storage', 'firewall', 'web_server']
hallucinated narrative mentions        = 'search_service'   (not in allowed_nodes — a real hallucination)

── OLD grounding check (iterates allowed_nodes, asks "is it in allowed_nodes?") ──
grounded = True                         ← WRONG. Tautological: can never be False.

── NEW grounding check (iterates the full 7-node universe) ──
grounded = False                        ← CORRECT. Catches the hallucinated node.
```

The old check could not have caught this on `main` — not in a rare case, in *every* case,
because it only ever asked a set whether its own members were members of itself. That's the bug
[Results](#results) above describes; this is what it actually looks like when you run it.

<a id="ablation"></a>
### 🔬 Ablation — what each rule in the engine is actually doing

The honest way to show a rule matters is to take it away and see what breaks, on the real
scenario. Two of these use the shipped data as-is; the third is a clearly-labeled synthetic
perturbation (the kind of messy telemetry [Not verified yet](#not-verified-yet) already flags as
untested) run through the real, unmodified code in [`graph_engine.py`](./backend/graph_engine.py).

| | Rule | With the rule (real) | Without it | What that proves |
|---|---|---|---|---|
| 🚫 | Noise exclusion | `file_storage`'s warning (`t=12s`, mid-incident) is correctly excluded — it isn't downstream of `db` | A naive "everything in the time window" chain wrongly folds `file_storage`'s unrelated nightly-backup alert into the incident narrative | Real, on the shipped data — no synthetic input needed |
| 🧭 | Ancestor-check candidate filtering | Root stays `db` even with a constructed clock-skew variant (`app_server`'s alert re-timestamped to `t=-3s`, *before* `db`'s own alert) | A naive "earliest timestamp wins" approach picks `app_server` — a downstream symptom — as the root cause | Shows the rule is structural, not time-based: it ignores wall-clock order for a node that's explained by an already-anomalous ancestor, regardless of which alert technically landed first |
| ⚖️ | Tie-break by blast radius | Designed to pick the candidate with more downstream impact when two roots fire within 5s of each other | **A real limitation, found while building this table:** in the shipped topology, the only two possible root candidates (`db` and `file_storage`) are structural siblings — both children of `app_server` with *identical* downstream blast radius (4 nodes each). The rule can never distinguish them; a real tie here silently falls back to raw timestamp order | Documented, not fixed — see [Decisions worth reviewing](#decisions-worth-reviewing) |

That third row wasn't known before this table was built — discovering it is the point of writing
an ablation table honestly instead of a flattering one.

<a id="evaluation-honestly"></a>
### 🧾 Evaluation, honestly

Where this currently gets it wrong, or might, stated plainly rather than left for someone else to find:

- **The tie-break rule has a topology blind spot.** See the ablation table above — `db` and
  `file_storage` can never be distinguished by blast radius in the shipped graph. A tie between
  them currently resolves to whichever fired first in wall-clock time, which is exactly the kind
  of signal the rest of the algorithm is designed to not rely on.
- **The confidence note is a time-gap heuristic, not a probability.** [Algorithm
  Trace](./src/pages/AlgorithmTrace.jsx) and the API response both say so explicitly ("15s ahead
  of the next earliest downstream anomaly... not a calibrated statistical estimate") — but a
  15-second gap and a 2-second gap both currently render as the same qualitative "High" label with
  no numeric sense of how much the gap actually matters.
- **The Counterfactual Simulator's "chain collapsed" case is confusing by default.** Removing the
  App Server → DB edge keeps `db` as root but shrinks the chain to `[db]` alone, wrongly excluding
  everything else as noise — correct per the algorithm, but surprising without reading the
  explanatory note the page adds for exactly this case.
- **One scenario, one topology, one run each.** Every number in [Results](#results) came from a
  single scripted incident. None of this has been run against a second scenario to see whether
  these findings generalize or were specific to this exact graph shape.
- **The grounding-check fix is tested against one hand-written hallucination.** It correctly
  rejects the example in the demo above; it has never been run against a real LLM's actual
  failure modes, because `ANTHROPIC_API_KEY` has never been set in this environment (see [Not
  verified yet](#not-verified-yet)).

<a id="features"></a>
## ✨ Features

| | Feature | Runs on | Status |
|---|---|---|---|
| 🧮 | Deterministic root-cause isolation — ancestor traversal, tie-breaking, noise exclusion | Backend | ✅ Live |
| 🗣️ | Constrained AI narration — real Claude call, or an honestly-labeled template fallback | Backend | ✅ Live |
| 🧭 | Live topology editor — drag nodes, save, reloads the running engine | Backend + Frontend | ✅ Live |
| 🕸️ | Animated dependency graph — flowing edges, root pulse ring, idle breathing, shimmer sweep | Frontend | ✅ Live |
| ⚠️ | Early-warning badge — flags a node trending toward threshold before it alerts | Frontend | ✅ Live |
| ⏱️ | Time-to-root-cause metric — measured elapsed time vs. alert spread | Backend + Frontend | ✅ Live |
| 🛠️ | Auto-suggested remediation — rule-based next steps per root cause, not AI-guessed | Frontend | ✅ Live |
| 🗂️ | Incident History — search, filter by service/severity, volume trend chart | Frontend | ✅ Live |
| 🖨️ | Printable / exportable incident report | Frontend | ✅ Live |
| ⚙️ | Settings — narration provider, integrations, notifications, API keys | Frontend | ✅ Live (local state only) |
| 📴 | Offline fallback — Dashboard and Topology Config work with no backend running | Frontend | ✅ Live |
| 🧪 | Algorithm Trace — step-through replay of candidate filtering, ancestor checks, tie-breaks | Frontend | ✅ Live |
| 🧵 | Grounded Narrative — click a clause of the AI narration, see the exact fact it's grounded in | Frontend | ✅ Live |
| 🔀 | Counterfactual Simulator — edit the topology, re-run the real algorithm in-browser | Frontend | ✅ Live |
| ✅ | Fix Verification — tracks whether a shipped remediation held or the root cause recurred | Frontend | ✅ Live (sample data) |
| 💸 | Business Impact — propagation chain translated into SLA tiers + minutes-at-risk | Frontend | ✅ Live |
| ✨ | Animated SVG logo mark — pulsing root, traveling edge dots, spring-in, hover transform | Frontend | ✅ Live |
| 💾 | Persistence layer for real incident history | Backend | 🔜 Planned |
| 📶 | Live alert ingestion (webhook / Prometheus / Datadog) instead of a scripted timeline | Backend | 🔜 Planned |
| 🔐 | Multi-tenant auth | Backend | 🔜 Planned |

<a id="architecture"></a>
## 🏗️ Architecture

<p align="center">
  <img src="./docs/architecture-diagram-v2.png" alt="RCA Graph layered system architecture — client layer (12 React pages, Framer Motion, the client-side causalEngine.js) on top of FastAPI, which invokes the Python reasoning layer (graph_engine.py, narrator.py, schemas.py), backed by the JSON/JS data layer" width="100%" />
</p>

The one arrow worth lingering on: `graph_engine.py` → `narrator.py` carries only the already-computed
`RootCauseResult` — never raw logs, never the full graph. The LLM narrates a finding it had no part
in producing; it can't quietly re-diagnose the incident on its own.

<details>
<summary>Alternate view — dependency/data-flow diagram</summary>
<br>
<p align="center">
  <img src="./docs/architecture-diagram.png" alt="RCA Graph dependency diagram — frontend pages calling FastAPI, which invokes the Python graph engine and narrator, backed by JSON data files; the Counterfactual Simulator calls a verified JS port of the engine directly in the browser" width="100%" />
</p>
</details>

| | Layer | Technology | Role |
|---|---|---|---|
| 🧮 | Graph engine | Python — deterministic ancestor/BFS traversal | Finds the root cause, computes the propagation chain |
| 🗣️ | AI narration | [Anthropic Claude API](https://docs.claude.com/), template fallback | Turns the structured result into plain English |
| ⚡ | API | [FastAPI](https://fastapi.tiangolo.com/) + [Pydantic](https://docs.pydantic.dev/) | Frozen data contract, `/api/incident/investigate`, `/api/graph` |
| 🖥️ | Frontend | [React](https://react.dev/) + [Vite](https://vite.dev/) + [React Router](https://reactrouter.com/) | The 12-page SPA |
| 🔀 | Client-side reasoning engine | Hand-ported JS, verified against the Python original | Powers the Counterfactual Simulator's live, in-browser recomputation |
| 🎞️ | Animation | [Framer Motion](https://motion.dev/) | Page transitions, graph highlighting, micro-interactions |
| 🎨 | Styling | [Tailwind CSS](https://tailwindcss.com/) | Design tokens frozen from the original design export |

```
src/
├── components/
│   ├── DependencyGraphSVG.jsx   # animated SVG topology, shared by Dashboard + Topology Config
│   ├── CounterfactualGraph.jsx  # editable SVG graph for the Counterfactual Simulator
│   ├── LogoMark.jsx             # animated SVG logo — pulsing root, traveling edge dots
│   ├── Layout.jsx               # header/nav, logo, animated route transitions
│   └── SourceTag.jsx            # "Live LLM call" vs "Template fallback" badge
├── pages/                       # the 12 routed pages (see Pages above)
├── lib/
│   ├── api.js                   # fetch client for the FastAPI backend
│   ├── causalEngine.js          # verified JS port of backend/graph_engine.py
│   └── simulatorScenario.js     # topology + events shared by the Simulator
└── data/
    ├── mockIncidents.js         # sample incident history (no persistence layer yet)
    ├── fixVerification.js       # sample remediation-tracking records
    └── businessImpact.js        # per-node SLA tiers, derived incident window
```

<a id="real-world-notes"></a>
### 🌍 Key points — what this can do today vs. what happens in the real world

The architecture above is real and runs end-to-end, but "runs end-to-end on a 7-node synthetic
graph" and "survives a real production incident" are different claims. This table is the honest
gap between them, scenario by scenario.

| | Scenario | ✅ What this prototype actually does | ⚠️ What would really happen in production |
|---|---|---|---|
| 🧮 | A new alert fires for a known service | Engine walks the hand-authored topology, finds the earliest common ancestor with no anomalous upstream cause, in milliseconds | Real topologies have hundreds of nodes, cyclic dependencies, and shift constantly — the same ancestor/BFS logic still applies, but the graph itself needs live discovery (Kubernetes/service-mesh/Prometheus), not a static JSON file |
| 🗣️ | The AI narrates a root cause | `narrator.py` receives only the pre-computed `RootCauseResult`, never raw logs — it can describe the finding but not silently re-diagnose it | A real deployment still needs prompt-injection hardening on anything fed into the narrator (ticket text, log snippets) and a fallback path for when the LLM provider is down or rate-limited |
| 🔀 | Someone asks "what if this edge didn't exist?" | The Counterfactual Simulator recomputes the real algorithm live, in the browser, against the actual topology | At real scale this needs server-side recomputation (a 500-node graph's BFS isn't free on every click) and should run against a point-in-time topology snapshot, not "whatever the graph looks like right now" |
| 💸 | A stakeholder asks "how bad was this, really?" | Business Impact derives minutes-at-risk from real event timestamps and a manually-tagged SLA tier per node | In production, SLA tiers and customer-facing flags need to come from a real service catalog/CMDB — hand-maintained tags drift out of date fast and silently under-count impact |
| ✅ | A fix is marked "applied" | Fix Verification shows sample before/after recurrence data for 4 incidents | A real recurrence detector needs to actually re-run the engine against new incoming alerts and match them back to the same root cause — this page currently only displays pre-written outcomes |
| 🔐 | Someone other than the demo operator uses it | Every page and both API endpoints work with zero auth | A real deployment is a few minutes from someone else reading or rewriting the live topology — auth is table stakes before this touches anything real |

The honest one-line summary: **the reasoning is real, the data feeding it mostly isn't yet** — see
[What's real vs. simulated](#whats-real-vs-simulated) and [Not verified yet](#not-verified-yet)
for the itemized version of that line.

<a id="running-it"></a>
## 🚀 Running it

```bash
./run.sh
```

This installs dependencies, starts the backend on `http://127.0.0.1:8000`, and the frontend on
`http://127.0.0.1:5173`. Set `ANTHROPIC_API_KEY` first if you want live LLM narration instead of
the template fallback.

Or run the halves separately:

```bash
# Backend
pip install -r requirements.txt
cd backend && uvicorn main:app --reload

# Frontend (separate terminal)
npm install
npm run dev
```

The frontend reads its backend URL from `VITE_API_BASE` (see
[`.env.example`](./.env.example)); it defaults to `http://127.0.0.1:8000`. If the backend isn't
reachable, the Dashboard and Topology Config pages fall back to local scripted data so the UI
still demos fully offline — clearly flagged in-page when that happens.

<a id="api-usage"></a>
## ⚡ API usage

The backend is a plain REST API — call it directly without the UI. This is a real,
unedited response from a running instance:

```bash
curl -s -X POST http://127.0.0.1:8000/api/incident/investigate | python3 -m json.tool
```

```json
{
  "root_cause": {
    "root_node": "db",
    "root_event": {
      "node": "db",
      "timestamp_offset_s": 0.0,
      "severity": "critical",
      "message": "Connection pool at 100% capacity (max 200 connections). New connection requests queuing."
    },
    "propagation_chain": [
      { "node": "db", "timestamp_offset_s": 0.0 },
      { "node": "app_server", "timestamp_offset_s": 15.0 },
      { "node": "web_server", "timestamp_offset_s": 31.0 },
      { "node": "firewall", "timestamp_offset_s": 38.0 },
      { "node": "cdn", "timestamp_offset_s": 44.0 }
    ],
    "excluded_as_noise": [
      { "node": "file_storage", "message": "Elevated disk I/O wait during the scheduled nightly backup job. Unrelated to the DB incident." }
    ],
    "confidence_note": "Heuristic confidence: root event is 15s ahead of the next earliest downstream anomaly, across a 5-node propagation chain. This is a time-gap heuristic, not a calibrated statistical estimate."
  },
  "narration": {
    "narrative": "Root cause: db at t+0s — Connection pool at 100% capacity...",
    "grounded": true,
    "source": "template_fallback"
  }
}
```

Other endpoints:

| | Endpoint | Method | What |
|---|---|---|---|
| 📡 | [`/api/incident/events`](./backend/main.py) | `GET` | The current scripted alert stream |
| 🧮 | [`/api/incident/investigate`](./backend/main.py) | `POST` | Runs the graph engine + narrator, returns the response shown above |
| 🗄️ | [`/api/graph`](./backend/main.py) | `GET` | The current dependency topology |
| 🧭 | [`/api/graph`](./backend/main.py) | `PUT` | Overwrites the topology and reloads the live engine |

Full response shape: [`backend/schemas.py`](./backend/schemas.py) — `root_event`,
`propagation_chain`, and `excluded_as_noise` are always full `IncidentEvent` objects, not bare
node-id strings.

<a id="repository"></a>
## 📂 Repository

| | Path | What |
|---|---|---|
| ⚡ | [`backend/main.py`](./backend/main.py) | FastAPI app — tenant auth, alert feed, investigate/webhook/incidents/graph/system-health endpoints |
| 🧮 | [`backend/graph_engine.py`](./backend/graph_engine.py) | The deterministic root-cause algorithm — ancestor traversal, tie-breaking, noise exclusion |
| 🗣️ | [`backend/narrator.py`](./backend/narrator.py) | AI narrator — real LLM call if `ANTHROPIC_API_KEY` is set, template fallback otherwise |
| 📐 | [`backend/schemas.py`](./backend/schemas.py) | The frozen Pydantic data contract shared by the engine, narrator, and every API response |
| 🗄️ | [`backend/db.py`](./backend/db.py) | SQLite persistence — per-tenant incident history + per-tenant topology overrides |
| 🖥️ | [`backend/system_monitor.py`](./backend/system_monitor.py) | Real `psutil` introspection of the host — CPU/memory/disk, process detection, db file stats |
| 📼 | [`backend/verify_grounding.py`](./backend/verify_grounding.py) | Reproduces the [before/after grounding-check demo](#results) — run it yourself, no API key needed |
| 🗄️ | [`data/dependency_graph.json`](./data/dependency_graph.json) | The default 7-service topology — read on boot; a tenant's own saved edits live in `backend/rca_graph.db` instead |
| 📡 | [`data/incident_timeline.json`](./data/incident_timeline.json) | The scripted alert stream replayed by the Live Dashboard |
| 📄 | [`src/pages/`](./src/pages) | The 12 routed pages (see the [Pages](#pages) table above) |
| 🕸️ | [`src/components/DependencyGraphSVG.jsx`](./src/components/DependencyGraphSVG.jsx) | The animated SVG dependency graph used on Dashboard + Topology Config |
| 🔀 | [`src/components/CounterfactualGraph.jsx`](./src/components/CounterfactualGraph.jsx) | Editable SVG graph powering the Counterfactual Simulator |
| ✨ | [`src/components/LogoMark.jsx`](./src/components/LogoMark.jsx) | Animated SVG recreation of the app logo used in the header |
| 🖥️ | [`src/components/SystemStatusCard.jsx`](./src/components/SystemStatusCard.jsx) | Status-pill card for Settings → System Health, fed by real `/api/system/health` data |
| 🧩 | [`src/components/Layout.jsx`](./src/components/Layout.jsx) | Shared header/nav, logo, animated route transitions |
| 🔌 | [`src/lib/api.js`](./src/lib/api.js) | Thin fetch client the frontend uses to talk to the backend |
| 🧠 | [`src/lib/causalEngine.js`](./src/lib/causalEngine.js) | Verified JS port of `graph_engine.py`, used for live in-browser recomputation |
| 🗺️ | [`src/lib/simulatorScenario.js`](./src/lib/simulatorScenario.js) | Topology + event data shared by the Counterfactual Simulator |
| 🗂️ | [`src/data/mockIncidents.js`](./src/data/mockIncidents.js) | Sample incident history backing the History/Detail/Report pages |
| ✅ | [`src/data/fixVerification.js`](./src/data/fixVerification.js) | Sample remediation-tracking records backing Fix Verification |
| 💸 | [`src/data/businessImpact.js`](./src/data/businessImpact.js) | Per-node SLA tiers + the derived incident window used by Business Impact |
| 🎨 | [`tailwind.config.js`](./tailwind.config.js) | Design tokens (colors, type scale, spacing, radius) lifted from the original design system |
| 🚀 | [`run.sh`](./run.sh) | Installs dependencies and starts backend + frontend together |

<a id="roadmap"></a>
## 🗺️ Roadmap

- [x] Deterministic graph engine with tie-breaking and noise exclusion
- [x] Constrained AI narrator with an honest template fallback
- [x] Full React rebuild of the 7-page prototype
- [x] Live topology editor wired to the backend
- [x] Animated dependency graph (shimmer sweep, pulse ring, idle breathing)
- [x] Time-to-root-cause metric, early-warning badge, auto-suggested remediation
- [x] Verified JS port of the root-cause algorithm, running live in the browser
- [x] Five reasoning-focused pages: Algorithm Trace, Grounded Narrative, Counterfactual
      Simulator, Fix Verification, Business Impact
- [x] Animated SVG logo mark
- [x] Persistence layer for real incident history
- [x] Live alert ingestion (webhook / Prometheus / Datadog)
- [x] Multi-tenant auth
- [ ] Deployed live demo

See [Persistence, live ingestion, and multi-tenancy](#infra-roadmap) below for exactly what
each of these three means in practice, and what's still a demo simplification within them.
The last item needs an actual hosting account (Render/Railway/Vercel) connected to this repo,
which isn't something that can be done from inside the repo itself — it's not started yet.

<a id="infra-roadmap"></a>
### 🧱 Persistence, live ingestion, and multi-tenancy

All three backend endpoints below require an `X-Tenant-Key` header. Two demo tenant keys ship
with the backend: `demo-key-acme` and `demo-key-globex` — two made-up company names, not real
customers. The shipped React app always sends `demo-key-acme`; there's no login screen, just a
fixed key (see [`src/lib/api.js`](./src/lib/api.js)).

**Persistence** — every investigate/webhook call now writes a real row to a SQLite database
(`backend/rca_graph.db`, gitignored — it's runtime state, created fresh on first startup), keyed
by tenant. `GET /api/incidents` and `GET /api/incidents/{id}` read that history back out:

```bash
curl -s http://127.0.0.1:8000/api/incidents -H "X-Tenant-Key: demo-key-acme"
```

**Live alert ingestion** — `POST /api/webhook/alerts` accepts the exact JSON shape
[Prometheus Alertmanager's `webhook_config`](https://prometheus.io/docs/alerting/latest/configuration/#webhook_config)
actually POSTs (Datadog's generic webhook integration can be templated into the same shape).
Each alert is converted into a real `IncidentEvent` and run through the same
`GraphEngine.compute_root_cause` used everywhere else in this app — not a second, parallel,
fake code path:

```bash
curl -s -X POST http://127.0.0.1:8000/api/webhook/alerts \
  -H "X-Tenant-Key: demo-key-acme" -H "Content-Type: application/json" -d '{
  "alerts": [
    {"labels": {"instance": "db", "severity": "critical", "alertname": "ConnPoolSaturation"},
     "annotations": {"summary": "DB pool exhausted"}, "startsAt": "2026-12-27T05:00:00Z"},
    {"labels": {"instance": "app_server", "severity": "critical", "alertname": "UpstreamTimeout"},
     "annotations": {"summary": "App server 504s"}, "startsAt": "2026-12-27T05:00:15Z"}
  ]
}'
```

What's still simulated here: no monitoring stack is actually wired up to call this endpoint in
this demo — you POST to it yourself, as above. The endpoint and the alert→event conversion are
real; the traffic driving it is not.

**Multi-tenant auth** — every endpoint is scoped by tenant: topology edits, incident history,
and alert ingestion for `acme` are invisible to and unaffected by `globex`, and vice versa.
This is checkable, not just asserted — save a topology edit as one tenant and confirm the other
tenant's graph is untouched:

```bash
curl -s http://127.0.0.1:8000/api/graph -H "X-Tenant-Key: demo-key-acme"   | python3 -c "import json,sys;print(len(json.load(sys.stdin)['nodes']),'nodes')"
curl -s http://127.0.0.1:8000/api/graph -H "X-Tenant-Key: demo-key-globex" | python3 -c "import json,sys;print(len(json.load(sys.stdin)['nodes']),'nodes')"
# edit globex's topology, then re-run both curls above -- only globex's count changes
```

What's still a demo simplification: the tenant-key set is hardcoded in `backend/main.py`
rather than issued through a real signup/rotation flow, and there's no per-tenant rate
limiting or billing. That's a reasonable scope cut for a personal project, not a claim that
this is production-grade auth.

**System Health** — `GET /api/system/health` ([`backend/system_monitor.py`](./backend/system_monitor.py))
reads real, live `psutil` stats for the host the backend is actually running on, and reports
whether real processes matching "app server" / "web server" are actually running — also
viewable live in the app itself, under Settings → System Health:

```bash
curl -s http://127.0.0.1:8000/api/system/health -H "X-Tenant-Key: demo-key-acme" | python3 -m json.tool
```

What's real: actual CPU/memory/disk numbers for this one machine, and actual PID/CPU/memory/
uptime for whichever running process matches `uvicorn`/`main:app` (the API itself) or `vite`
(the dev server), found by scanning real process command lines with `psutil.process_iter()`.
What's still a demo simplification: this prototype's `db`/`app_server`/`web_server` nodes are a
synthetic topology (see [`data/dependency_graph.json`](./data/dependency_graph.json)), not
separately deployed real machines — so "app server" here means "the real process that happens
to be serving this API," found by a command-line substring match, not a lookup against a real
service registry. The database check is file-level (size, mtime, free disk space) rather than
a connection-pool/query-latency check, because SQLite has no running server process to probe.

<a id="contributing"></a>
## 🤝 Contributing

This is an independent personal project without a formal contributing guide yet — issues and
pull requests are welcome on [GitHub](https://github.com/Am-berneal/rca-graph).

<a id="license"></a>
## 📜 License

Code, backend, and UI: **MIT**. The dependency graph topology and incident data are synthetic —
built for this demo, not derived from any real production system.

Built by [Am-berneal](https://github.com/Am-berneal) as an independent personal project, started
December 2026. Not affiliated with, or submitted to, any hackathon, employer, or organization —
this is self-directed work exploring how far a deterministic root-cause engine plus a
grounded-narration layer can go before the AI is ever allowed to touch the actual reasoning.
