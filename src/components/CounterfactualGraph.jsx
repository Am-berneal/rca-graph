import { motion } from 'framer-motion';
import { ALL_NODES, BASE_EDGES, ADDABLE_EDGE, EVENTS } from '../lib/simulatorScenario';

const LABELS = {
  cdn: 'CDN',
  firewall: 'Firewall',
  web_server: 'Web Server',
  app_server: 'App Server',
  db: 'Primary DB',
  search_service: 'Search Svc',
  file_storage: 'File Storage',
};

const POS = {
  cdn: { x: 8, y: 64, w: 58, h: 32 },
  firewall: { x: 82, y: 64, w: 58, h: 32 },
  web_server: { x: 156, y: 64, w: 64, h: 32 },
  app_server: { x: 236, y: 64, w: 64, h: 32 },
  db: { x: 316, y: 8, w: 58, h: 32 },
  search_service: { x: 316, y: 64, w: 58, h: 32 },
  file_storage: { x: 316, y: 120, w: 58, h: 32 },
};

function edgeKey(from, to) {
  return `${from}->${to}`;
}

function pathFor(from, to) {
  const a = POS[from];
  const b = POS[to];
  const ax = a.x + a.w;
  const ay = a.y + a.h / 2;
  const bx = b.x;
  const by = b.y + b.h / 2;
  if (Math.abs(ay - by) < 1) {
    return `M ${ax} ${ay} L ${bx} ${by}`;
  }
  const midX = (ax + bx) / 2;
  return `M ${ax} ${ay} C ${midX} ${ay}, ${midX} ${by}, ${bx} ${by}`;
}

export default function CounterfactualGraph({
  edges,
  result,
  editable = false,
  addableActive = false,
  onToggleEdge,
  onToggleAddable,
}) {
  const edgeSet = new Set(edges.map(([f, t]) => edgeKey(f, t)));
  const chainSet = new Set(result?.chain || []);
  const excludedSet = new Set(result?.excluded || []);
  const rootNode = result?.root;

  return (
    <svg viewBox="0 0 380 160" className="w-full h-auto">
      {BASE_EDGES.map(([from, to]) => {
        const key = edgeKey(from, to);
        const present = edgeSet.has(key);
        const bothInChain = chainSet.has(from) && chainSet.has(to);
        const mid = (() => {
          const a = POS[from];
          const b = POS[to];
          return { x: (a.x + a.w + b.x) / 2, y: (a.y + a.h / 2 + b.y + b.h / 2) / 2 };
        })();
        return (
          <g key={key}>
            <motion.path
              d={pathFor(from, to)}
              fill="none"
              stroke={!present ? '#30363D' : bothInChain ? '#F85149' : '#58A6FF'}
              strokeWidth={bothInChain ? 2 : 1.4}
              strokeDasharray={present ? undefined : '3 3'}
              animate={{ opacity: present ? 1 : 0.4 }}
            />
            {editable && (
              <>
                <path d={pathFor(from, to)} fill="none" stroke="transparent" strokeWidth={14} className="cursor-pointer" onClick={() => onToggleEdge(from, to)} />
                {present && (
                  <g
                    transform={`translate(${mid.x}, ${mid.y})`}
                    className="cursor-pointer"
                    onClick={() => onToggleEdge(from, to)}
                  >
                    <circle r={6} fill="#2D1619" stroke="#F85149" strokeWidth={1.2} />
                    <path d="M -2.2 -2.2 L 2.2 2.2 M 2.2 -2.2 L -2.2 2.2" stroke="#F85149" strokeWidth={1.2} strokeLinecap="round" />
                  </g>
                )}
              </>
            )}
          </g>
        );
      })}

      {editable && (
        <g>
          <motion.path
            d={pathFor(ADDABLE_EDGE[0], ADDABLE_EDGE[1])}
            fill="none"
            stroke="#A371F7"
            strokeWidth={addableActive ? 2 : 1.2}
            strokeDasharray={addableActive ? undefined : '2 3'}
            animate={{ opacity: addableActive ? 1 : 0.5 }}
          />
          <g
            transform={(() => {
              const a = POS[ADDABLE_EDGE[0]];
              const b = POS[ADDABLE_EDGE[1]];
              return `translate(${(a.x + a.w + b.x) / 2}, ${(a.y + a.h / 2 + b.y + b.h / 2) / 2})`;
            })()}
            className="cursor-pointer"
            onClick={onToggleAddable}
          >
            <circle r={6} fill={addableActive ? '#2E1A47' : '#161B22'} stroke="#A371F7" strokeWidth={1.2} />
            <path d="M -2.4 0 L 2.4 0 M 0 -2.4 L 0 2.4" stroke="#A371F7" strokeWidth={1.2} strokeLinecap="round" />
          </g>
        </g>
      )}

      {ALL_NODES.map((id) => {
        const n = POS[id];
        const hasEvent = id in EVENTS;
        const isRoot = id === rootNode;
        const isChain = chainSet.has(id) && !isRoot;
        const isExcluded = excludedSet.has(id);
        const stroke = isRoot ? '#F85149' : isChain ? '#58A6FF' : '#30363D';
        const fill = isRoot ? '#2D1619' : isChain ? '#0F1F33' : '#161B22';
        return (
          <g key={id}>
            <rect x={n.x} y={n.y} width={n.w} height={n.h} rx={6} fill={fill} stroke={stroke} strokeWidth={isRoot ? 2 : 1.2} />
            <text x={n.x + n.w / 2} y={n.y + 13} textAnchor="middle" fontFamily="Geist, sans-serif" fontSize="8.5" fontWeight="600" fill={isRoot ? '#FFA198' : isExcluded ? '#8B949E' : '#E6EDF3'}>
              {LABELS[id]}
            </text>
            <text x={n.x + n.w / 2} y={n.y + 24} textAnchor="middle" fontFamily="Geist Mono, monospace" fontSize="7" fill={isRoot ? '#FFA198' : '#8B949E'}>
              {isRoot ? `ROOT · t+${EVENTS[id]}s` : isExcluded ? `noise · t+${EVENTS[id]}s` : hasEvent ? `t+${EVENTS[id]}s` : 'nominal'}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
