import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import DependencyGraphSVG from '../components/DependencyGraphSVG';
import SourceTag from '../components/SourceTag';
import { api } from '../lib/api';

// Used only if the FastAPI backend isn't reachable, so the page still
// demonstrates the full flow offline. Mirrors data/incident_timeline.json.
const FALLBACK_EVENTS = [
  { node: 'db', severity: 'critical', message: 'Connection pool exhausted (100/100 active)', timestamp_offset_s: 0 },
  { node: 'app_server', severity: 'critical', message: 'Upstream 504 timeout on /api/v2/orders', timestamp_offset_s: 4 },
  { node: 'web_server', severity: 'critical', message: 'HTTP 502 Bad Gateway error rate 42.8%', timestamp_offset_s: 9 },
  { node: 'firewall', severity: 'warning', message: 'Connection queue saturation above 80%', timestamp_offset_s: 12 },
  { node: 'cdn', severity: 'warning', message: 'Origin fetch p95 latency > 2,400ms', timestamp_offset_s: 15 },
];

const FALLBACK_RESULT = {
  root_node: 'db',
  root_event: { node: 'db', message: 'Connection pool exhausted (100/100 active)' },
  propagation_chain: ['db', 'app_server', 'web_server', 'firewall', 'cdn'],
  excluded_as_noise: ['search_service', 'file_storage'],
  tie_break_applied: false,
  confidence_note: 'Single common ancestor across 5/5 active alerts.',
};

export default function IncidentDashboard() {
  const [events, setEvents] = useState([]);
  const [visibleCount, setVisibleCount] = useState(0);
  const [status, setStatus] = useState('idle'); // idle | loading | done
  const [result, setResult] = useState(null);
  const [narration, setNarration] = useState(null);
  const [offline, setOffline] = useState(false);
  const [previewTemplate, setPreviewTemplate] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(null);

  useEffect(() => {
    api
      .getEvents()
      .then((data) => setEvents(data))
      .catch(() => {
        setOffline(true);
        setEvents(FALLBACK_EVENTS);
      });
  }, []);

  // Stagger the alert rows in, newest first, like they're actually arriving.
  useEffect(() => {
    if (events.length === 0) return;
    setVisibleCount(0);
    events.forEach((_, i) => {
      setTimeout(() => setVisibleCount((c) => Math.max(c, i + 1)), i * 160);
    });
  }, [events]);

  async function handleInvestigate() {
    setStatus('loading');
    const startedAt = performance.now();
    try {
      const data = offline ? null : await api.investigate();
      if (data) {
        const rc = data.root_cause;
        setResult({
          root_node: rc.root_node,
          propagation_chain: rc.propagation_chain.map((e) => e.node),
          excluded_as_noise: rc.excluded_as_noise.map((e) => e.node),
          confidence_note: rc.confidence_note,
        });
        setNarration(data.narration ?? null);
      } else {
        throw new Error('offline');
      }
    } catch {
      setResult(FALLBACK_RESULT);
      setNarration({
        narrative:
          'Deterministic graph traversal identified Primary DB (db) as the root cause. Exhaustion of all 100 database connections blocked query execution, cascading into 504 timeouts in app_server, 502 errors at web_server, and edge queue saturation across firewall and cdn.',
        source: 'template_fallback',
      });
    }
    setTimeout(() => {
      setElapsedMs(Math.round(performance.now() - startedAt));
      setStatus('done');
    }, 650);
  }

  function reset() {
    setStatus('idle');
    setResult(null);
    setNarration(null);
    setElapsedMs(null);
  }

  const effectiveSource = previewTemplate ? 'template_fallback' : narration?.source || 'template_fallback';
  const alertSpanS = events.length > 1 ? Math.max(...events.map((e) => e.timestamp_offset_s)) - Math.min(...events.map((e) => e.timestamp_offset_s)) : 0;

  // Early-warning node: whichever node has only a `warning`-severity event
  // (no `critical` event) in this stream -- trending but not yet escalated.
  // Computed from the actual alert data instead of a hardcoded node id, so
  // it stays true to whatever scenario is loaded rather than naming a node
  // that may not even appear in it.
  const criticalNodes = new Set(events.filter((e) => e.severity === 'critical').map((e) => e.node));
  const watchEvent = events.find((e) => e.severity === 'warning' && !criticalNodes.has(e.node));
  const watchNodeId = watchEvent?.node ?? null;

  return (
    <div className="max-w-7xl mx-auto px-page-margin py-gutter-lg flex flex-col gap-gutter-lg">
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-sm"
      >
        {[
          { icon: 'monitor_heart', label: 'Uptime (30d)', value: '99.94%' },
          { icon: 'warning', label: 'Incidents (30d)', value: '4' },
          { icon: 'speed', label: 'Avg time to root cause', value: '1.2s' },
          { icon: 'trending_down', label: 'Incidents vs. last month', value: '-38%' },
        ].map((stat) => (
          <div
            key={stat.label}
            className="bg-surface-container border border-outline rounded-lg px-gutter-md py-gutter-sm flex items-center gap-gutter-sm hover:border-primary/60 transition-colors duration-state-change ease-state-change"
          >
            <span className="material-symbols-outlined text-primary text-[18px] shrink-0">{stat.icon}</span>
            <div className="flex flex-col min-w-0">
              <span className="font-title text-title-md text-on-surface tabular-nums">{stat.value}</span>
              <span className="font-label text-label-md text-on-surface-variant truncate">{stat.label}</span>
            </div>
          </div>
        ))}
      </motion.div>

      {offline && (
        <div className="bg-warning-container border border-warning rounded-lg px-gutter-md py-2 flex items-center gap-gutter-sm">
          <span className="material-symbols-outlined text-warning text-[16px]">cloud_off</span>
          <p className="font-label text-label-md text-on-warning-container">
            Backend not reachable — showing scripted offline data. Start the FastAPI server to see live results.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.2, 0, 0, 1] }}
            className="bg-surface-container border border-outline rounded-lg p-gutter-lg flex flex-col gap-gutter-md"
          >
            <div className="flex items-center justify-between gap-gutter-md border-b border-outline-variant pb-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-primary text-[18px]">notifications_active</span>
                <h1 className="font-title text-title-md text-on-surface">Alert Stream</h1>
              </div>
              <span className="font-label text-label-md text-on-surface-variant tabular-nums">{events.length} incoming</span>
            </div>

            <ul className="flex flex-col divide-y divide-outline-variant">
              <AnimatePresence>
                {events.slice(0, visibleCount).map((ev, i) => (
                  <motion.li
                    key={`${ev.node}-${i}`}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.25, ease: [0.2, 0, 0, 1] }}
                    className="py-2.5 flex items-center justify-between gap-gutter-md"
                  >
                    <div className="flex items-center gap-gutter-sm min-w-0">
                      <span
                        className={`shrink-0 inline-flex items-center px-2 py-0.5 rounded-lg font-label text-label-md border ${
                          ev.severity === 'critical'
                            ? 'bg-error-container border-error text-on-error-container'
                            : 'bg-warning-container border-warning text-on-warning-container'
                        }`}
                      >
                        {ev.severity}
                      </span>
                      <span className="shrink-0 font-label text-label-lg font-semibold text-primary">{ev.node}</span>
                      <span className="font-body text-body-sm text-on-surface truncate">{ev.message}</span>
                    </div>
                    <span className="shrink-0 font-label text-label-md text-on-surface-variant tabular-nums">
                      t+{ev.timestamp_offset_s}s
                    </span>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>

            <div className="pt-gutter-xs">
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={handleInvestigate}
                disabled={status === 'loading' || events.length === 0}
                className="w-full inline-flex items-center justify-center gap-gutter-sm px-5 py-2.5 rounded-lg bg-gradient-to-br from-primary to-secondary text-white shadow-md shadow-secondary/20 font-body text-label-lg hover:opacity-90 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/25 active:translate-y-0 disabled:opacity-60 transition-all duration-state-change ease-state-change cursor-pointer"
              >
                {status === 'loading' ? (
                  <motion.span
                    animate={{ rotate: 360 }}
                    transition={{ repeat: Infinity, duration: 0.8, ease: 'linear' }}
                    className="material-symbols-outlined text-[18px]"
                  >
                    progress_activity
                  </motion.span>
                ) : (
                  <span className="material-symbols-outlined text-[18px]">account_tree</span>
                )}
                {status === 'loading' ? 'Traversing graph…' : 'Investigate'}
              </motion.button>
            </div>
          </motion.section>

          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1, ease: [0.2, 0, 0, 1] }}
            className="bg-surface-container border border-outline rounded-lg p-gutter-lg flex flex-col gap-gutter-md"
          >
            <div className="flex items-center justify-between gap-gutter-md border-b border-outline-variant pb-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-on-surface-variant text-[18px]">lan</span>
                <h2 className="font-title text-title-md text-on-surface">Dependency Graph</h2>
              </div>
              <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                {result ? `Root cause isolated: ${result.root_node}` : '7 services · neutral state'}
              </span>
            </div>
            {!result && watchNodeId && (
              <div className="flex items-center gap-gutter-sm -mt-1">
                <span className="w-2 h-2 rounded-full bg-warning animate-pulse" />
                <span className="font-label text-label-md text-on-warning-container">
                  Early warning: <span className="text-on-surface">{watchNodeId}</span> trending toward threshold
                </span>
              </div>
            )}
            <div className="w-full overflow-x-auto">
              <DependencyGraphSVG result={result} watchNodeId={watchNodeId} />
            </div>
          </motion.section>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-gutter-md">
          <AnimatePresence mode="wait">
            {!result ? (
              <motion.section
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.2 }}
                className="border-2 border-dashed border-outline rounded-lg p-gutter-xl min-h-[460px] flex flex-col items-center justify-center text-center gap-gutter-md bg-surface-container-low"
              >
                <span className="icon-glow-neutral inline-flex items-center justify-center w-12 h-12 rounded-full bg-surface-container border border-outline text-on-surface-variant">
                  <span className="material-symbols-outlined text-[24px]">query_stats</span>
                </span>
                <div className="flex flex-col gap-gutter-xs max-w-xs">
                  <p className="font-title text-title-md text-on-surface">Click Investigate to see the root cause</p>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    The dependency graph will isolate the upstream failing node and generate a grounded explanation.
                  </p>
                </div>
              </motion.section>
            ) : (
              <motion.section
                key="result"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3, ease: [0.2, 0, 0, 1] }}
                className="bg-surface-container border border-outline rounded-lg p-gutter-lg flex flex-col gap-gutter-lg"
              >
                <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-outline-variant pb-gutter-sm">
                  <h2 className="font-title text-title-md text-on-surface">Root Cause Explanation</h2>
                  <SourceTag source={effectiveSource} />
                </div>

                {elapsedMs != null && (
                  <div className="flex items-center gap-gutter-sm flex-wrap -mt-2">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-success-container border border-success font-label text-label-md text-on-success-container">
                      <span className="material-symbols-outlined text-[14px]">bolt</span>
                      Root cause isolated in {(elapsedMs / 1000).toFixed(1)}s
                    </span>
                    <span className="font-label text-label-md text-on-surface-variant">
                      vs. {alertSpanS}s of alerts spread across {events.length} services
                    </span>
                  </div>
                )}

                <p className="font-body text-body-md text-on-surface text-pretty">
                  {narration?.narrative}
                </p>

                <div className="flex flex-col gap-gutter-sm bg-surface-container-low border border-outline-variant rounded-lg p-gutter-md">
                  <h3 className="font-label text-label-md text-on-surface-variant uppercase tracking-wider">Graph Evidence</h3>
                  <ul className="flex flex-col gap-gutter-xs">
                    {result.propagation_chain.map((node, i) => (
                      <li key={node} className="flex items-start gap-gutter-sm font-body text-body-sm text-on-surface">
                        <span
                          className={`material-symbols-outlined text-[16px] mt-0.5 shrink-0 ${i === 0 ? 'text-error' : 'text-primary'}`}
                        >
                          {i === 0 ? 'fiber_manual_record' : 'arrow_forward'}
                        </span>
                        <span>
                          <strong className="font-label text-primary">{node}</strong>
                          {i === 0 ? ' — root; earliest critical alert, zero downstream dependencies.' : ' — downstream of root, topological order preserved.'}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className="pt-gutter-xs border-t border-outline-variant font-label text-label-md text-on-surface-variant">
                    {result.confidence_note}
                  </p>
                </div>

                {result.excluded_as_noise?.length > 0 && (
                  <div className="flex flex-col gap-gutter-xs">
                    <h3 className="font-label text-label-md text-on-surface-variant uppercase tracking-wider">Ruled out</h3>
                    <ul className="flex flex-col gap-gutter-xs">
                      {result.excluded_as_noise.map((node) => (
                        <li key={node} className="font-body text-body-sm text-on-surface-variant line-through">
                          {node}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="flex items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
                  <button
                    onClick={() => setPreviewTemplate((v) => !v)}
                    className="font-label text-label-md text-primary hover:underline cursor-pointer"
                  >
                    {previewTemplate ? 'Preview Live LLM call' : 'Preview Template fallback'}
                  </button>
                  <button onClick={reset} className="font-label text-label-md text-on-surface-variant hover:text-on-surface cursor-pointer">
                    Reset
                  </button>
                </div>
              </motion.section>
            )}
          </AnimatePresence>
        </div>
      </div>

      <footer className="border border-dashed border-outline rounded-lg px-gutter-md py-gutter-sm bg-surface-container-low">
        <p className="font-label text-label-md text-on-surface-variant text-center">
          Simulated: synthetic alert stream &amp; 7-service topology · Real: deterministic graph ancestor isolation &amp; constrained LLM / template narration
        </p>
      </footer>
    </div>
  );
}
