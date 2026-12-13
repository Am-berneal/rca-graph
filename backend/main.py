from __future__ import annotations
import json
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from schemas import DependencyGraph, IncidentEvent, GraphEdge, GraphNode
from graph_engine import GraphEngine
from narrator import narrate

DATA_DIR = Path(__file__).parent.parent / "data"

# This is now a pure API server -- the UI lives in the React app (src/) and
# talks to this process over HTTP (see src/lib/api.js). The old single-file
# vanilla-JS frontend this prototype shipped with first has been replaced.
app = FastAPI(title="RCA Graph Prototype")
app.add_middleware(
    CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"]
)


def _load_graph() -> DependencyGraph:
    raw = json.loads((DATA_DIR / "dependency_graph.json").read_text())
    nodes = [GraphNode(**n) for n in raw["nodes"]]
    edges = [GraphEdge(from_=e["from"], to=e["to"]) for e in raw["edges"]]
    return DependencyGraph(nodes=nodes, edges=edges)


def _load_events() -> list[IncidentEvent]:
    raw = json.loads((DATA_DIR / "incident_timeline.json").read_text())
    return [IncidentEvent(**e) for e in raw["events"]]


GRAPH = _load_graph()
EVENTS = _load_events()
ENGINE = GraphEngine(GRAPH)


@app.get("/api/graph")
def get_graph():
    """Simulated: static config, not auto-discovered topology."""
    return GRAPH.model_dump(by_alias=True)


class GraphNodeIn(BaseModel):
    id: str
    label: str
    layer: str = "app"


class GraphEdgeIn(BaseModel):
    from_: str
    to: str

    model_config = {"populate_by_name": True}

    def __init__(self, **data):
        if "from" in data and "from_" not in data:
            data["from_"] = data.pop("from")
        super().__init__(**data)


class GraphIn(BaseModel):
    nodes: list[GraphNodeIn]
    edges: list[GraphEdgeIn]


@app.put("/api/graph")
def save_graph(graph: GraphIn):
    """
    Real: persists edits made in the Topology Config UI back to
    dependency_graph.json and reloads the live in-memory graph + engine,
    so a saved edit actually changes what /api/incident/investigate sees.
    This topology is still manually configured, not auto-discovered --
    saving a hand-drawn edit is not the same claim as live service discovery.
    """
    global GRAPH, ENGINE
    payload = {
        "nodes": [n.model_dump() for n in graph.nodes],
        "edges": [{"from": e.from_, "to": e.to} for e in graph.edges],
    }
    (DATA_DIR / "dependency_graph.json").write_text(json.dumps(payload, indent=2))
    GRAPH = _load_graph()
    ENGINE = GraphEngine(GRAPH)
    return {"status": "saved", "node_count": len(GRAPH.nodes), "edge_count": len(GRAPH.edges)}


@app.get("/api/incident/events")
def get_events():
    """Simulated: a pre-authored, scripted timeline -- this is the 'replay engine' data,
    not a live telemetry feed."""
    return [e.model_dump() for e in sorted(EVENTS, key=lambda e: e.timestamp_offset_s)]


@app.post("/api/incident/investigate")
def investigate():
    """
    Real: runs the actual deterministic algorithm against the scripted events,
    then calls the narrator (real LLM call if ANTHROPIC_API_KEY is set,
    honestly-labeled template fallback otherwise).
    """
    rca_result = ENGINE.compute_root_cause(EVENTS)
    narration = narrate(rca_result)
    return {
        "root_cause": rca_result.model_dump(),
        "narration": narration.model_dump(),
    }
