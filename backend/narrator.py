"""
The narrator's ONLY input is a RootCauseResult -- never raw events, never
the full graph, never anything the deterministic engine didn't already
compute. That's the whole point: if the LLM call fails or is unavailable,
the structured answer underneath it is already correct and usable on its
own (see README's honest "what degrades vs what breaks" note).

If no ANTHROPIC_API_KEY is set, this falls back to a template narrator.
The fallback is NOT trying to look like an LLM -- it's explicitly labeled
`source="template_fallback"` and the UI must display that, per the
"don't claim built features you don't have" rule we held to throughout.
"""
from __future__ import annotations
import os
from schemas import RootCauseResult, NarrationResult

_SYSTEM_PROMPT = """You are a narration layer for an incident root-cause system.
You will be given a JSON object that is the ALREADY-COMPUTED root cause of an
incident: a root node, a root event, an ordered propagation chain, and a list
of events excluded as unrelated noise. Your only job is to explain this in
clear, plain English for an on-call engineer.

Hard rules:
- Do not introduce any cause, node, or event that is not in the JSON you were given.
- Do not speculate about causes outside the propagation chain.
- If something in `excluded_as_noise` exists, mention briefly that it was
  investigated and ruled out as unrelated -- do not silently drop it.
- If `tie_break_applied` is set, mention that the choice between two
  candidates was close and explain the rule that broke the tie.
- Keep it to 4-6 sentences. No markdown, no bullet points, plain prose."""


def _template_fallback(result: RootCauseResult) -> str:
    chain_desc = " → ".join(
        f"{e.node} ({e.message.split('.')[0].strip()})" for e in result.propagation_chain
    )
    lines = [
        f"Root cause: {result.root_node} at t+{result.root_event.timestamp_offset_s:.0f}s — {result.root_event.message}",
        f"Propagation: {chain_desc}",
        result.confidence_note,
    ]
    if result.tie_break_applied:
        lines.append(f"Tie-break note: {result.tie_break_applied}")
    if result.excluded_as_noise:
        excluded_nodes = ", ".join(e.node for e in result.excluded_as_noise)
        lines.append(
            f"Also investigated and ruled out as unrelated: {excluded_nodes} "
            "(not downstream of the root cause in the dependency graph)."
        )
    return " ".join(lines)


def narrate(result: RootCauseResult) -> NarrationResult:
    api_key = os.environ.get("ANTHROPIC_API_KEY")
    if not api_key:
        return NarrationResult(
            narrative=_template_fallback(result),
            grounded=True,  # trivially true: the template only ever echoes fields from `result`
            source="template_fallback",
        )

    try:
        import anthropic

        client = anthropic.Anthropic(api_key=api_key)
        payload = result.model_dump_json(indent=2)
        response = client.messages.create(
            model="claude-sonnet-4-5",
            max_tokens=400,
            system=_SYSTEM_PROMPT,
            messages=[{"role": "user", "content": payload}],
        )
        narrative = "".join(
            block.text for block in response.content if block.type == "text"
        ).strip()

        # Minimal grounding check: every node name mentioned by the model
        # should already appear somewhere in the structured result we gave it.
        # Must be checked against the full universe of known node ids, not just
        # `allowed_nodes` itself -- checking a set against its own membership
        # is a tautology and can never catch a hallucinated node name.
        allowed_nodes = {result.root_node} | {e.node for e in result.propagation_chain} | {
            e.node for e in result.excluded_as_noise
        }
        all_known_nodes = {
            "cdn", "firewall", "web_server", "app_server", "db", "search_service", "file_storage",
        }
        grounded = all(
            node not in narrative or node in allowed_nodes
            for node in all_known_nodes
        )

        return NarrationResult(narrative=narrative, grounded=grounded, source="llm")
    except Exception as exc:  # network error, bad key, rate limit, etc.
        fallback = _template_fallback(result)
        return NarrationResult(
            narrative=f"[LLM call failed: {exc}. Showing structured fallback.] {fallback}",
            grounded=True,
            source="template_fallback",
        )
