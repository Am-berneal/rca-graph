import { motion } from 'framer-motion';

/**
 * SystemStatusCard — a small, reusable status card.
 *
 * Props:
 *   label    (string, required)  what this card is reporting on, e.g. "Host OS".
 *   status   ('ok' | 'warning' | 'critical' | 'unknown', required)
 *            drives the pill color. 'unknown' means the backend couldn't
 *            find/confirm what it was looking for (see `found`).
 *   found    (boolean, optional) only meaningful for process-based checks
 *            (app server / web server): false means no matching process was
 *            running when the backend last checked. Omit for host-level
 *            checks, which are always "found" by definition.
 *   metrics  (array of { label: string, value: string }, optional)
 *            the actual numbers to show — this component renders whatever
 *            it's given and invents nothing itself.
 *
 * This card is a pure display component: it has no idea whether its data
 * is real or simulated, and no polling logic of its own. The real-vs-
 * simulated distinction and the polling both live in the page that uses it
 * (see Settings.jsx's "System Health" tab), consistent with the rest of
 * this app's practice of being explicit about what's live and what's not
 * at the call site, not buried inside a shared component.
 */
const STATUS_STYLES = {
  ok: {
    pill: 'bg-success-container border-success text-on-success-container',
    dot: 'bg-success',
    text: 'OK',
  },
  warning: {
    pill: 'bg-warning-container border-warning text-on-warning-container',
    dot: 'bg-warning',
    text: 'Warning',
  },
  critical: {
    pill: 'bg-error-container border-error text-on-error-container',
    dot: 'bg-error',
    text: 'Critical',
  },
  unknown: {
    pill: 'bg-surface-container-high border-outline text-on-surface-variant',
    dot: 'bg-on-surface-variant',
    text: 'Not found',
  },
};

export default function SystemStatusCard({ label, status = 'unknown', found, metrics = [] }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.unknown;

  return (
    <motion.div
      layout
      className="bg-surface-container border border-outline rounded-lg p-gutter-lg flex flex-col gap-gutter-md"
    >
      <div className="flex items-start justify-between gap-gutter-sm">
        <h3 className="font-title text-title-sm text-on-surface">{label}</h3>
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border font-label text-label-md shrink-0 ${style.pill}`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
          {style.text}
        </span>
      </div>

      {found === false ? (
        <p className="font-body text-body-sm text-on-surface-variant">
          No matching process was running on this host when last checked.
        </p>
      ) : metrics.length > 0 ? (
        <dl className="grid grid-cols-2 gap-x-gutter-md gap-y-gutter-xs">
          {metrics.map((m) => (
            <div key={m.label} className="flex flex-col gap-0.5">
              <dt className="font-label text-label-md text-on-surface-variant uppercase tracking-wider">
                {m.label}
              </dt>
              <dd className="font-body text-body-md text-on-surface">{m.value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="font-body text-body-sm text-on-surface-variant">No metrics reported.</p>
      )}
    </motion.div>
  );
}
