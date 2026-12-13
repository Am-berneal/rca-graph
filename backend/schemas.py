"""
Frozen data contract between every component in the pipeline.
Replay engine -> RCA engine -> Narrator -> UI all speak these shapes, and only these shapes.
This is the thing we said we'd freeze at hour 0 before any other code gets written.
"""
from __future__ import annotations
from typing import List, Optional
from pydantic import BaseModel


class IncidentEvent(BaseModel):
    id: str
    node: str
    timestamp_offset_s: float
    severity: str
    metric: str
    value: float
    threshold: float
    message: str


class GraphNode(BaseModel):
    id: str
    label: str
    layer: str


class GraphEdge(BaseModel):
    from_: str = None  # type: ignore[assignment]
    to: str

    model_config = {"populate_by_name": True}

    def __init__(self, **data):
        if "from" in data and "from_" not in data:
            data["from_"] = data.pop("from")
        super().__init__(**data)

    def model_dump(self, *args, **kwargs):
        d = super().model_dump(*args, **kwargs)
        d["from"] = d.pop("from_")
        return d


class DependencyGraph(BaseModel):
    nodes: List[GraphNode]
    edges: List[GraphEdge]


class RootCauseResult(BaseModel):
    """
    The ONLY thing the LLM narrator is allowed to see. No raw events,
    no full graph, nothing else. If the narrator's prompt ever needs more
    than this object to produce a good answer, that's a sign the
    deterministic engine isn't doing its job, not a reason to loosen this contract.
    """
    root_node: str
    root_event: IncidentEvent
    propagation_chain: List[IncidentEvent]  # ordered earliest -> latest, root first
    excluded_as_noise: List[IncidentEvent]  # events that look alarming but aren't on the causal path
    tie_break_applied: Optional[str] = None  # set + explained whenever the earliest-timestamp rule had to choose between candidates
    confidence_note: str  # explicit heuristic description, never a bare percentage dressed as statistics


class NarrationResult(BaseModel):
    narrative: str
    grounded: bool  # true only if every claim in the narrative was checked against root_event/propagation_chain
    source: str  # "llm" or "template_fallback" -- never hidden from the UI
