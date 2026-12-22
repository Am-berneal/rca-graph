import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { computeRootCause } from '../lib/causalEngine';
import { ALL_NODES, BASE_EDGES, EVENTS } from '../lib/simulatorScenario';
import { CRITICALITY, INCIDENT_WINDOW_S } from '../data/businessImpact';

const LABELS = {
  cdn: 'CDN',
  firewall: 'Firewall',
  web_server: 'Web Server',
  app_server: 'App Server',
  db: 'Primary DB',
  search_service: 'Search Service',
  file_storage: 'File Storage',
};

const POS = {
  cdn: { x: 8, y: 64, w: 76, h: 48 },
  firewall: { x: 118, y: 64, w: 76, h: 48 },
  web_server: { x: 228, y: 64, w: 82, h: 48 },
  app_server: { x: 344, y: 64, w: 82, h: 48 },
  db: { x: 460, y: 4, w: 84, h: 48 },
  search_service: { x: 460, y: 64, w: 84, h: 48 },
  file_storage: { x: 460, y: 124, w: 84, h: 48 },
};

function pathFor(from, to) {
  const a = POS[from];
  const b = POS[to];
  const ax = a.x + a.w;
  const ay = a.y + a.h / 2;
  const bx = b.x;
  const by = b.y + b.h / 2;
  if (Math.abs(ay - by) < 1) return `M ${ax} ${ay} L ${bx} ${by}`;
  const midX = (ax + bx) / 2;
  return `M ${ax} ${ay} C ${midX} ${ay}, ${midX} ${by}, ${bx} ${by}`;
}

const TIER_CLASSES = {
  1: 'border-error text-error',
  2: 'border-secondary text-secondary',
  3: 'border-outline text-on-surface-variant',
};

export default function BusinessImpact() {
  const result = computeRootCause(BASE_EDGES, EVENTS, ALL_NODES);
  const chainSet = new Set(result.chain);
  const [selected, setSelected] = useState(null);

  const rows = ALL_NODES.map((id) => {
    const crit = CRITICALITY[id];
    const inChain = chainSet.has(id);
    const minutesAtRisk = inChain ? Math.max(0, (INCIDENT_WINDOW_S - EVENTS[id]) / 60) : 0;
    return { id, ...crit, inChain, isRoot: id === result.root, minutesAtRisk };
  });

  const customerFacingAffected = rows.filter((r) => r.inChain && r.customerFacing).length;
  const trafficPct = CRITICALITY.cdn.trafficPct;
  const windowMin = (INCIDENT_WINDOW_S / 60).toFixed(1);
  const selectedRow = selected ? rows.find((r) => r.id === selected) : null;

  function toggleSelect(id) {
    setSelected((cur) => (cur === id ? null : id));
  }

  return (
    <div className="max-w-5xl mx-auto px-page-margin py-gutter-lg flex flex-col gap-gutter-lg">
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="flex flex-col gap-gutter-xs border-b border-outline-variant pb-gutter-md"
      >
        <h1 className="font-headline text-headline-lg text-on-surface">Business Impact</h1>
        <p className="font-label text-label-md text-on-surface-variant">
          Translates the computed propagation chain into affected SLA tiers, traffic exposure, and minutes at
          risk — derived from the same root-cause result, not a separate reporting dashboard with its own
          stale mapping.
        </p>
      </motion.div>

      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="bg-surface-container border border-outline rounded-lg p-gutter-lg flex flex-col gap-gutter-md"
      >
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-outline-variant pb-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-primary text-[18px]">hub</span>
            <h2 className="font-title text-title-md text-on-surface">SLA-Weighted Dependency Graph</h2>
          </div>
          <span className="font-label text-label-md text-on-surface-variant">
            {ALL_NODES.length} services · {result.chain.length} in active blast radius
          </span>
        </div>

        <div className="bg-surface-container-low border border-outline-variant rounded-lg p-gutter-md overflow-x-auto">
          <svg viewBox="0 0 560 180" className="w-full h-auto min-w-[560px]">
            {BASE_EDGES.map(([from, to], i) => {
              const bothInChain = chainSet.has(from) && chainSet.has(to);
              const touchesSelected = selected && (from === selected || to === selected);
              return (
                <motion.path
                  key={i}
                  d={pathFor(from, to)}
                  fill="none"
                  stroke={touchesSelected ? '#A371F7' : bothInChain ? '#58A6FF' : '#30363D'}
                  strokeWidth={touchesSelected ? 2.6 : bothInChain ? 2 : 1.4}
                  markerEnd="url(#bi-arrow)"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.6, delay: i * 0.06, ease: [0.2, 0, 0, 1] }}
                />
              );
            })}
            <defs>
              <marker id="bi-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#58A6FF" />
              </marker>
            </defs>

            {ALL_NODES.map((id, idx) => {
              const n = POS[id];
              const isRoot = id === result.root;
              const inChain = chainSet.has(id);
              const isSelected = selected === id;
              const stroke = isSelected ? '#A371F7' : isRoot ? '#F85149' : inChain ? '#58A6FF' : '#30363D';
              const fill = isRoot ? '#2D1619' : inChain ? '#0F1F33' : '#161B22';
              return (
                <motion.g
                  key={id}
                  initial={{ opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: isSelected ? 1.04 : 1 }}
                  transition={{ duration: 0.3, delay: 0.3 + idx * 0.05 }}
                  onClick={() => toggleSelect(id)}
                  className="cursor-pointer"
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') toggleSelect(id); }}
                >
                  <rect x={n.x} y={n.y} width={n.w} height={n.h} rx={7} fill={fill} stroke={stroke} strokeWidth={isSelected ? 2.4 : isRoot ? 2 : 1.2} />
                  <text x={n.x + n.w / 2} y={n.y + 19} textAnchor="middle" fontFamily="Geist, sans-serif" fontSize="10.5" fontWeight="600" fill={isRoot ? '#FFA198' : '#E6EDF3'}>
                    {LABELS[id]}
                  </text>
                  <text x={n.x + n.w / 2} y={n.y + 36} textAnchor="middle" fontFamily="Geist Mono, monospace" fontSize="7.5" fill={isRoot ? '#FFA198' : '#8B949E'}>
                    {isRoot ? `ROOT · SLA tier ${CRITICALITY[id].tier}` : `SLA tier ${CRITICALITY[id].tier}`}
                  </text>
                </motion.g>
              );
            })}
          </svg>
        </div>

        <div className="flex items-center justify-between gap-gutter-sm">
          <p className="font-label text-label-md text-on-surface-variant">
            Click a service — in the graph or the table below — to see exactly why it's rated the way it is.
          </p>
          {selected && (
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="font-label text-label-md text-primary hover:underline shrink-0"
            >
              Clear selection
            </button>
          )}
        </div>

        <AnimatePresence>
          {selectedRow && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25 }}
              className="overflow-hidden"
            >
              <div className="bg-secondary-container/30 border border-secondary rounded-lg p-gutter-md flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <h3 className="font-title text-title-md text-on-surface">{LABELS[selectedRow.id]}</h3>
                  <span className={`inline-flex px-2 py-0.5 rounded-full border font-label text-label-md ${TIER_CLASSES[selectedRow.tier]}`}>
                    SLA tier {selectedRow.tier}
                  </span>
                </div>
                <p className="font-body text-body-sm text-on-surface-variant">
                  {selectedRow.isRoot
                    ? `This is the computed root cause — its own anomaly fired at t+${EVENTS[selectedRow.id]}s, the earliest event with no anomalous ancestor in the dependency graph.`
                    : selectedRow.inChain
                      ? `Downstream of the root cause (${LABELS[result.root]}) — its event fired at t+${EVENTS[selectedRow.id]}s, which is why it's counted in the active blast radius and carries ${selectedRow.minutesAtRisk.toFixed(1)} minutes of SLA risk.`
                      : `Not in the propagation chain — excluded as noise because it isn't downstream of ${LABELS[result.root]} in the dependency graph, regardless of its own timestamp.`}
                  {' '}{selectedRow.customerFacing ? 'Customer-facing.' : 'Not customer-facing.'}
                  {selectedRow.id === 'cdn' ? ` Carries ~${selectedRow.trafficPct}% of SLA-protected traffic.` : ''}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.section>

      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
        className="bg-surface-container border border-outline rounded-lg p-gutter-lg flex flex-col gap-gutter-md"
      >
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <h2 className="font-title text-title-md text-on-surface">Impact Summary</h2>
          <span className="px-2.5 py-0.5 rounded-full border border-primary text-primary font-label text-label-md">
            {windowMin} min incident window
          </span>
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="bg-primary-container/40 border border-primary rounded-lg p-gutter-lg"
        >
          <p className="font-title text-title-md text-on-surface">
            This incident's propagation chain covers {customerFacingAffected} customer-facing services,
            representing approximately {trafficPct}% of SLA-protected traffic.
          </p>
        </motion.div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="font-label text-label-md text-on-surface-variant uppercase tracking-wider border-b border-outline-variant">
                <th className="py-2 pr-gutter-sm font-normal">Service</th>
                <th className="py-2 pr-gutter-sm font-normal">Role in graph</th>
                <th className="py-2 pr-gutter-sm font-normal">Criticality tier</th>
                <th className="py-2 pl-gutter-sm font-normal text-right">Est. SLA minutes at risk</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <motion.tr
                  key={row.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: 0.35 + i * 0.05 }}
                  whileHover={{ backgroundColor: 'rgba(88,166,255,0.06)' }}
                  onClick={() => toggleSelect(row.id)}
                  className={`border-b cursor-pointer ${
                    selected === row.id ? 'border-secondary bg-secondary-container/20' : 'border-outline-variant'
                  } ${!row.inChain ? 'opacity-60' : ''}`}
                >
                  <td className="py-2.5 pr-gutter-sm font-label text-label-lg text-on-surface">{LABELS[row.id]}</td>
                  <td className="py-2.5 pr-gutter-sm font-body text-body-sm">
                    {row.isRoot ? (
                      <span className="text-error">Root cause (t+{EVENTS[row.id]}s)</span>
                    ) : row.inChain ? (
                      <span className="text-primary">Affected · {row.tag}</span>
                    ) : (
                      <span className="text-on-surface-variant">{row.tag}</span>
                    )}
                  </td>
                  <td className="py-2.5 pr-gutter-sm">
                    <span className={`inline-flex px-2 py-0.5 rounded-full border font-label text-label-md ${TIER_CLASSES[row.tier]}`}>
                      Tier {row.tier}
                    </span>
                  </td>
                  <td className="py-2.5 pl-gutter-sm text-right font-mono text-body-sm tabular-nums text-on-surface">
                    {row.minutesAtRisk.toFixed(1)} min
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.section>
    </div>
  );
}
