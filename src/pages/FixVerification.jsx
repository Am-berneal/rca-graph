import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { fixes, fixSummary } from '../data/fixVerification';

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

export default function FixVerification() {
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

      <motion.div
        initial="hidden"
        animate="show"
        variants={{ show: { transition: { staggerChildren: 0.08, delayChildren: 0.1 } } }}
        className="flex flex-col gap-gutter-md"
      >
        {fixes.map((fix) => {
          const held = fix.outcome === 'held';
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
