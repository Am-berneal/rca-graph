"""
The deterministic core. No AI anywhere in this file.

Algorithm (the "earliest-anomaly + graph traversal" heuristic we scoped,
not real statistical causal inference):

1. Build forward adjacency (A -> B means A depends on B) and reverse
   adjacency (for finding what's downstream of a node).
2. A node is a "candidate root" if none of its ancestors (the things it
   depends on) are also showing an anomaly. If db is anomalous and
   app_server (which depends on db) is also anomalous, app_server is
   explained by db and is not a candidate root.
3. Among candidate roots, the one with the earliest timestamp is the
   root cause. If two candidate roots fall within TIE_WINDOW_S of each
   other, that is flagged explicitly rather than silently picked --
   this is the "auditable tie-breaking" piece: the rule is written
   down and its result is inspectable, not implicit in traversal order.
4. Everything downstream of the root (per the graph) is the propagation
   chain, ordered by timestamp. Anything anomalous that is NOT
   downstream of the root is excluded as noise -- a real distinction,
   not a hand-wave, because it's computed from the same graph.
"""
from __future__ import annotations
from collections import deque
from typing import Dict, List, Set

from schemas import DependencyGraph, IncidentEvent, RootCauseResult

TIE_WINDOW_S = 5.0


class GraphEngine:
    def __init__(self, graph: DependencyGraph):
        self.graph = graph
        self.forward: Dict[str, List[str]] = {n.id: [] for n in graph.nodes}
        self.reverse: Dict[str, List[str]] = {n.id: [] for n in graph.nodes}
        for e in graph.edges:
            self.forward[e.from_].append(e.to)
            self.reverse[e.to].append(e.from_)

    def _ancestors(self, node: str) -> Set[str]:
        """Nodes this node transitively depends on."""
        seen: Set[str] = set()
        q = deque(self.forward.get(node, []))
        while q:
            n = q.popleft()
            if n in seen:
                continue
            seen.add(n)
            q.extend(self.forward.get(n, []))
        return seen

    def _downstream(self, node: str) -> Set[str]:
        """Nodes that transitively depend on this node."""
        seen: Set[str] = set()
        q = deque(self.reverse.get(node, []))
        while q:
            n = q.popleft()
            if n in seen:
                continue
            seen.add(n)
            q.extend(self.reverse.get(n, []))
        return seen

    def compute_root_cause(self, events: List[IncidentEvent]) -> RootCauseResult:
        if not events:
            raise ValueError("No events to analyze")

        by_node: Dict[str, IncidentEvent] = {}
        for ev in events:
            # if a node has multiple events, keep the earliest -- that's
            # the one that matters for root-cause purposes
            if ev.node not in by_node or ev.timestamp_offset_s < by_node[ev.node].timestamp_offset_s:
                by_node[ev.node] = ev

        anomalous_nodes = set(by_node.keys())

        candidates = [
            node for node in anomalous_nodes
            if not (self._ancestors(node) & anomalous_nodes)
        ]
        candidates.sort(key=lambda n: by_node[n].timestamp_offset_s)

        root_node = candidates[0]
        tie_break_note = None
        if len(candidates) > 1:
            gap = by_node[candidates[1]].timestamp_offset_s - by_node[candidates[0]].timestamp_offset_s
            if gap <= TIE_WINDOW_S:
                # Explicit, documented rule -- not implicit traversal order.
                runner_up = candidates[1]
                blast_radius_root = len(self._downstream(root_node))
                blast_radius_runner = len(self._downstream(runner_up))
                if blast_radius_runner > blast_radius_root:
                    root_node, runner_up = runner_up, root_node
                tie_break_note = (
                    f"'{root_node}' and '{runner_up}' both look like independent root "
                    f"candidates within {gap:.1f}s of each other (tie window: {TIE_WINDOW_S}s). "
                    f"Tie-break rule applied: prefer the candidate with the larger downstream "
                    f"blast radius ({root_node} affects {len(self._downstream(root_node))} "
                    f"downstream nodes vs {len(self._downstream(runner_up))} for {runner_up})."
                )

        downstream_of_root = self._downstream(root_node)
        root_event = by_node[root_node]

        chain = [root_event] + sorted(
            (by_node[n] for n in anomalous_nodes if n in downstream_of_root),
            key=lambda e: e.timestamp_offset_s,
        )

        excluded = sorted(
            (ev for node, ev in by_node.items()
             if node != root_node and node not in downstream_of_root),
            key=lambda e: e.timestamp_offset_s,
        )

        confidence_note = (
            f"Heuristic confidence: root event is {chain[1].timestamp_offset_s - root_event.timestamp_offset_s:.0f}s "
            f"ahead of the next earliest downstream anomaly, across a {len(chain)}-node propagation chain. "
            "This is a time-gap heuristic, not a calibrated statistical estimate."
            if len(chain) > 1 else
            "Heuristic confidence: only one node in the chain -- no downstream corroboration yet."
        )

        return RootCauseResult(
            root_node=root_node,
            root_event=root_event,
            propagation_chain=chain,
            excluded_as_noise=excluded,
            tie_break_applied=tie_break_note,
            confidence_note=confidence_note,
        )
