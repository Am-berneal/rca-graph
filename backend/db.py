"""
Real persistence layer, backed by SQLite (stdlib `sqlite3` -- zero new
dependencies). This replaces "there is only ever one scripted incident"
with a genuine history: every /api/incident/investigate and
/api/webhook/alerts call writes a row here, and GET /api/incidents reads
real rows back out, scoped per tenant (see main.py's X-Tenant-Key auth).

The database file (rca_graph.db) is runtime state, not source -- it's
gitignored, same as any other app's local database would be. Deleting it
is safe: the schema is recreated on next startup and tenants just start
with empty history again.
"""
from __future__ import annotations

import json
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

from schemas import DependencyGraph, GraphEdge, GraphNode, NarrationResult, RootCauseResult

DB_PATH = Path(__file__).parent / "rca_graph.db"


def _connect():
    import sqlite3

    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    conn = _connect()
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS incidents (
            id TEXT PRIMARY KEY,
            tenant_id TEXT NOT NULL,
            created_at TEXT NOT NULL,
            source TEXT NOT NULL,
            root_node TEXT NOT NULL,
            result_json TEXT NOT NULL,
            narration_json TEXT NOT NULL
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS tenant_graphs (
            tenant_id TEXT PRIMARY KEY,
            graph_json TEXT NOT NULL,
            updated_at TEXT NOT NULL
        )
        """
    )
    conn.commit()
    conn.close()


def save_incident(
    tenant_id: str, source: str, result: RootCauseResult, narration: NarrationResult
) -> str:
    """source is 'manual' (the Investigate button / API call) or 'webhook'
    (arrived via /api/webhook/alerts) -- kept distinct and honest rather
    than merged into one undifferentiated history."""
    incident_id = f"INC-{uuid.uuid4().hex[:10]}"
    conn = _connect()
    conn.execute(
        "INSERT INTO incidents "
        "(id, tenant_id, created_at, source, root_node, result_json, narration_json) "
        "VALUES (?, ?, ?, ?, ?, ?, ?)",
        (
            incident_id,
            tenant_id,
            datetime.now(timezone.utc).isoformat(),
            source,
            result.root_node,
            result.model_dump_json(),
            narration.model_dump_json(),
        ),
    )
    conn.commit()
    conn.close()
    return incident_id


def list_incidents(tenant_id: str) -> list[dict]:
    conn = _connect()
    rows = conn.execute(
        "SELECT id, created_at, source, root_node, result_json, narration_json "
        "FROM incidents WHERE tenant_id = ? ORDER BY created_at DESC",
        (tenant_id,),
    ).fetchall()
    conn.close()
    out = []
    for r in rows:
        result = json.loads(r["result_json"])
        narration = json.loads(r["narration_json"])
        out.append(
            {
                "id": r["id"],
                "created_at": r["created_at"],
                "source": r["source"],
                "root_node": r["root_node"],
                "confidence_note": result.get("confidence_note"),
                "narrative_preview": (narration.get("narrative") or "")[:160],
            }
        )
    return out


def get_incident(tenant_id: str, incident_id: str) -> Optional[dict]:
    conn = _connect()
    row = conn.execute(
        "SELECT id, created_at, source, result_json, narration_json "
        "FROM incidents WHERE id = ? AND tenant_id = ?",
        (incident_id, tenant_id),
    ).fetchone()
    conn.close()
    if row is None:
        # Deliberately indistinguishable from "doesn't exist at all": a
        # tenant should never learn that an incident ID belongs to someone
        # else's history.
        return None
    return {
        "id": row["id"],
        "created_at": row["created_at"],
        "source": row["source"],
        "root_cause": json.loads(row["result_json"]),
        "narration": json.loads(row["narration_json"]),
    }


def save_tenant_graph(tenant_id: str, graph: DependencyGraph) -> None:
    payload = {
        "nodes": [n.model_dump() for n in graph.nodes],
        "edges": [{"from": e.from_, "to": e.to} for e in graph.edges],
    }
    conn = _connect()
    conn.execute(
        "INSERT INTO tenant_graphs (tenant_id, graph_json, updated_at) VALUES (?, ?, ?) "
        "ON CONFLICT(tenant_id) DO UPDATE SET "
        "graph_json = excluded.graph_json, updated_at = excluded.updated_at",
        (tenant_id, json.dumps(payload), datetime.now(timezone.utc).isoformat()),
    )
    conn.commit()
    conn.close()


def load_tenant_graph(tenant_id: str) -> Optional[DependencyGraph]:
    """None means this tenant has never saved an override yet -- the caller
    falls back to the shared default topology in data/dependency_graph.json.
    Once a tenant edits + saves in Topology Config, they get their own copy
    and stop seeing the default's later edits, which is the actual point of
    "multi-tenant": tenants don't share mutable state."""
    conn = _connect()
    row = conn.execute(
        "SELECT graph_json FROM tenant_graphs WHERE tenant_id = ?", (tenant_id,)
    ).fetchone()
    conn.close()
    if row is None:
        return None
    raw = json.loads(row["graph_json"])
    nodes = [GraphNode(**n) for n in raw["nodes"]]
    edges = [GraphEdge(from_=e["from"], to=e["to"]) for e in raw["edges"]]
    return DependencyGraph(nodes=nodes, edges=edges)
