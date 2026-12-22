// A faithful JS port of backend/graph_engine.py's compute_root_cause, used
// only by the Counterfactual Simulator page so "what-if" results are
// genuinely recomputed from whatever topology the user builds, not scripted
// per-scenario copy. Keep this in lockstep with graph_engine.py's algorithm.

const TIE_WINDOW_S = 5;

function ancestors(node, forward) {
  const seen = new Set();
  const queue = [...(forward[node] || [])];
  while (queue.length) {
    const n = queue.shift();
    if (seen.has(n)) continue;
    seen.add(n);
    queue.push(...(forward[n] || []));
  }
  return seen;
}

function downstream(node, reverse) {
  const seen = new Set();
  const queue = [...(reverse[node] || [])];
  while (queue.length) {
    const n = queue.shift();
    if (seen.has(n)) continue;
    seen.add(n);
    queue.push(...(reverse[n] || []));
  }
  return seen;
}

/**
 * @param {Array<[string, string]>} edges - [from, to] meaning "from depends on to"
 * @param {Record<string, number>} events - { nodeId: timestampSeconds } for anomalous nodes only
 * @param {string[]} allNodes - full node id list (so isolated nodes still resolve)
 */
export function computeRootCause(edges, events, allNodes) {
  const forward = Object.fromEntries(allNodes.map((n) => [n, []]));
  const reverse = Object.fromEntries(allNodes.map((n) => [n, []]));
  for (const [from, to] of edges) {
    forward[from].push(to);
    reverse[to].push(from);
  }

  const anomalousNodes = new Set(Object.keys(events));
  if (anomalousNodes.size === 0) return null;

  const candidates = [...anomalousNodes].filter((node) => {
    const anc = ancestors(node, forward);
    return ![...anc].some((a) => anomalousNodes.has(a));
  });
  candidates.sort((a, b) => events[a] - events[b]);

  let root = candidates[0];
  let tieNote = null;
  if (candidates.length > 1) {
    const runnerUp = candidates[1];
    const gap = events[runnerUp] - events[root];
    if (gap <= TIE_WINDOW_S) {
      const blastRoot = downstream(root, reverse).size;
      const blastRunner = downstream(runnerUp, reverse).size;
      let winner = root;
      let loser = runnerUp;
      if (blastRunner > blastRoot) {
        winner = runnerUp;
        loser = root;
      }
      tieNote = `'${winner}' and '${loser}' tie within ${gap.toFixed(1)}s -- preferring larger downstream blast radius.`;
      root = winner;
    }
  }

  const downstreamOfRoot = downstream(root, reverse);
  const restOfChain = [...anomalousNodes]
    .filter((n) => n !== root && downstreamOfRoot.has(n))
    .sort((a, b) => events[a] - events[b]);
  const chain = [root, ...restOfChain];
  const excluded = [...anomalousNodes].filter((n) => n !== root && !downstreamOfRoot.has(n));

  return { root, chain, excluded, candidates, tieNote };
}
