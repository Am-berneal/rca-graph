import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { api } from '../lib/api';

const LAYER_X = { edge: 48, app: 264, data: 480 };
const NODE_W = 112;
const NODE_H = 44;

const DEFAULT_NODES = [
  { id: 'cdn', name: 'CDN', layer: 'edge', x: 24, y: 224 },
  { id: 'firewall', name: 'Firewall', layer: 'edge', x: 184, y: 224 },
  { id: 'web_server', name: 'Web Server', layer: 'app', x: 344, y: 224 },
  { id: 'app_server', name: 'App Server', layer: 'app', x: 344, y: 344 },
  { id: 'db', name: 'Primary DB', layer: 'data', x: 580, y: 120 },
  { id: 'search_service', name: 'Search Service', layer: 'data', x: 580, y: 240 },
  { id: 'file_storage', name: 'File Storage', layer: 'data', x: 580, y: 360 },
];

const DEFAULT_EDGES = [
  { from: 'cdn', to: 'firewall', label: 'routes' },
  { from: 'firewall', to: 'web_server', label: 'proxies' },
  { from: 'web_server', to: 'app_server', label: 'calls' },
  { from: 'app_server', to: 'db', label: 'queries' },
  { from: 'app_server', to: 'search_service', label: 'indexes' },
  { from: 'app_server', to: 'file_storage', label: 'stores' },
];

export default function TopologyConfig() {
  const [nodes, setNodes] = useState(DEFAULT_NODES);
  const [edges, setEdges] = useState(DEFAULT_EDGES);
  const [selectedId, setSelectedId] = useState('app_server');
  const [saveLabel, setSaveLabel] = useState('Save');
  const [offline, setOffline] = useState(false);
  const svgRef = useRef(null);
  const dragState = useRef(null);

  useEffect(() => {
    api
      .getGraph()
      .then((g) => {
        if (g?.nodes?.length) {
          setNodes((prev) =>
            g.nodes.map((n, i) => {
              const existing = prev.find((p) => p.id === n.id);
              return existing
                ? { ...existing, name: n.label || existing.name, layer: n.layer || existing.layer }
                : { id: n.id, name: n.label || n.id, layer: n.layer || 'app', x: 48, y: 40 + i * 70 };
            })
          );
        }
        if (g?.edges?.length) {
          setEdges(g.edges.map((e) => ({ from: e.from ?? e.from_, to: e.to, label: e.label || 'depends on' })));
        }
      })
      .catch(() => setOffline(true));
  }, []);

  const selected = nodes.find((n) => n.id === selectedId);
  const outgoing = edges.filter((e) => e.from === selectedId);
  const availableTargets = nodes.filter((n) => n.id !== selectedId && !outgoing.some((e) => e.to === n.id));

  function updateNode(id, patch) {
    setNodes((prev) => prev.map((n) => (n.id === id ? { ...n, ...patch } : n)));
  }

  function toLocalPoint(clientX, clientY) {
    const svg = svgRef.current;
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  }

  function onPointerDown(e, node) {
    e.stopPropagation();
    setSelectedId(node.id);
    const start = toLocalPoint(e.clientX, e.clientY);
    dragState.current = { id: node.id, origX: node.x, origY: node.y, start };

    function onMove(moveEv) {
      const cur = toLocalPoint(moveEv.clientX, moveEv.clientY);
      const { id, origX, origY, start } = dragState.current;
      const x = Math.max(8, Math.min(640 - NODE_W - 8, origX + (cur.x - start.x)));
      const y = Math.max(8, Math.min(520 - NODE_H - 8, origY + (cur.y - start.y)));
      updateNode(id, { x, y });
    }
    function onUp() {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    }
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }

  function addService() {
    const idx = nodes.length + 1;
    const newId = `svc_${idx}`;
    setNodes((prev) => [...prev, { id: newId, name: `Service ${idx}`, layer: 'app', x: 180, y: 100 }]);
    setSelectedId(newId);
  }

  function removeDependency(to) {
    setEdges((prev) => prev.filter((e) => !(e.from === selectedId && e.to === to)));
  }

  function addDependency(to) {
    if (!to) return;
    setEdges((prev) => [...prev, { from: selectedId, to, label: 'calls' }]);
  }

  function autoLayout() {
    const layers = { edge: [], app: [], data: [] };
    nodes.forEach((n) => (layers[n.layer] || layers.app).push(n));
    const next = [...nodes];
    ['edge', 'app', 'data'].forEach((layer) => {
      const list = layers[layer];
      const totalH = list.length * 76;
      const startY = Math.max(24, (520 - totalH) / 2);
      list.forEach((n, i) => {
        const idx = next.findIndex((x) => x.id === n.id);
        next[idx] = { ...next[idx], x: LAYER_X[layer], y: startY + i * 76 };
      });
    });
    setNodes(next);
  }

  async function save() {
    setSaveLabel('Saving…');
    try {
      if (!offline) {
        await api.saveGraph({
          nodes: nodes.map((n) => ({ id: n.id, label: n.name, layer: n.layer })),
          edges: edges.map((e) => ({ from: e.from, to: e.to })),
        });
      }
      setSaveLabel('Saved');
    } catch {
      setSaveLabel('Save failed');
    }
    setTimeout(() => setSaveLabel('Save'), 1500);
  }

  return (
    <div className="max-w-7xl mx-auto px-page-margin py-gutter-lg flex flex-col gap-gutter-md">
      <div className="flex flex-col gap-gutter-xs">
        <h2 className="font-headline text-headline-lg text-on-surface">Topology Config</h2>
        <p className="font-label text-label-md text-on-surface-variant max-w-lg">
          The dependency graph is data, not a hardcoded assumption — add, move, or rewire a service here and
          every downstream page (Dashboard, Trace, Simulator) reasons over the shape you just drew.
        </p>
      </div>
      <aside className="bg-surface-container border border-outline rounded-lg px-gutter-md py-2.5 flex items-center gap-gutter-sm">
        <span className="material-symbols-outlined text-on-surface-variant text-[18px] shrink-0">info</span>
        <p className="font-body text-body-sm text-on-surface-variant">
          {offline
            ? 'Backend not reachable — editing a local copy of the default topology.'
            : 'Editing the live topology served by the FastAPI backend. Save writes it back to dependency_graph.json.'}
        </p>
      </aside>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md items-stretch">
        <aside className="lg:col-span-3 bg-surface-container border border-outline rounded-lg p-gutter-md flex flex-col justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm border-b border-outline-variant pb-gutter-sm">
              <h1 className="font-title text-title-md text-on-surface">Services</h1>
              <span className="font-label text-label-md text-on-surface-variant tabular-nums">{nodes.length} total</span>
            </div>
            <ul className="flex flex-col gap-1">
              {nodes.map((n) => (
                <li key={n.id}>
                  <button
                    onClick={() => setSelectedId(n.id)}
                    className={`w-full px-3 py-2 rounded-lg border text-left flex items-center justify-between gap-2 transition-all duration-state-change ease-state-change cursor-pointer ${
                      n.id === selectedId
                        ? 'bg-primary-container border-primary text-on-surface'
                        : 'bg-surface-container-low border-outline-variant text-on-surface-variant hover:border-outline hover:text-on-surface'
                    }`}
                  >
                    <span className="font-body text-body-sm truncate">{n.name}</span>
                    <span
                      className={`shrink-0 px-1.5 py-0.5 rounded-lg bg-surface border border-outline-variant font-label text-label-md ${
                        n.id === selectedId ? 'text-primary' : 'text-on-surface-variant'
                      }`}
                    >
                      {n.layer}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <button
            onClick={addService}
            className="w-full inline-flex items-center justify-center gap-gutter-sm px-4 py-2 rounded-lg bg-surface-container-high text-on-surface border border-outline font-body text-label-lg hover:border-primary transition-all duration-state-change ease-state-change cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            Add Service
          </button>
        </aside>

        <section className="lg:col-span-6 bg-surface-container border border-outline rounded-lg flex flex-col overflow-hidden">
          <div className="px-gutter-md py-2.5 bg-surface-container border-b border-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex flex-wrap items-center gap-gutter-xs">
              <button
                onClick={addService}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-high border border-outline text-on-surface font-body text-body-sm hover:border-primary transition-all duration-state-change ease-state-change cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">add_box</span>
                Add node
              </button>
              <button
                onClick={autoLayout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-high border border-outline text-on-surface font-body text-body-sm hover:border-primary transition-all duration-state-change ease-state-change cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">auto_fix_high</span>
                Auto-layout
              </button>
            </div>
            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={save}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-gradient-to-br from-primary to-secondary text-white shadow-md shadow-secondary/20 font-body text-label-lg hover:opacity-90 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/25 active:translate-y-0 transition-all duration-state-change ease-state-change cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">save</span>
              {saveLabel}
            </motion.button>
          </div>

          <div className="relative flex-1 bg-surface-container-low min-h-[520px]">
            <svg
              ref={svgRef}
              viewBox="0 0 760 520"
              className="w-full h-full select-none cursor-grab active:cursor-grabbing"
              role="img"
              aria-label="Interactive service dependency graph editor"
            >
              <defs>
                <pattern id="cad-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                  <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#21262D" strokeWidth="0.75" />
                </pattern>
                <marker id="edge-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#8B949E" />
                </marker>
                <marker id="edge-arrow-active" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#58A6FF" />
                </marker>
                <linearGradient id="topo-grad-neutral" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#1C2128" />
                  <stop offset="100%" stopColor="#161B22" />
                </linearGradient>
                <linearGradient id="topo-grad-selected" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#173055" />
                  <stop offset="100%" stopColor="#122338" />
                </linearGradient>
                <motion.linearGradient
                  id="topo-shimmer"
                  gradientUnits="userSpaceOnUse"
                  x1={-260}
                  y1={0}
                  x2={0}
                  y2={0}
                  animate={{ x1: [-260, 760], x2: [0, 1020] }}
                  transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
                >
                  <stop offset="0%" stopColor="#58A6FF" stopOpacity="0" />
                  <stop offset="45%" stopColor="#58A6FF" stopOpacity="0.16" />
                  <stop offset="55%" stopColor="#A371F7" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="#A371F7" stopOpacity="0" />
                </motion.linearGradient>
              </defs>
              <rect width="760" height="520" fill="url(#cad-grid)" />

              {edges.map((edge, i) => {
                const src = nodes.find((n) => n.id === edge.from);
                const dst = nodes.find((n) => n.id === edge.to);
                if (!src || !dst) return null;
                const x1 = src.x + NODE_W / 2;
                const y1 = src.y + NODE_H / 2;
                const x2 = dst.x + NODE_W / 2;
                const y2 = dst.y + NODE_H / 2;
                const dx = x2 - x1;
                const dy = y2 - y1;
                const dist = Math.sqrt(dx * dx + dy * dy) || 1;
                const sx = x1 + (dx / dist) * 28;
                const sy = y1 + (dy / dist) * 28;
                const ex = x2 - (dx / dist) * 32;
                const ey = y2 - (dy / dist) * 32;
                const active = edge.from === selectedId || edge.to === selectedId;
                const mx = (sx + ex) / 2;
                const my = (sy + ey) / 2 - 5;
                return (
                  <g key={i}>
                    <motion.line
                      x1={sx}
                      y1={sy}
                      x2={ex}
                      y2={ey}
                      animate={{ stroke: active ? '#58A6FF' : '#8B949E', strokeWidth: active ? 1.8 : 1.3 }}
                      transition={{ duration: 0.2 }}
                      markerEnd={active ? 'url(#edge-arrow-active)' : 'url(#edge-arrow)'}
                    />
                    <rect x={mx - 22} y={my - 10} width="44" height="14" rx="3" fill="#12161D" />
                    <text x={mx} y={my} textAnchor="middle" fill={active ? '#A2C9FF' : '#8B949E'} fontFamily="Geist Mono, monospace" fontSize="10">
                      {edge.label}
                    </text>
                  </g>
                );
              })}

              {nodes.map((n, idx) => {
                const isSelected = n.id === selectedId;
                return (
                  <motion.g
                    key={n.id}
                    animate={{ x: n.x, y: n.y }}
                    transition={{ type: 'spring', stiffness: 700, damping: 45 }}
                    style={{ cursor: 'grab' }}
                    onPointerDown={(e) => onPointerDown(e, n)}
                  >
                    <motion.rect
                      width={NODE_W}
                      height={NODE_H}
                      rx={6}
                      initial={false}
                      animate={{
                        fill: isSelected ? 'url(#topo-grad-selected)' : 'url(#topo-grad-neutral)',
                        stroke: isSelected ? '#58A6FF' : '#30363D',
                        strokeWidth: isSelected ? 2 : 1.2,
                        strokeOpacity: isSelected ? 1 : [0.55, 1, 0.55],
                      }}
                      transition={
                        isSelected
                          ? { duration: 0.2 }
                          : {
                              fill: { duration: 0.2 },
                              strokeOpacity: { duration: 2.6, repeat: Infinity, ease: 'easeInOut', delay: idx * 0.15 },
                            }
                      }
                    />
                    {isSelected && (
                      <motion.rect width={NODE_W} height={NODE_H} rx={6} fill="none" stroke="#58A6FF" strokeWidth={2} className="pulse-ring" />
                    )}
                    <text x={NODE_W / 2} y={19} textAnchor="middle" fill="#E6EDF3" fontFamily="Geist, sans-serif" fontSize="12" fontWeight="600">
                      {n.name}
                    </text>
                    <text x={NODE_W / 2} y={34} textAnchor="middle" fill={isSelected ? '#58A6FF' : '#8B949E'} fontFamily="Geist Mono, monospace" fontSize="10">
                      {n.layer}
                    </text>
                  </motion.g>
                );
              })}

              <rect x="0" y="0" width="760" height="520" fill="url(#topo-shimmer)" style={{ mixBlendMode: 'screen', pointerEvents: 'none' }} />
            </svg>
            <span className="absolute bottom-3 left-3 font-label text-label-md text-on-surface-variant bg-surface-container border border-outline-variant rounded-lg px-2.5 py-1 pointer-events-none">
              Drag nodes to reposition · Click to inspect
            </span>
          </div>
        </section>

        <aside className="lg:col-span-3 bg-surface-container border border-outline rounded-lg p-gutter-md flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-sm border-b border-outline-variant pb-gutter-sm">
            <h2 className="font-title text-title-md text-on-surface">Node Details</h2>
            <span className="font-label text-label-md text-primary">selected</span>
          </div>

          <AnimatePresence mode="wait">
          {selected && (
            <motion.div
              key={selected.id}
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
              className="contents"
            >
              <div className="flex flex-col gap-1.5">
                <label className="font-label text-label-md text-on-surface-variant uppercase tracking-wider">Service Name</label>
                <input
                  value={selected.name}
                  onChange={(e) => updateNode(selected.id, { name: e.target.value || 'Unnamed' })}
                  className="w-full px-3 py-2 rounded-lg bg-surface-container-low border border-outline text-on-surface font-body text-body-sm transition-colors duration-state-change ease-state-change focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="font-label text-label-md text-on-surface-variant uppercase tracking-wider">Layer Type</label>
                <select
                  value={selected.layer}
                  onChange={(e) => updateNode(selected.id, { layer: e.target.value })}
                  className="w-full pl-3 pr-8 py-2 rounded-lg bg-surface-container-low border border-outline text-on-surface font-body text-body-sm transition-colors duration-state-change ease-state-change focus:border-primary focus:ring-1 focus:ring-primary cursor-pointer"
                >
                  <option value="edge">edge</option>
                  <option value="app">app</option>
                  <option value="data">data</option>
                </select>
              </div>

              <div className="flex flex-col gap-gutter-sm border-t border-outline-variant pt-gutter-md">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <h3 className="font-label text-label-md text-on-surface-variant uppercase tracking-wider">Direct Dependencies</h3>
                  <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                    {outgoing.length} {outgoing.length === 1 ? 'edge' : 'edges'}
                  </span>
                </div>
                <ul className="flex flex-col gap-1.5">
                  {outgoing.length === 0 && (
                    <li className="font-body text-body-sm text-on-surface-variant py-1">No outbound dependencies.</li>
                  )}
                  {outgoing.map((e) => {
                    const target = nodes.find((n) => n.id === e.to);
                    if (!target) return null;
                    return (
                      <li key={e.to} className="px-2.5 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant flex items-center justify-between gap-2">
                        <span className="font-body text-body-sm text-on-surface truncate">→ {target.name}</span>
                        <button
                          onClick={() => removeDependency(e.to)}
                          aria-label={`Remove dependency ${target.name}`}
                          className="text-on-surface-variant hover:text-error cursor-pointer inline-flex items-center"
                        >
                          <span className="material-symbols-outlined text-[16px]">close</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
                <AddDependencyRow options={availableTargets} onAdd={addDependency} />
              </div>
            </motion.div>
          )}
          </AnimatePresence>
        </aside>
      </div>
    </div>
  );
}

function AddDependencyRow({ options, onAdd }) {
  const [value, setValue] = useState('');
  useEffect(() => {
    if (options.length && !options.some((o) => o.id === value)) setValue(options[0]?.id || '');
  }, [options]); // eslint-disable-line react-hooks/exhaustive-deps

  if (options.length === 0) return null;

  return (
    <div className="flex items-center gap-gutter-xs pt-gutter-xs">
      <select
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="flex-1 min-w-0 pl-2.5 pr-7 py-1.5 rounded-lg bg-surface-container-low border border-outline text-on-surface font-body text-body-sm transition-colors duration-state-change ease-state-change focus:border-primary focus:ring-1 focus:ring-primary cursor-pointer"
      >
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.name}
          </option>
        ))}
      </select>
      <button
        onClick={() => onAdd(value)}
        className="shrink-0 px-3 py-1.5 rounded-lg bg-primary-container border border-primary text-on-primary-container font-label text-label-md hover:opacity-90 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/25 active:translate-y-0 cursor-pointer"
      >
        Add
      </button>
    </div>
  );
}
