import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { fixes, fixSummary } from '../data/fixVerification';
import { computeRootCause } from '../lib/causalEngine';
import { ALL_NODES, BASE_EDGES, EVENTS } from '../lib/simulatorScenario';

const STATS = [
  { icon: 'fact_check', label: 'fixes verified', value: fixSummary.verified, tone: 'primary' },
  { icon: 'trending_up', label: 'held', value: fixSummary.held, tone: 'success' },
  { icon: 'warning', label: 'recurred', value: fixSummary.recurred, tone: 'warning' },
];

const TONE_CLASSES = {
  primary: 'bg-primary/15 text-primary',
  success: 'bg-success-container text-success',
  warning: 'bg-warning-container text-warning',
};

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'held', label: 'Held' },
  { id: 'recurred', label: 'Recurred' },
];

// INC-2026-1142 ("Primary DB connection pool exhaustion") is the one fix in this
// list that maps onto the real, shared incident scenario (lib/simulatorScenario.js)
// that also backs the Counterfactual Simulator and Business Impact pages. That
// means we can actually re-run the real root-cause engine against it live, instead
// of only ever displaying the pre-written sample outcome.
const LIVE_CHECKABLE_INCIDENT_ID = 'INC-2026-1142';
const LIVE_CHECKABLE_ROOT = 'db';

export default function FixVerification() {
  const [filter, setFilter] = useState('all');
  const [liveCheck, setLiveCheck] = useState(null); // null | 'running' | { root, matches, at }

  const visibleFixes = filter === 'all' ? fixes : fixes.filter((f) => f.outcome === filter);

  function runLiveCheck() {
    setLiveCheck('running');
    // Real computation, not a canned response -- same engine the Simulator uses.
    window.setTimeout(() => {
      const result = computeRootCause(BASE_EDGES, EVENTS, ALL_NODES);
      setLiveCheck({
        root: result.root,
        matches: result.root === LIVE_CHECKABLE_ROOT,
        at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      });
    }, 550); // short, real delay so "running" state is visible -- not instant/fake
  }

  return (
    <div className="max-w-5xl mx-auto px-page-margin py-gutter-lg flex flex-col gap-gutter-lg">
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="flex flex-col gap-gutter-xs border-b border-outline-variant pb-gutter-md"
      >
        <h1 className="font-headline text-headline-lg text-on-surface">Fix Verification</h1>
        <p className="font-label text-label-md text-on-surface-variant">
          Track whether applied remediations actually prevented root-cause recurrence — the loop every other
          page in this app stops short of closing.
        </p>
      </motion.div>

      <motion.div
        initial="hidden"
        animate="show"
        variants={{ show: { transition: { staggerChildren: 0.07 } } }}
        className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm"
      >
        {STATS.map((stat) => (
          <motion.div
            key={stat.label}
            variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } }}
            whileHover={{ y: -2 }}
            className="bg-surface-container border border-outline rounded-lg p-gutter-md flex items-center gap-gutter-md hover:border-primary/60 transition-colors duration-state-change ease-state-change"
          >
            <span className={`shrink-0 w-11 h-11 rounded-lg flex items-center justify-center ${TONE_CLASSES[stat.tone]}`}>
              <span className="material-symbols-outlined text-[22px]">{stat.icon}</span>
            </span>
            <div className="flex flex-col">
              <span className="font-label text-headline-md text-on-surface tabular-nums">{stat.value}</span>
              <span className="font-label text-label-md text-on-surface-variant">{stat.label}</span>
            </div>
          </motion.div>
        ))}
      </motion.div>

      <div className="flex items-center gap-gutter-xs">
        {FILTERS.map((f) => {
          const active = filter === f.id;
          const count = f.id === 'all' ? fixes.length : fixes.filter((x) => x.outcome === f.id).length;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-gutter-sm py-1.5 rounded-full font-label text-label-md border transition-colors duration-state-change ease-state-change ${
                active
                  ? 'bg-primary/15 border-primary text-primary'
                  : 'border-outline text-on-surface-variant hover:border-outline-variant hover:text-on-surface'
              }`}
            >
              {f.label} <span className="tabular-nums opacity-70">({count})</span>
            </button>
          );
        })}
      </div>

      <motion.div
        key={filter}
        initial="hidden"
        animate="show"
        variants={{ show: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } } }}
        className="flex flex-col gap-gutter-md"
      >
        {visibleFixes.length === 0 && (
          <p className="font-label text-label-md text-on-surface-variant text-center py-gutter-lg">
            No fixes in this category.
          </p>
        )}
        {visibleFixes.map((fix) => {
          const held = fix.outcome === 'held';
          const isLiveCheckable = fix.incidentId === LIVE_CHECKABLE_INCIDENT_ID;
          return (
            <motion.div
              key={fix.incidentId}
              variants={{ hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } }}
              whileHover={{ y: -2 }}
              className="bg-surface-container border border-outline rounded-lg p-gutter-lg flex flex-col gap-gutter-md transition-colors duration-state-change ease-state-change hover:border-outline-variant"
            >
              <div className="flex flex-wrap items-start justify-between gap-gutter-sm">
                <div className="flex flex-col gap-0.5">
                  <span className="font-label text-label-md text-on-surface-variant">
                    {fix.incidentId} · {fix.node}
                  </span>
                  <h2 className="font-title text-title-md text-on-surface">{fix.title}</h2>
                </div>
                <div className="flex items-center gap-gutter-sm">
                  <motion.span
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border font-label text-label-md ${
                      held ? 'border-success text-success bg-success-container/30' : 'border-warning text-warning bg-warning-container/30'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[14px]">{held ? 'trending_up' : 'warning'}</span>
                    {held ? `${fix.recurrences} recurrences in ${fix.daysTracked} days` : `Recurred once, ${fix.daysToRecurrence} days later`}
                  </motion.span>
                  {!held && (
                    <Link
                      to="/incidents"
                      className="inline-flex items-center gap-1 font-label text-label-md text-primary hover:underline"
                    >
                      View new incident
                      <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                    </Link>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-gutter-sm px-gutter-md py-gutter-sm rounded-lg bg-surface-container-low border border-outline-variant">
                <span className="font-body text-body-sm text-on-surface-variant">
                  Remediation: <strong className="text-on-surface font-label">{fix.remediation}</strong>
                </span>
                <span className="px-2 py-0.5 rounded-lg bg-primary/10 text-primary font-label text-label-md shrink-0">
                  Marked applied on {fix.appliedOn}
                </span>
              </div>

              {isLiveCheckable && (
                <div className="flex flex-wrap items-center gap-gutter-sm pt-gutter-xs border-t border-dashed border-outline-variant">
                  <button
                    type="button"
                    onClick={runLiveCheck}
                    disabled={liveCheck === 'running'}
                    className="inline-flex items-center gap-1.5 px-gutter-sm py-1.5 rounded-lg border border-primary text-primary font-label text-label-md hover:bg-primary/10 transition-colors duration-state-change ease-state-change disabled:opacity-60"
                  >
                    <motion.span
                      className="material-symbols-outlined text-[16px]"
                      animate={liveCheck === 'running' ? { rotate: 360 } : { rotate: 0 }}
                      transition={liveCheck === 'running' ? { duration: 0.7, repeat: Infinity, ease: 'linear' } : {}}
                    >
                      sync
                    </motion.span>
                    {liveCheck === 'running' ? 'Re-running root-cause engine…' : 'Re-run root-cause engine now'}
                  </button>
                  <span className="font-label text-label-md text-on-surface-variant">
                    Runs the real engine live, in your browser, against this incident's data — not a cached result.
                  </span>

                  <AnimatePresence>
                    {liveCheck && liveCheck !== 'running' && (
                      <motion.span
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border font-label text-label-md ${
                          liveCheck.matches
                            ? 'border-success text-success bg-success-container/30'
                            : 'border-error text-error bg-error-container/30'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[14px]">
                          {liveCheck.matches ? 'check_circle' : 'error'}
                        </span>
                        {liveCheck.matches
                          ? `Confirmed — root cause is still "${liveCheck.root}" (checked ${liveCheck.at})`
                          : `Root cause now computes as "${liveCheck.root}", not "${LIVE_CHECKABLE_ROOT}" — investigate (checked ${liveCheck.at})`}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>
              )}
            </motion.div>
          );
        })}
      </motion.div>

      <p className="font-label text-label-md text-on-surface-variant text-center border-t border-dashed border-outline pt-gutter-md">
        Simulated: remediation outcomes shown here are sample data, not a live recurrence detector — a real
        version would re-run the root-cause engine on every new incident and match it against this history by
        root node + propagation signature.
      </p>
    </div>
  );
}
