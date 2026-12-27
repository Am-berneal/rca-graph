from __future__ import annotations
import json
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

import db
import system_monitor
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


@app.on_event("startup")
def _startup():
    db.init_db()


# ---------------------------------------------------------------------------
# Multi-tenant auth
#
# Real: every endpoint below requires a valid X-Tenant-Key header, resolved
# to a tenant_id, and every piece of state that follows (topology overrides,
# incident history) is stored and read back keyed by that tenant_id -- two
# tenants genuinely cannot see or affect each other's data. What's still a
# demo simplification: the key set is hardcoded here rather than issued
# through a real signup/key-rotation flow, and there's no per-tenant rate
# limiting or billing. That's a reasonable scope cut for a personal project,
# not a claim that this is production-grade auth.
# ---------------------------------------------------------------------------
TENANT_KEYS = {
    "demo-key-acme": "acme",
    "demo-key-globex": "globex",
}
DEFAULT_TENANT_KEY = "demo-key-acme"  # what the shipped React app sends automatically


def get_tenant_id(x_tenant_key: Optional[str] = Header(default=None)) -> str:
    if x_tenant_key is None or x_tenant_key not in TENANT_KEYS:
        raise HTTPException(
            status_code=401,
            detail=(
                "Missing or invalid X-Tenant-Key header. Demo keys for this prototype: "
                + ", ".join(sorted(TENANT_KEYS))
            ),
        )
    return TENANT_KEYS[x_tenant_key]


def _load_default_graph() -> DependencyGraph:
    raw = json.loads((DATA_DIR / "dependency_graph.json").read_text())
    nodes = [GraphNode(**n) for n in raw["nodes"]]
    edges = [GraphEdge(from_=e["from"], to=e["to"]) for e in raw["edges"]]
    return DependencyGraph(nodes=nodes, edges=edges)


def _load_events() -> list[IncidentEvent]:
    raw = json.loads((DATA_DIR / "incident_timeline.json").read_text())
    return [IncidentEvent(**e) for e in raw["events"]]


DEFAULT_GRAPH = _load_default_graph()
EVENTS = _load_events()

# One GraphEngine per tenant, built lazily and cached. A tenant that has
# never saved a topology edit shares the read-only default graph; the
# moment they save (PUT /api/graph), they get their own persisted copy and
# stop being affected by anyone else's edits -- including the default file.
_tenant_engines: dict[str, GraphEngine] = {}


def _engine_for(tenant_id: str) -> GraphEngine:
    if tenant_id not in _tenant_engines:
        graph = db.load_tenant_graph(tenant_id) or DEFAULT_GRAPH
        _tenant_engines[tenant_id] = GraphEngine(graph)
    return _tenant_engines[tenant_id]


@app.get("/api/graph")
def get_graph(tenant_id: str = Depends(get_tenant_id)):
    """Simulated: static config, not auto-discovered topology. Real: scoped
    to the calling tenant -- see _engine_for."""
    return _engine_for(tenant_id).graph.model_dump(by_alias=True)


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
def save_graph(graph: GraphIn, tenant_id: str = Depends(get_tenant_id)):
    """
    Real: persists edits made in the Topology Config UI to this tenant's own
    row in rca_graph.db (not the shared default file) and reloads that
    tenant's in-memory engine, so a saved edit actually changes what this
    tenant's /api/incident/investigate and /api/webhook/alerts see -- and
    only this tenant's. This topology is still manually configured, not
    auto-discovered -- saving a hand-drawn edit is not the same claim as
    live service discovery.
    """
    new_graph = DependencyGraph(
        nodes=[GraphNode(id=n.id, label=n.label, layer=n.layer) for n in graph.nodes],
        edges=[GraphEdge(from_=e.from_, to=e.to) for e in graph.edges],
    )
    db.save_tenant_graph(tenant_id, new_graph)
    _tenant_engines[tenant_id] = GraphEngine(new_graph)
    return {
        "status": "saved",
        "tenant": tenant_id,
        "node_count": len(new_graph.nodes),
        "edge_count": len(new_graph.edges),
    }


@app.get("/api/incident/events")
def get_events(tenant_id: str = Depends(get_tenant_id)):
    """Simulated: a pre-authored, scripted timeline -- this is the 'replay engine' data,
    not a live telemetry feed. Shared across tenants deliberately: it's demo
    fixture data, not anyone's real incident history (that part is real --
    see /api/incidents)."""
    return [e.model_dump() for e in sorted(EVENTS, key=lambda e: e.timestamp_offset_s)]


@app.get("/api/system/health")
def system_health(tenant_id: str = Depends(get_tenant_id)):
    """
    Real: live introspection (via psutil) of the actual machine this backend
    process is running on right now -- genuinely different from the
    scripted demo timeline and webhook-ingested alerts above, which both
    represent the synthetic 7-service topology (see data/dependency_graph.json).

    Honest limitation: this prototype doesn't deploy db/app_server/web_server
    as separate real machines, so "app server" here means "the real uvicorn
    process serving this API" and "web server" means "a detected Vite
    dev-server process" -- both found by matching process command lines, not
    by querying a real service registry. This reports what's actually
    running on this one host right now; it is not a claim that the
    synthetic topology above is deployed as real infrastructure.
    """
    return {
        "checked_at": datetime.now(timezone.utc).isoformat(),
        "host": system_monitor.host_status(),
        "app_server": system_monitor.process_status(
            "App Server (this API's own process)", ["uvicorn", "main:app"]
        ),
        "web_server": system_monitor.process_status(
            "Web Server (Vite dev server)", ["vite"]
        ),
        "database": system_monitor.db_file_status(db.DB_PATH),
    }


@app.post("/api/incident/investigate")
def investigate(tenant_id: str = Depends(get_tenant_id)):
    """
    Real: runs the actual deterministic algorithm (against this tenant's own
    topology) over the scripted events, calls the narrator (real LLM call if
    ANTHROPIC_API_KEY is set, honestly-labeled template fallback otherwise),
    and persists the result to this tenant's incident history.
    """
    engine = _engine_for(tenant_id)
    rca_result = engine.compute_root_cause(EVENTS)
    narration = narrate(rca_result)
    incident_id = db.save_incident(tenant_id, "manual", rca_result, narration)
    return {
        "incident_id": incident_id,
        "root_cause": rca_result.model_dump(),
        "narration": narration.model_dump(),
    }


@app.get("/api/incidents")
def list_incidents(tenant_id: str = Depends(get_tenant_id)):
    """
    Real: this tenant's actual persisted incident history from rca_graph.db
    -- every past /api/incident/investigate and /api/webhook/alerts call,
    not the scripted demo timeline. Starts empty for a fresh tenant/database.
    """
    return db.list_incidents(tenant_id)


@app.get("/api/incidents/{incident_id}")
def get_incident(incident_id: str, tenant_id: str = Depends(get_tenant_id)):
    record = db.get_incident(tenant_id, incident_id)
    if record is None:
        raise HTTPException(status_code=404, detail="Incident not found for this tenant")
    return record


# ---------------------------------------------------------------------------
# Live alert ingestion
#
# Real: this is the actual JSON shape Prometheus Alertmanager's
# webhook_config POSTs (https://prometheus.io/docs/alerting/latest/configuration/#webhook_config),
# and the shape Datadog's generic webhook integration can be templated into.
# Each alert is converted into a real IncidentEvent and run through the
# exact same GraphEngine.compute_root_cause used everywhere else -- not a
# second, parallel, fake code path. What's still simulated: no monitoring
# stack is actually wired up to call this in this demo, so you POST to it
# yourself (see the README's curl example). The endpoint and the
# alert -> event conversion are real; the traffic driving it is not.
# ---------------------------------------------------------------------------
class AlertmanagerAlert(BaseModel):
    labels: dict[str, str]
    annotations: dict[str, str] = {}
    startsAt: Optional[str] = None
    status: Optional[str] = "firing"


class AlertmanagerWebhook(BaseModel):
    alerts: list[AlertmanagerAlert]


@app.post("/api/webhook/alerts")
def ingest_alerts(payload: AlertmanagerWebhook, tenant_id: str = Depends(get_tenant_id)):
    engine = _engine_for(tenant_id)
    known_nodes = {n.id for n in engine.graph.nodes}

    if not payload.alerts:
        raise HTTPException(status_code=400, detail="No alerts in payload")

    parsed = []
    for i, alert in enumerate(payload.alerts):
        node = alert.labels.get("instance") or alert.labels.get("service") or alert.labels.get("node")
        if not node or node not in known_nodes:
            raise HTTPException(
                status_code=422,
                detail=(
                    f"Alert #{i} has no labels.instance/service/node matching a node in "
                    f"this tenant's own topology ({sorted(known_nodes)}). Alerts are matched "
                    "against the calling tenant's graph, not a global one."
                ),
            )
        try:
            starts_at = datetime.fromisoformat((alert.startsAt or "").replace("Z", "+00:00"))
        except ValueError:
            starts_at = datetime.now(timezone.utc)
        parsed.append((alert, node, starts_at))

    base_time = min(p[2] for p in parsed)
    incident_events = [
        IncidentEvent(
            id=f"webhook-{uuid.uuid4().hex[:8]}",
            node=node,
            timestamp_offset_s=(starts_at - base_time).total_seconds(),
            severity=alert.labels.get("severity", "warning"),
            metric=alert.labels.get("alertname", "unknown_metric"),
            value=float(alert.annotations.get("value") or 0),
            threshold=float(alert.annotations.get("threshold") or 0),
            message=(
                alert.annotations.get("summary")
                or alert.annotations.get("description")
                or alert.labels.get("alertname", "Alert fired")
            ),
        )
        for alert, node, starts_at in parsed
    ]

    rca_result = engine.compute_root_cause(incident_events)
    narration = narrate(rca_result)
    incident_id = db.save_incident(tenant_id, "webhook", rca_result, narration)
    return {
        "incident_id": incident_id,
        "ingested_alerts": len(incident_events),
        "root_cause": rca_result.model_dump(),
        "narration": narration.model_dump(),
    }
