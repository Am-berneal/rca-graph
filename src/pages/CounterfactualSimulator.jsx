import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { computeRootCause } from '../lib/causalEngine';
import { ALL_NODES, BASE_EDGES, ADDABLE_EDGE, EVENTS } from '../lib/simulatorScenario';
import CounterfactualGraph from '../components/CounterfactualGraph';

function edgeKey(from, to) {
  return `${from}->${to}`;
}

export default function CounterfactualSimulator() {
  const [removedEdges, setRemovedEdges] = useState(new Set());
  const [addableActive, setAddableActive] = useState(false);
  const [lastRunKey, setLastRunKey] = useState('idle');

  const realResult = useMemo(() => computeRootCause(BASE_EDGES, EVENTS, ALL_NODES), []);

  const whatIfEdges = useMemo(() => {
    const kept = BASE_EDGES.filter(([f, t]) => !removedEdges.has(edgeKey(f, t)));
    return addableActive ? [...kept, ADDABLE_EDGE] : kept;
  }, [removedEdges, addableActive]);

  const whatIfResult = useMemo(
    () => computeRootCause(whatIfEdges, EVENTS, ALL_NODES),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [whatIfEdges, lastRunKey]
  );

  const baseRemovedCount = removedEdges.size;

  function toggleEdge(from, to) {
    const key = edgeKey(from, to);
    setRemovedEdges((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function rerun() {
    setLastRunKey(`${[...removedEdges].join(',')}|${addableActive}|${Date.now()}`);
  }

  const changed = whatIfResult?.root !== realResult?.root;
  const chainCollapsed = whatIfResult && realResult && whatIfResult.root === realResult.root && whatIfResult.chain.length < realResult.chain.length;

  return (
    <div className="max-w-7xl mx-auto px-page-margin py-gutter-lg flex flex-col gap-gutter-lg">
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="flex flex-col gap-gutter-xs border-b border-outline-variant pb-gutter-md"
      >
        <h1 className="font-headline text-headline-lg text-on-surface">What if the topology were different?</h1>
        <p className="font-label text-label-md text-on-surface-variant">
          Compare the real root-cause outcome against an editable counterfactual topology. Click a red × on an
          edge to remove it, the violet + to add the dashed one, then re-run — every result here is actually
          recomputed, not scripted.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg items-start">
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="bg-surface-container border border-outline rounded-lg p-gutter-lg flex flex-col gap-gutter-md"
        >
          <div className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-md text-on-surface">Real result</h2>
            <span className="px-2.5 py-0.5 rounded-full border border-error text-error font-label text-label-md">
              {realResult?.root === 'db' ? 'Primary DB' : realResult?.root} · Root Cause
            </span>
          </div>
          <div className="bg-surface-container-low border border-outline-variant rounded-lg p-gutter-md">
            <CounterfactualGraph edges={BASE_EDGES} result={realResult} />
          </div>
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.08 }}
          className="bg-surface-container border-2 border-secondary rounded-lg p-gutter-lg flex flex-col gap-gutter-md shadow-lg shadow-secondary/10"
        >
          <div className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-md text-on-surface">What-if (editable)</h2>
            <span className="px-2.5 py-0.5 rounded-full border border-secondary text-secondary font-label text-label-md">
              {baseRemovedCount} removed{addableActive ? ' · 1 added' : ''}
            </span>
          </div>
          <div className="bg-surface-container-low border border-outline-variant rounded-lg p-gutter-md">
            <CounterfactualGraph
              edges={whatIfEdges}
              result={whatIfResult}
              editable
              addableActive={addableActive}
              onToggleEdge={toggleEdge}
              onToggleAddable={() => setAddableActive((v) => !v)}
            />
          </div>
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={rerun}
            className="w-full inline-flex items-center justify-center gap-gutter-sm px-5 py-2.5 rounded-lg bg-gradient-to-br from-primary to-secondary text-white shadow-md shadow-secondary/20 font-body text-label-lg hover:opacity-90 transition-all duration-state-change ease-state-change cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">play_arrow</span>
            Re-run analysis
          </motion.button>
        </motion.section>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="flex flex-col sm:flex-row items-stretch gap-gutter-sm"
      >
        <div className="flex-1 flex items-center justify-between gap-gutter-sm px-gutter-md py-gutter-sm rounded-lg border border-error bg-error-container/20">
          <span className="font-label text-label-lg text-error">Real result: {realResult?.root === 'db' ? 'Primary DB' : realResult?.root}</span>
          <span className="font-mono text-label-md text-on-surface-variant">t+{EVENTS[realResult?.root]}s</span>
        </div>
        <span className="hidden sm:flex items-center text-on-surface-variant">
          <span className="material-symbols-outlined">compare_arrows</span>
        </span>
        <div
          className={`flex-1 flex items-center justify-between gap-gutter-sm px-gutter-md py-gutter-sm rounded-lg border ${
            changed ? 'border-secondary bg-secondary-container/20' : 'border-outline bg-surface-container-low'
          }`}
        >
          <span className={`font-label text-label-lg ${changed ? 'text-secondary' : 'text-on-surface-variant'}`}>
            What-if result: {whatIfResult?.root === 'db' ? 'Primary DB' : whatIfResult?.root}
          </span>
          <span className="font-mono text-label-md text-on-surface-variant">
            {changed ? `t+${EVENTS[whatIfResult?.root]}s · root changed` : chainCollapsed ? `chain collapsed to ${whatIfResult.chain.length} node(s)` : 'same as real result'}
          </span>
        </div>
      </motion.div>

      {chainCollapsed && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="font-body text-body-sm text-on-surface-variant -mt-2"
        >
          Note: the root didn't change, but removing that edge disconnected the real cascade from it — App
          Server, Web Server, Firewall, and CDN would now be wrongly excluded as unrelated noise instead of
          explained. The edge matters for the <em>explanation</em>, not just for picking who's at fault.
        </motion.p>
      )}
    </div>
  );
}
