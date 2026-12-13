# RCA Graph

**The AI doesn't guess the root cause. It explains the one the graph already found.**

A deterministic causal-graph root-cause-analysis (RCA) engine for incident response, with a
constrained LLM narrator and a full React UI. This is the React rebuild of the original
Stitch-designed prototype — same backend logic, a complete 7-page app on top of it.

## How it works

1. **Alerts fire** across every layer of a service dependency graph during an incident.
2. **A deterministic graph algorithm** — not an LLM — walks the dependency graph, finds the
   earliest-firing node with no anomalous ancestor, and computes the exact downstream
   propagation chain.
3. **An AI narrator** (a real LLM call if `ANTHROPIC_API_KEY` is set, an honestly-labeled
   template fallback otherwise) turns that pre-computed, structured result into plain English.
   It never sees raw logs or the full graph — only the `RootCauseResult` object — so it can't
   invent a root cause the graph didn't find.

## Pages

| Page | Route | What it does |
|---|---|---|
| Overview | `/` | Landing page explaining the mechanism |
| Live Dashboard | `/dashboard` | Real alert stream + **live** investigate flow against the backend |
| Incident History | `/incidents` | Searchable/filterable list of past incidents (sample data) |
| Incident Detail | `/incidents/:id` | Full propagation chain, narrative, evidence, ruled-out list |
| Incident Report | `/incidents/:id/report` | Printable/exportable incident report |
| Topology Config | `/topology` | **Live** drag-and-drop graph editor — reads and writes the real `dependency_graph.json` via the backend |
| Settings | `/settings` | AI narration provider config, narration constraints disclosure |

## What's real vs. simulated

| Component | Real | Simulated |
|---|---|---|
| Root-cause graph algorithm | ✅ actual ancestor/BFS traversal, tie-breaking, noise exclusion | |
| `/api/incident/investigate` | ✅ runs the real engine + narrator every call | |
| LLM narration | ✅ real call if `ANTHROPIC_API_KEY` set | honestly-labeled template fallback otherwise |
| Topology Config save | ✅ writes to `data/dependency_graph.json`, reloads the live engine | topology is hand-edited, not auto-discovered |
| Alert stream (Dashboard) | | scripted timeline (`data/incident_timeline.json`), not live telemetry |
| Incident History / Detail / Report | | sample data — there's no persistence layer for past incidents yet |

Every page that shows simulated data says so in the UI (dashed disclosure box on the Dashboard,
the "manually configured, not auto-discovered" banner on Topology Config).

## Stack

- **Backend**: FastAPI + Pydantic, with a frozen data contract between the replay engine → RCA
  engine → narrator → API response.
- **Frontend**: React + Vite + React Router + Tailwind CSS, built on the exact design tokens
  from the original Stitch design system (`rca_graph_design_system.md`), with Framer Motion for
  page transitions, staggered alert entry, animated graph highlighting (flowing edges + a pulse
  ring on the root-cause node), and micro-interactions the static Stitch export didn't have.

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

The frontend reads its backend URL from `VITE_API_BASE` (see `.env.example`); it defaults to
`http://127.0.0.1:8000`. If the backend isn't reachable, the Dashboard and Topology Config pages
fall back to local scripted data so the UI still demos fully offline — clearly flagged in-page
when that happens.
