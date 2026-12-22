import { motion } from 'framer-motion';

// Recreates the brand mark (root node pulling in evidence from a small
// dependency cluster) as a live, animated SVG instead of a static image --
// root node glows/pulses, the connecting edges continuously sweep energy
// back toward it, echoing the dependency-graph visuals used elsewhere in
// the app (DependencyGraphSVG's shimmer + pulse-ring treatment).
const NODES = {
  root: { x: 18, y: 74, r: 7.5 },
  a: { x: 35, y: 48, r: 5.5 },
  b: { x: 52, y: 27, r: 5 },
  c: { x: 53, y: 45, r: 5.5 },
  d: { x: 71, y: 45, r: 5 },
  e: { x: 60, y: 61, r: 5 },
};

const EDGES = [
  { from: 'root', to: 'a', accent: false },
  { from: 'root', to: 'e', accent: false },
  { from: 'root', to: 'c', accent: true },
  { from: 'a', to: 'b', accent: false },
  { from: 'a', to: 'c', accent: false },
  { from: 'b', to: 'c', accent: false },
  { from: 'c', to: 'd', accent: false },
  { from: 'd', to: 'e', accent: false },
];

export default function LogoMark({ size = 28, className = '' }) {
  return (
    <motion.svg
      viewBox="0 0 90 90"
      width={size}
      height={size}
      className={className}
      whileHover={{ scale: 1.12, rotate: -4 }}
      whileTap={{ scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 400, damping: 15 }}
    >
      <defs>
        <radialGradient id="logo-root-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#F85149" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#F85149" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* soft ambient glow behind the root node */}
      <circle cx={NODES.root.x} cy={NODES.root.y} r={16} fill="url(#logo-root-glow)" />

      {EDGES.map((edge, i) => {
        const from = NODES[edge.from];
        const to = NODES[edge.to];
        return (
          <motion.line
            key={i}
            x1={from.x}
            y1={from.y}
            x2={to.x}
            y2={to.y}
            stroke={edge.accent ? '#A371F7' : '#58A6FF'}
            strokeWidth={edge.accent ? 1.6 : 1.3}
            strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: [0, 1, 0.7] }}
            transition={{ duration: 0.8, delay: i * 0.08, ease: [0.2, 0, 0, 1] }}
          />
        );
      })}

      {/* traveling pulses: little dots sliding along each edge toward the root,
          suggesting evidence flowing in rather than a static decoration */}
      {EDGES.map((edge, i) => {
        const from = NODES[edge.from];
        const to = NODES[edge.to];
        return (
          <motion.circle
            key={`pulse-${i}`}
            r={1.4}
            fill={edge.accent ? '#A371F7' : '#58A6FF'}
            initial={{ cx: to.x, cy: to.y, opacity: 0 }}
            animate={{ cx: [to.x, from.x], cy: [to.y, from.y], opacity: [0, 1, 0] }}
            transition={{
              duration: 1.6,
              repeat: Infinity,
              repeatDelay: 1.4,
              delay: 0.9 + i * 0.22,
              ease: 'easeInOut',
            }}
          />
        );
      })}

      {Object.entries(NODES).map(([id, n], idx) => {
        const isRoot = id === 'root';
        return (
          <g key={id}>
            {isRoot && (
              <motion.circle
                cx={n.x}
                cy={n.y}
                r={n.r}
                fill="none"
                stroke="#FFA198"
                strokeWidth={1.4}
                initial={{ opacity: 0.8, scale: 1 }}
                animate={{ opacity: 0, scale: 1.9 }}
                transition={{ duration: 1.8, repeat: Infinity, ease: 'easeOut' }}
                style={{ transformOrigin: `${n.x}px ${n.y}px` }}
              />
            )}
            <motion.circle
              cx={n.x}
              cy={n.y}
              r={n.r}
              fill={isRoot ? '#F85149' : '#58A6FF'}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 14, delay: idx * 0.05 }}
            />
          </g>
        );
      })}
    </motion.svg>
  );
}
