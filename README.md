![RCA Graph](./banner.png)

# RCA Graph

**The AI doesn't guess the root cause. It explains the one the graph already found.**

A deterministic causal-graph root-cause-analysis (RCA) engine for incident response, with a
constrained LLM narrator and a full React UI. This is the React rebuild of the original
[Stitch](https://stitch.withgoogle.com/)-designed prototype — same backend logic, a complete
7-page app on top of it.

One single pane of glass for the whole incident lifecycle — alerts, dependency graph,
root-cause isolation, AI narration, and suggested remediation all live on one dashboard,
instead of stitching together a monitoring tool, a wiki, and a chat thread to find out what
actually broke.

## How it works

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

## Pages

| Page | Route | What it does |
|---|---|---|
| [Overview](./src/pages/Overview.jsx) | `/` | Landing page explaining the mechanism |
| [Live Dashboard](./src/pages/IncidentDashboard.jsx) | `/dashboard` | Real alert stream + **live** investigate flow against the backend |
| [Incident History](./src/pages/IncidentHistory.jsx) | `/incidents` | Searchable/filterable list of past incidents (sample data) |
| [Incident Detail](./src/pages/IncidentDetail.jsx) | `/incidents/:id` | Full propagation chain, narrative, evidence, ruled-out list, suggested remediation |
| [Incident Report](./src/pages/IncidentReport.jsx) | `/incidents/:id/report` | Printable/exportable incident report |
| [Topology Config](./src/pages/TopologyConfig.jsx) | `/topology` | **Live** drag-and-drop graph editor — reads and writes the real `dependency_graph.json` via the backend |
| [Settings](./src/pages/Settings.jsx) | `/settings` | AI narration provider config, integrations, notifications, API keys |

## What's real vs. simulated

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

## Stack

- **Backend**: [FastAPI](https://fastapi.tiangolo.com/) + [Pydantic](https://docs.pydantic.dev/),
  with a frozen data contract between the replay engine → RCA engine → narrator → API response.
- **Frontend**: [React](https://react.dev/) + [Vite](https://vite.dev/) +
  [React Router](https://reactrouter.com/) + [Tailwind CSS](https://tailwindcss.com/), built on
  the exact design tokens from the original Stitch design system
  (`rca_graph_design_system.md`), with [Framer Motion](https://motion.dev/) for page
  transitions, staggered alert entry, animated graph highlighting (flowing edges + a pulse ring
  on the root-cause node), and micro-interactions the static Stitch export didn't have.

## Running it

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

## Repository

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
| [`tailwind.config.js`](./tailwind.config.js) | Design tokens (colors, type scale, spacing, radius) lifted from the Stitch design system |
| [`run.sh`](./run.sh) | Installs dependencies and starts backend + frontend together |

## License

Code, backend, and UI: **MIT**. The dependency graph topology and incident data are synthetic —
built for this demo, not derived from any real production system.

Built by [Am-berneal](https://github.com/Am-berneal) for a hackathon, December 2026.
