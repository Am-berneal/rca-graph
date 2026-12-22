"""
Reproduces the before/after grounding-check comparison shown in the README's
"Before / after: the grounding-check bug, live" section.

Run from backend/:  python3 verify_grounding.py

This does not call narrate() directly (that would need ANTHROPIC_API_KEY or
silently use the template fallback, which is trivially grounded). Instead it
re-runs the exact OLD and NEW grounding-check logic from narrator.py's git
history, against a hand-written hallucinated narrative, so the bug and its
fix are both visible without needing a live LLM call.
"""
import json
from schemas import DependencyGraph, IncidentEvent
from graph_engine import GraphEngine

graph_data = json.load(open("../data/dependency_graph.json"))
events_data = json.load(open("../data/incident_timeline.json"))["events"]
graph = DependencyGraph(**graph_data)
events = [IncidentEvent(**e) for e in events_data]

result = GraphEngine(graph).compute_root_cause(events)

allowed_nodes = {result.root_node} | {e.node for e in result.propagation_chain} | {
    e.node for e in result.excluded_as_noise
}
all_known_nodes = {"cdn", "firewall", "web_server", "app_server", "db", "search_service", "file_storage"}

hallucinated_narrative = (
    "The root cause is the primary DB connection pool exhaustion, which cascaded through "
    "app_server and web_server. The search_service also shows anomalous latency, and cdn "
    "origin errors followed."
)

# OLD (buggy): checks allowed_nodes against its own membership -- a tautology.
old_grounded = all(
    node not in hallucinated_narrative or node in allowed_nodes
    for node in allowed_nodes
)

# NEW (fixed): checks against the full known-node universe.
new_grounded = all(
    node not in hallucinated_narrative or node in allowed_nodes
    for node in all_known_nodes
)

hallucinated = sorted(n for n in all_known_nodes if n in hallucinated_narrative and n not in allowed_nodes)

print(f"allowed_nodes (real chain + excluded)  = {sorted(allowed_nodes)}")
print(f"hallucinated narrative mentions        = {hallucinated}   (not in allowed_nodes -- a real hallucination)")
print()
print('── OLD grounding check (iterates allowed_nodes, asks "is it in allowed_nodes?") ──')
print(f"grounded = {old_grounded}" + ("                         <- WRONG. Tautological: can never be False." if old_grounded else ""))
print()
print("── NEW grounding check (iterates the full 7-node universe) ──")
print(f"grounded = {new_grounded}" + ("                        <- CORRECT. Catches the hallucinated node." if not new_grounded else ""))
