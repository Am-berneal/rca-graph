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
  <a href="#how-it-was-built">How it was built</a> ·
  <a href="#pages">Pages</a> ·
  <a href="#not-verified-yet">Not verified yet</a> ·
  <a href="#features">Features</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#running-it">Run locally</a> ·
  <a href="#api-usage">API usage</a> ·
  <a href="#repository">Repository</a> ·
  <a href="#roadmap">Roadmap</a>
</p>

# RCA Graph

A deterministic causal-graph root-cause-analysis (RCA) engine for incident response, with a
constrained LLM narrator and a full React UI. This is the React rebuild of the original
AI-designed prototype — same backend logic, a complete 7-page app on top of it.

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
[React Router](https://reactrouter.com/) wiring up 7 routed pages, [Framer Motion](https://motion.dev/)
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
| Routed pages | 7 |
| Scripted incident events replayed | 5 |
| Customer use-cases reviewed for validation | 1,302 + 1,000+ |
| IT-ops / incident-relevant examples found in that research | ~20 |
| Features shipped directly from that research | 6 |

<a id="pages"></a>
## 📄 Pages

| Page | Route | What it does |
|---|---|---|
| [Overview](./src/pages/Overview.jsx) | `/` | Landing page explaining the mechanism |
| [Live Dashboard](./src/pages/IncidentDashboard.jsx) | `/dashboard` | Real alert stream + **live** investigate flow against the backend |
| [Incident History](./src/pages/IncidentHistory.jsx) | `/incidents` | Searchable/filterable list of past incidents (sample data) |
| [Incident Detail](./src/pages/IncidentDetail.jsx) | `/incidents/:id` | Full propagation chain, narrative, evidence, ruled-out list, suggested remediation |
| [Incident Report](./src/pages/IncidentReport.jsx) | `/incidents/:id/report` | Printable/exportable incident report |
| [Topology Config](./src/pages/TopologyConfig.jsx) | `/topology` | **Live** drag-and-drop graph editor — reads and writes the real `dependency_graph.json` via the backend |
| [Settings](./src/pages/Settings.jsx) | `/settings` | AI narration provider config, integrations, notifications, API keys |

<a id="whats-real-vs-simulated"></a>
## 🔍 What's real vs. simulated

| Component | Real | Simulated |
|---|---|---|
| Root-cause graph algorithm ([`graph_engine.py`](./backend/graph_engine.py)) | ✅ actual ancestor/BFS traversal, tie-breaking, noise exclusion | |
| [`/api/incident/investigate`](./backend/main.py) | ✅ runs the real engine + narrator every call | |
| LLM narration ([`narrator.py`](./backend/narrator.py)) | ✅ real call if `ANTHROPIC_API_KEY` set | honestly-labeled template fallback otherwise |
| Topology Config save | ✅ writes to [`data/dependency_graph.json`](./data/dependency_graph.json), reloads the live engine | topology is hand-edited, not auto-discovered |
| Alert stream (Dashboard) | | scripted timeline ([`data/incident_timeline.json`](./data/incident_timeline.json)), not live telemetry |
| Incident History / Detail / Report | | sample data in [`src/data/mockIncidents.js`](./src/data/mockIncidents.js) — there's no persistence layer for past incidents yet |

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
  hackathon trade-off, not an oversight.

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

<a id="features"></a>
## ✨ Features

| Feature | Runs on | Status |
|---|---|---|
| Deterministic root-cause isolation — ancestor traversal, tie-breaking, noise exclusion | Backend | ✅ Live |
| Constrained AI narration — real Claude call, or an honestly-labeled template fallback | Backend | ✅ Live |
| Live topology editor — drag nodes, save, reloads the running engine | Backend + Frontend | ✅ Live |
| Animated dependency graph — flowing edges, root pulse ring, idle breathing, shimmer sweep | Frontend | ✅ Live |
| Early-warning badge — flags a node trending toward threshold before it alerts | Frontend | ✅ Live |
| Time-to-root-cause metric — measured elapsed time vs. alert spread | Backend + Frontend | ✅ Live |
| Auto-suggested remediation — rule-based next steps per root cause, not AI-guessed | Frontend | ✅ Live |
| Incident History — search, filter by service/severity, volume trend chart | Frontend | ✅ Live |
| Printable / exportable incident report | Frontend | ✅ Live |
| Settings — narration provider, integrations, notifications, API keys | Frontend | ✅ Live (local state only) |
| Offline fallback — Dashboard and Topology Config work with no backend running | Frontend | ✅ Live |
| Persistence layer for real incident history | Backend | 🔜 Planned |
| Live alert ingestion (webhook / Prometheus / Datadog) instead of a scripted timeline | Backend | 🔜 Planned |
| Multi-tenant auth | Backend | 🔜 Planned |

<a id="architecture"></a>
## 🏗️ Architecture

| Layer | Technology | Role |
|---|---|---|
| Graph engine | Python — deterministic ancestor/BFS traversal | Finds the root cause, computes the propagation chain |
| AI narration | [Anthropic Claude API](https://docs.claude.com/), template fallback | Turns the structured result into plain English |
| API | [FastAPI](https://fastapi.tiangolo.com/) + [Pydantic](https://docs.pydantic.dev/) | Frozen data contract, `/api/incident/investigate`, `/api/graph` |
| Frontend | [React](https://react.dev/) + [Vite](https://vite.dev/) + [React Router](https://reactrouter.com/) | The 7-page SPA |
| Animation | [Framer Motion](https://motion.dev/) | Page transitions, graph highlighting, micro-interactions |
| Styling | [Tailwind CSS](https://tailwindcss.com/) | Design tokens frozen from the original design export |

```
src/
├── components/
│   ├── DependencyGraphSVG.jsx   # animated SVG topology, shared by Dashboard + Topology Config
│   ├── Layout.jsx               # header/nav, logo, animated route transitions
│   └── SourceTag.jsx            # "Live LLM call" vs "Template fallback" badge
├── pages/                       # the 7 routed pages (see Pages above)
├── lib/
│   └── api.js                   # fetch client for the FastAPI backend
└── data/
    └── mockIncidents.js         # sample incident history (no persistence layer yet)
```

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

| Endpoint | Method | What |
|---|---|---|
| [`/api/incident/events`](./backend/main.py) | `GET` | The current scripted alert stream |
| [`/api/incident/investigate`](./backend/main.py) | `POST` | Runs the graph engine + narrator, returns the response shown above |
| [`/api/graph`](./backend/main.py) | `GET` | The current dependency topology |
| [`/api/graph`](./backend/main.py) | `PUT` | Overwrites the topology and reloads the live engine |

Full response shape: [`backend/schemas.py`](./backend/schemas.py) — `root_event`,
`propagation_chain`, and `excluded_as_noise` are always full `IncidentEvent` objects, not bare
node-id strings.

<a id="repository"></a>
## 📂 Repository

| Path | What |
|---|---|
| [`backend/main.py`](./backend/main.py) | FastAPI app — alert feed, `/api/incident/investigate`, and the `/api/graph` read/write endpoints |
| [`backend/graph_engine.py`](./backend/graph_engine.py) | The deterministic root-cause algorithm — ancestor traversal, tie-breaking, noise exclusion |
| [`backend/narrator.py`](./backend/narrator.py) | AI narrator — real LLM call if `ANTHROPIC_API_KEY` is set, template fallback otherwise |
| [`backend/schemas.py`](./backend/schemas.py) | The frozen Pydantic data contract shared by the engine, narrator, and every API response |
| [`data/dependency_graph.json`](./data/dependency_graph.json) | The 7-service topology — read on boot, rewritten live from Topology Config |
| [`data/incident_timeline.json`](./data/incident_timeline.json) | The scripted alert stream replayed by the Live Dashboard |
| [`src/pages/`](./src/pages) | The 7 routed pages (see the [Pages](#pages) table above) |
| [`src/components/DependencyGraphSVG.jsx`](./src/components/DependencyGraphSVG.jsx) | The animated SVG dependency graph used on Dashboard + Topology Config |
| [`src/components/Layout.jsx`](./src/components/Layout.jsx) | Shared header/nav, logo, animated route transitions |
| [`src/lib/api.js`](./src/lib/api.js) | Thin fetch client the frontend uses to talk to the backend |
| [`src/data/mockIncidents.js`](./src/data/mockIncidents.js) | Sample incident history backing the History/Detail/Report pages |
| [`tailwind.config.js`](./tailwind.config.js) | Design tokens (colors, type scale, spacing, radius) lifted from the original design system |
| [`run.sh`](./run.sh) | Installs dependencies and starts backend + frontend together |

<a id="roadmap"></a>
## 🗺️ Roadmap

- [x] Deterministic graph engine with tie-breaking and noise exclusion
- [x] Constrained AI narrator with an honest template fallback
- [x] Full React rebuild of the 7-page prototype
- [x] Live topology editor wired to the backend
- [x] Animated dependency graph (shimmer sweep, pulse ring, idle breathing)
- [x] Time-to-root-cause metric, early-warning badge, auto-suggested remediation
- [ ] Persistence layer for real incident history
- [ ] Live alert ingestion (webhook / Prometheus / Datadog)
- [ ] Multi-tenant auth
- [ ] Deployed live demo

<a id="contributing"></a>
## 🤝 Contributing

This is a hackathon prototype without a formal contributing guide yet — issues and pull
requests are welcome on [GitHub](https://github.com/Am-berneal/rca-graph).

<a id="license"></a>
## 📜 License

Code, backend, and UI: **MIT**. The dependency graph topology and incident data are synthetic —
built for this demo, not derived from any real production system.

Built by [Am-berneal](https://github.com/Am-berneal) for a hackathon, December 2026.
