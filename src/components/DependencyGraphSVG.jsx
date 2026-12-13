import { motion } from 'framer-motion';

// Static 7-service layout matching the backend's dependency_graph.json topology.
const NODES = {
  cdn: { label: 'CDN', x: 12, y: 102, w: 90, h: 44 },
  firewall: { label: 'Firewall', x: 136, y: 102, w: 90, h: 44 },
  web_server: { label: 'Web Server', x: 260, y: 102, w: 104, h: 44 },
  app_server: { label: 'App Server', x: 398, y: 102, w: 104, h: 44 },
  db: { label: 'Primary DB', x: 538, y: 26, w: 94, h: 44 },
  search_service: { label: 'Search Service', x: 538, y: 102, w: 94, h: 44 },
  file_storage: { label: 'File Storage', x: 538, y: 178, w: 94, h: 44 },
};

const EDGES = [
  { from: 'cdn', to: 'firewall', path: 'M 102 124 L 132 124' },
  { from: 'firewall', to: 'web_server', path: 'M 226 124 L 256 124' },
  { from: 'web_server', to: 'app_server', path: 'M 364 124 L 394 124' },
  { from: 'app_server', to: 'db', path: 'M 502 110 C 522 110, 514 48, 534 48' },
  { from: 'app_server', to: 'search_service', path: 'M 502 124 L 534 124' },
  { from: 'app_server', to: 'file_storage', path: 'M 502 138 C 522 138, 514 200, 534 200' },
];

const NODE_ORDER = Object.keys(NODES);

export default function DependencyGraphSVG({ result, watchNodeId }) {
  const rootNode = result?.root_node;
  const chain = new Set(result?.propagation_chain || []);
  const noise = new Set(result?.excluded_as_noise || []);
  // Early-warning: a node whose metric is trending toward threshold but hasn't
  // alerted yet. Only shown before an investigation, so it's a genuine "before
  // it cascades" signal rather than decoration layered on a finished result.
  const watchNode = !result && watchNodeId ? NODES[watchNodeId] : null;

  function edgeIsActive(edge) {
    return rootNode && chain.has(edge.from) && chain.has(edge.to);
  }

  return (
    <svg viewBox="0 0 640 248" className="w-full h-auto min-w-[540px]" role="img" aria-label="Service dependency graph">
      <defs>
        <marker id="arrow-neutral" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#8B949E" />
        </marker>
        <marker id="arrow-alert" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#F85149" />
        </marker>

        {/* Per-state node fills -- a soft diagonal gradient instead of a flat color */}
        <linearGradient id="grad-neutral" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1C2128" />
          <stop offset="100%" stopColor="#161B22" />
        </linearGradient>
        <linearGradient id="grad-chain" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#15304F" />
          <stop offset="100%" stopColor="#0F1F33" />
        </linearGradient>
        <linearGradient id="grad-root" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#4A1217" />
          <stop offset="100%" stopColor="#2D1619" />
        </linearGradient>

        {/* A soft highlight band that continuously sweeps across the whole graph,
            purely decorative -- gives the diagram a sense of "being alive" even
            at rest, instead of looking like a static diagram screenshot. */}
        <motion.linearGradient
          id="shimmer"
          gradientUnits="userSpaceOnUse"
          x1={-200}
          y1={0}
          x2={0}
          y2={0}
          animate={{ x1: [-200, 640], x2: [0, 840] }}
          transition={{ duration: 5, repeat: Infinity, ease: 'linear' }}
        >
          <stop offset="0%" stopColor="#58A6FF" stopOpacity="0" />
          <stop offset="45%" stopColor="#58A6FF" stopOpacity="0.18" />
          <stop offset="55%" stopColor="#A371F7" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#A371F7" stopOpacity="0" />
        </motion.linearGradient>
      </defs>

      {EDGES.map((edge, i) => {
        const active = edgeIsActive(edge);
        return (
          <motion.path
            key={i}
            d={edge.path}
            fill="none"
            initial={false}
            animate={{ stroke: active ? '#F85149' : '#8B949E', strokeWidth: active ? 2 : 1.5 }}
            transition={{ duration: 0.35 }}
            className={active ? 'edge-flowing' : ''}
            markerEnd={active ? 'url(#arrow-alert)' : 'url(#arrow-neutral)'}
          />
        );
      })}

      {NODE_ORDER.map((id, idx) => {
        const n = NODES[id];
        const isRoot = id === rootNode;
        const isChain = chain.has(id) && !isRoot;
        const isNoise = noise.has(id);
        const fillUrl = isRoot ? 'url(#grad-root)' : isChain ? 'url(#grad-chain)' : 'url(#grad-neutral)';
        const stroke = isRoot ? '#F85149' : isChain ? '#58A6FF' : '#30363D';
        const textFill = isRoot ? '#FFA198' : isChain ? '#A2C9FF' : isNoise ? '#8B949E' : '#E6EDF3';

        return (
          <g key={id}>
            <motion.rect
              x={n.x}
              y={n.y}
              width={n.w}
              height={n.h}
              rx={6}
              initial={false}
              animate={{
                fill: fillUrl,
                stroke,
                strokeWidth: isRoot ? 2 : 1.2,
                strokeOpacity: isRoot || isChain ? 1 : [0.55, 1, 0.55],
                opacity: isNoise ? 0.4 : 1,
              }}
              transition={
                isRoot || isChain
                  ? { duration: 0.35, ease: [0.2, 0, 0, 1] }
                  : {
                      fill: { duration: 0.35 },
                      opacity: { duration: 0.35 },
                      strokeOpacity: { duration: 2.6, repeat: Infinity, ease: 'easeInOut', delay: idx * 0.15 },
                    }
              }
            />
            {isRoot && (
              <>
                <motion.rect x={n.x} y={n.y} width={n.w} height={n.h} rx={6} fill="none" stroke="#F85149" strokeWidth={2} className="pulse-ring" />
                <motion.rect
                  x={n.x}
                  y={n.y}
                  width={n.w}
                  height={n.h}
                  rx={6}
                  fill="none"
                  stroke="#FFA198"
                  strokeWidth={1.5}
                  className="pulse-ring"
                  style={{ animationDelay: '0.5s' }}
                />
              </>
            )}
            {isChain && (
              <motion.rect
                x={n.x}
                y={n.y}
                width={n.w}
                height={n.h}
                rx={6}
                fill="none"
                stroke="#58A6FF"
                initial={{ opacity: 0.9, scale: 1.25 }}
                animate={{ opacity: 0, scale: 1 }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
                style={{ transformOrigin: `${n.x + n.w / 2}px ${n.y + n.h / 2}px` }}
              />
            )}
            <motion.text
              x={n.x + n.w / 2}
              y={n.y + n.h / 2 + 4}
              textAnchor="middle"
              fontFamily="Geist, sans-serif"
              fontSize="12"
              fontWeight="500"
              animate={{ fill: textFill }}
              transition={{ duration: 0.35 }}
              style={{ textDecoration: isNoise ? 'line-through' : 'none' }}
            >
              {n.label}
            </motion.text>
          </g>
        );
      })}

      {/* Decorative shimmer sweep, blended on top so it tints without flattening the real colors */}
      <rect x="0" y="0" width="640" height="248" fill="url(#shimmer)" style={{ mixBlendMode: 'screen', pointerEvents: 'none' }} />

      {watchNode && (
        <g style={{ pointerEvents: 'none' }}>
          <motion.rect
            x={watchNode.x}
            y={watchNode.y}
            width={watchNode.w}
            height={watchNode.h}
            rx={6}
            fill="none"
            stroke="#D29922"
            strokeWidth={1.5}
            strokeDasharray="4 3"
            animate={{ strokeOpacity: [0.4, 1, 0.4] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          />
          <g transform={`translate(${watchNode.x + watchNode.w - 10}, ${watchNode.y - 10})`}>
            <motion.circle
              r={9}
              fill="#D29922"
              animate={{ scale: [1, 1.15, 1] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            />
            {/* simple up-trend arrow, drawn as a path so it doesn't depend on the icon font rendering inside <svg> */}
            <path d="M -4 3 L -1 -1 L 1.5 1.5 L 4 -3" fill="none" stroke="#281800" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M 1 -3 L 4 -3 L 4 0" fill="none" stroke="#281800" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </g>
      )}
    </svg>
  );
}
