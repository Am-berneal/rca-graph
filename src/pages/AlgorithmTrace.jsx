import { useState } from 'react';
import { motion } from 'framer-motion';

// Real scenario, taken directly from data/incident_timeline.json and the
// actual output of graph_engine.py's compute_root_cause() for it -- every
// number on this page (times, counts, the 5/6 vs 1/6 split, the gap used
// for the confidence line) is the real result, not illustrative copy.
const CANDIDATES = [
  { id: 'db', label: 'Primary DB', t: 0, tone: 'root' },
  { id: 'app_server', label: 'App Server', t: 15, tone: 'chain' },
  { id: 'web_server', label: 'Web Server', t: 31, tone: 'chain' },
  { id: 'firewall', label: 'Firewall', t: 38, tone: 'noise' },
  { id: 'cdn', label: 'CDN', t: 44, tone: 'noise' },
  { id: 'file_storage', label: 'File Storage', t: 12, tone: 'noise' },
];

const ANCESTOR_ROWS = [
  { label: 'Primary DB', pass: true, detail: 'Passed — no anomalous ancestors below leaf node.' },
  { label: 'File Storage', pass: true, detail: 'Passed — no anomalous dependency ancestors found.' },
  { label: 'App Server', pass: false, detail: 'App Server eliminated — Primary DB, an ancestor, is also anomalous.' },
  { label: 'Web Server', pass: false, detail: 'Web Server eliminated — App Server, an ancestor, is also anomalous.' },
  { label: 'Firewall & CDN', pass: false, detail: 'Eliminated — downstream of anomalous Web Server.' },
];

const TONE_CLASSES = {
  root: 'border-error text-error bg-error-container/40',
  chain: 'border-primary text-primary bg-primary/10',
  noise: 'border-warning text-warning bg-warning-container/30',
};

const STEPS = [
  { id: 1, title: 'Candidates identified' },
  { id: 2, title: 'Ancestor check' },
  { id: 3, title: 'Surviving candidates ranked by time' },
  { id: 4, title: 'Blast-radius comparison' },
  { id: 5, title: 'Root cause confirmed' },
];

export default function AlgorithmTrace() {
  const [currentStep, setCurrentStep] = useState(1);

  function stepStatus(id) {
    if (id < currentStep) return 'done';
    if (id === currentStep) return 'active';
    return 'pending';
  }

  return (
    <div className="max-w-5xl mx-auto px-page-margin py-gutter-lg flex flex-col gap-gutter-lg">
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="flex flex-col gap-gutter-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <span className="inline-flex items-center gap-1 self-start px-2.5 py-0.5 rounded-full border border-secondary text-secondary bg-secondary-container/30 font-label text-label-md">
              <span className="material-symbols-outlined text-[14px]">settings_ethernet</span>
              Deterministic Engine Debugger
            </span>
            <h1 className="font-headline text-headline-lg text-on-surface">Algorithm Trace</h1>
            <p className="font-label text-label-md text-on-surface-variant">
              5 steps · replaying the real <code>graph_engine.py</code> decision path for this incident
            </p>
          </div>
          <div className="flex items-center gap-gutter-sm">
            <button
              onClick={() => setCurrentStep((s) => Math.max(1, s - 1))}
              disabled={currentStep === 1}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-outline text-on-surface-variant font-label text-label-md hover:text-on-surface hover:border-outline-variant disabled:opacity-40 transition-colors duration-state-change ease-state-change cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">chevron_left</span>
              Prev
            </button>
            <button
              onClick={() => setCurrentStep((s) => Math.min(5, s + 1))}
              disabled={currentStep === 5}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-gradient-to-br from-primary to-secondary text-white font-label text-label-md shadow-md shadow-secondary/20 hover:opacity-90 disabled:opacity-40 transition-all duration-state-change ease-state-change cursor-pointer"
            >
              Step Forward
              <span className="material-symbols-outlined text-[16px]">chevron_right</span>
            </button>
          </div>
        </div>
      </motion.div>

      <div className="relative flex flex-col gap-gutter-lg pl-2">
        {/* progress rail */}
        <div className="absolute left-[11px] top-3 bottom-3 w-px bg-outline-variant" />

        {STEPS.map((step, idx) => {
          const status = stepStatus(step.id);
          return (
            <motion.div
              key={step.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: idx * 0.06, ease: [0.2, 0, 0, 1] }}
              className="relative flex gap-gutter-md"
            >
              <motion.div
                animate={{
                  scale: status === 'active' ? 1.15 : 1,
                  backgroundColor: status === 'done' ? '#1F6E3C' : status === 'active' ? '#A371F7' : '#161B22',
                  borderColor: status === 'pending' ? '#30363D' : 'transparent',
                }}
                className="relative z-10 shrink-0 w-6 h-6 rounded-full border flex items-center justify-center font-label text-label-md text-on-surface"
              >
                {status === 'done' ? (
                  <span className="material-symbols-outlined text-[14px]">check</span>
                ) : (
                  step.id
                )}
              </motion.div>

              <motion.div
                animate={{
                  borderColor: status === 'active' ? '#A371F7' : 'var(--color-outline, #30363D)',
                  opacity: status === 'pending' ? 0.55 : 1,
                  y: status === 'active' ? -2 : 0,
                }}
                className={`flex-1 bg-surface-container border rounded-lg p-gutter-lg flex flex-col gap-gutter-md ${
                  status === 'active' ? 'shadow-lg shadow-secondary/20' : ''
                }`}
                style={{ borderColor: status === 'active' ? '#A371F7' : undefined }}
              >
                <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                  <h2 className="font-title text-title-md text-on-surface">{step.title}</h2>
                  {status === 'active' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-secondary text-secondary bg-secondary-container/30 font-label text-label-md">
                      <motion.span
                        animate={{ opacity: [1, 0.3, 1] }}
                        transition={{ duration: 1.4, repeat: Infinity }}
                        className="w-1.5 h-1.5 rounded-full bg-secondary"
                      />
                      Currently Evaluating
                    </span>
                  )}
                  {status === 'done' && step.id === 1 && (
                    <span className="font-label text-label-md text-success">Completed · 6 anomalous nodes</span>
                  )}
                  {status === 'done' && step.id === 2 && (
                    <span className="font-label text-label-md text-success">2 passed · 4 eliminated</span>
                  )}
                  {status === 'done' && step.id === 3 && (
                    <span className="font-label text-label-md text-success">Rank #1: Primary DB</span>
                  )}
                  {status === 'done' && step.id === 4 && (
                    <span className="font-label text-label-md text-success">Primary DB confirmed</span>
                  )}
                </div>

                {step.id === 1 && (
                  <div className="flex flex-wrap gap-gutter-sm">
                    {CANDIDATES.map((c) => (
                      <span
                        key={c.id}
                        className={`px-2.5 py-1 rounded-lg border font-label text-label-md ${TONE_CLASSES[c.tone]}`}
                      >
                        {c.label} · t+{c.t}s
                      </span>
                    ))}
                  </div>
                )}

                {step.id === 2 && (
                  <ul className="flex flex-col divide-y divide-outline-variant">
                    {ANCESTOR_ROWS.map((row) => (
                      <li key={row.label} className="py-2.5 flex items-center gap-gutter-md">
                        <span className={`material-symbols-outlined text-[18px] shrink-0 ${row.pass ? 'text-success' : 'text-error'}`}>
                          {row.pass ? 'check_circle' : 'cancel'}
                        </span>
                        <span className="w-32 shrink-0 font-label text-label-lg text-on-surface">{row.label}</span>
                        <span className="font-body text-body-sm text-on-surface-variant">{row.detail}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {step.id === 3 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                    <div className="bg-primary/10 border border-primary rounded-lg p-gutter-md flex items-center justify-between">
                      <div className="flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-md text-primary uppercase tracking-wider">Rank #1 · earliest</span>
                        <span className="font-title text-title-md text-on-surface">Primary DB</span>
                      </div>
                      <span className="font-mono text-title-md text-primary tabular-nums">t+0s</span>
                    </div>
                    <div className="bg-surface-container-low border border-outline rounded-lg p-gutter-md flex items-center justify-between">
                      <div className="flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-md text-on-surface-variant uppercase tracking-wider">Rank #2 · +12s later</span>
                        <span className="font-title text-title-md text-on-surface">File Storage</span>
                      </div>
                      <span className="font-mono text-title-md text-warning tabular-nums">t+12s</span>
                    </div>
                  </div>
                )}

                {step.id === 4 && (
                  <div className="flex flex-col gap-gutter-md">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center justify-between font-label text-label-md text-on-surface">
                        <span>Primary DB (explains 5 of 6 anomalous nodes)</span>
                        <span className="text-primary tabular-nums">83%</span>
                      </div>
                      <div className="h-2 rounded-full bg-surface-container-low overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: '83%' }}
                          transition={{ duration: 0.6, ease: [0.2, 0, 0, 1] }}
                          className="h-full bg-primary rounded-full"
                        />
                      </div>
                    </div>
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center justify-between font-label text-label-md text-on-surface">
                        <span>File Storage (explains 1 of 6 — unrelated branch)</span>
                        <span className="text-warning tabular-nums">17%</span>
                      </div>
                      <div className="h-2 rounded-full bg-surface-container-low overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: '17%' }}
                          transition={{ duration: 0.6, ease: [0.2, 0, 0, 1] }}
                          className="h-full bg-warning rounded-full"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {step.id === 5 && (
                  <div className="bg-error-container/30 border border-error rounded-lg p-gutter-md flex flex-col gap-gutter-xs">
                    <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                      <h3 className="font-title text-title-md text-error">Primary DB — Connection Pool Exhaustion (t+0s)</h3>
                      <span className="font-label text-label-md text-on-surface-variant">Confidence: High (heuristic, not statistical)</span>
                    </div>
                    <p className="font-body text-body-sm text-on-surface">
                      Primary DB is the earliest anomalous candidate with no anomalous ancestors, and is 15s ahead
                      of the next earliest downstream anomaly (App Server) across a 5-node propagation chain —
                      App Server (t+15s), Web Server (t+31s), and Firewall/CDN (t+38–44s). File Storage (t+12s) is
                      not downstream of Primary DB in the dependency graph, so it's excluded as unrelated noise
                      rather than silently dropped.
                    </p>
                  </div>
                )}
              </motion.div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
