import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { incidents } from '../data/mockIncidents';

const STATS = [
  { label: 'Incidents this week', value: '14', note: '-3 vs last wk', noteClass: 'text-success' },
  { label: 'Avg. time to root cause', value: '18s', note: 'graph traversal', noteClass: 'text-primary' },
  { label: 'Most common root cause service', value: 'db', note: '43% of total', noteClass: 'text-on-surface-variant', labelStyle: true },
  { label: '% explained without human escalation', value: '86%', note: '12 of 14 runs', noteClass: 'text-on-surface-variant' },
];

// Weekly incident counts, most recent last -- shows the trend driving the
// "incidents are going down over time" story, not just a single snapshot.
const WEEKLY_TREND = [
  { label: 'W-5', count: 23 },
  { label: 'W-4', count: 21 },
  { label: 'W-3', count: 19 },
  { label: 'W-2', count: 17 },
  { label: 'W-1', count: 15 },
  { label: 'W0', count: 14 },
];

export default function IncidentHistory() {
  const [query, setQuery] = useState('');
  const [service, setService] = useState('all');
  const [severity, setSeverity] = useState('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return incidents.filter((inc) => {
      const matchesQ = !q || `${inc.id} ${inc.title} ${inc.service}`.toLowerCase().includes(q);
      const matchesSvc = service === 'all' || inc.service === service;
      const matchesSev = severity === 'all' || inc.severity === severity;
      return matchesQ && matchesSvc && matchesSev;
    });
  }, [query, service, severity]);

  return (
    <div className="max-w-7xl mx-auto px-page-margin py-gutter-xl flex flex-col gap-gutter-lg">
      <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg text-on-surface">Incident History</h1>
          <p className="font-label text-label-md text-on-surface-variant max-w-lg">
            Every incident the graph has resolved, searchable by title, service, or root cause — a record you
            can point to when someone asks "didn't this happen before?"
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <div className="relative flex-1 sm:flex-initial min-w-[240px]">
            <span className="material-symbols-outlined text-on-surface-variant text-[18px] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
              search
            </span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              type="search"
              placeholder="Search title, ID, or cause..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-surface-container border border-outline text-on-surface placeholder:text-on-surface-variant font-body text-body-sm transition-colors duration-state-change ease-state-change focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </div>
          <select
            value={service}
            onChange={(e) => setService(e.target.value)}
            className="pl-3 pr-8 py-2 rounded-lg bg-surface-container border border-outline text-on-surface font-body text-body-sm transition-colors duration-state-change ease-state-change focus:border-primary focus:ring-1 focus:ring-primary cursor-pointer"
          >
            <option value="all">Service: All</option>
            <option value="db">Service: db</option>
            <option value="app_server">Service: app_server</option>
            <option value="web_server">Service: web_server</option>
            <option value="firewall">Service: firewall</option>
            <option value="cdn">Service: cdn</option>
          </select>
          <select
            value={severity}
            onChange={(e) => setSeverity(e.target.value)}
            className="pl-3 pr-8 py-2 rounded-lg bg-surface-container border border-outline text-on-surface font-body text-body-sm transition-colors duration-state-change ease-state-change focus:border-primary focus:ring-1 focus:ring-primary cursor-pointer"
          >
            <option value="all">Severity: All</option>
            <option value="critical">Severity: Critical</option>
            <option value="warning">Severity: Warning</option>
          </select>
        </div>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch">
        {STATS.map((s, i) => (
          <motion.article
            key={s.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06, duration: 0.3 }}
            whileHover={{ y: -3 }}
            className="h-full bg-surface-container border border-outline rounded-lg p-gutter-md flex flex-col justify-between gap-gutter-xs transition-all duration-200 hover:border-primary/60 hover:shadow-lg hover:shadow-primary/10"
          >
            <span className="font-body text-body-sm text-on-surface-variant">{s.label}</span>
            <div className="flex items-baseline justify-between gap-gutter-sm">
              <span className={`${s.labelStyle ? 'font-label text-headline-md text-primary' : 'font-headline text-headline-lg text-on-surface'} tabular-nums`}>
                {s.value}
              </span>
              <span className={`font-label text-label-md tabular-nums ${s.noteClass}`}>{s.note}</span>
            </div>
          </motion.article>
        ))}
      </section>

      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.3 }}
        className="bg-surface-container border border-outline rounded-lg p-gutter-md flex flex-col sm:flex-row sm:items-center gap-gutter-md"
      >
        <div className="flex flex-col gap-gutter-xs shrink-0">
          <span className="font-label text-label-md text-on-surface-variant uppercase tracking-wider">Incident volume trend</span>
          <span className="inline-flex items-center gap-1 font-title text-title-md text-success">
            <span className="material-symbols-outlined text-[18px]">trending_down</span>
            -39% over 6 weeks
          </span>
        </div>
        <div className="flex-1 flex items-end gap-gutter-sm h-16 min-w-[240px]">
          {WEEKLY_TREND.map((w, i) => {
            const max = Math.max(...WEEKLY_TREND.map((x) => x.count));
            const isLast = i === WEEKLY_TREND.length - 1;
            return (
              <div key={w.label} className="flex-1 flex flex-col items-center gap-1">
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: `${(w.count / max) * 100}%` }}
                  transition={{ duration: 0.5, delay: 0.3 + i * 0.06, ease: [0.2, 0, 0, 1] }}
                  className={`w-full rounded-t-sm ${isLast ? 'bg-gradient-to-t from-primary to-secondary' : 'bg-outline'}`}
                  style={{ minHeight: 4 }}
                  title={`${w.label}: ${w.count} incidents`}
                />
                <span className="font-label text-label-md text-on-surface-variant">{w.label}</span>
              </div>
            );
          })}
        </div>
      </motion.section>

      <section className="bg-surface-container border border-outline rounded-lg overflow-hidden">
        <div className="px-gutter-md py-2.5 bg-surface-container-low border-b border-outline-variant flex items-center justify-between gap-gutter-md">
          <span className="font-label text-label-md text-on-surface-variant tabular-nums">
            Showing {filtered.length} {filtered.length === 1 ? 'incident' : 'incidents'}
          </span>
          <span className="font-label text-label-md text-on-surface-variant">Sorted by most recent</span>
        </div>

        <ul className="divide-y divide-outline-variant">
          <AnimatePresence initial={false}>
            {filtered.map((inc) => (
              <motion.li
                key={inc.id}
                layout
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className={`border-l-4 px-gutter-md py-3.5 hover:bg-surface-container-high hover:pl-[18px] transition-all duration-state-change ease-state-change flex flex-col md:flex-row md:items-center justify-between gap-gutter-md ${
                  inc.severity === 'critical' ? 'border-l-error' : 'border-l-warning'
                }`}
              >
                <div className="flex flex-col gap-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-gutter-sm">
                    <span
                      className={`inline-flex items-center gap-gutter-xs px-2 py-0.5 rounded-full border font-label text-label-md ${
                        inc.status === 'Resolved'
                          ? 'bg-success-container border-success text-on-success-container'
                          : 'bg-warning-container border-warning text-on-warning-container'
                      }`}
                    >
                      {inc.status}
                    </span>
                    <Link
                      to={inc.detail ? '/incidents/INC-2026-1142' : `/incidents/${inc.id}`}
                      className="font-title text-title-md text-on-surface hover:text-primary transition-all duration-state-change ease-state-change"
                    >
                      {inc.title}
                    </Link>
                    <span className="font-label text-label-md text-on-surface-variant tabular-nums">{inc.id}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-gutter-sm">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-surface-container-low border border-outline-variant font-label text-label-md text-on-surface-variant tabular-nums">
                      TTD: {inc.ttd}
                    </span>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-surface-container-low border border-outline-variant font-label text-label-md text-on-surface-variant tabular-nums">
                      TTR: {inc.ttr}
                    </span>
                    <span className="font-label text-label-md text-on-surface-variant">{inc.when}</span>
                  </div>
                </div>
                <div className="flex items-center shrink-0">
                  <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-primary-container border border-primary text-on-primary-container font-label text-label-md">
                    Root cause: {inc.service}
                  </span>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>

        {filtered.length === 0 && (
          <div className="px-gutter-lg py-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-on-surface-variant text-[28px]">filter_list_off</span>
            <p className="font-body text-body-md text-on-surface-variant">No incidents match the current filters.</p>
          </div>
        )}
      </section>
    </div>
  );
}
