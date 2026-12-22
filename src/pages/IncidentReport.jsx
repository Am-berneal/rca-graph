import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { incidentDetail } from '../data/mockIncidents';

export default function IncidentReport() {
  const data = incidentDetail;
  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState(false);

  function copyLink() {
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function exportPdf() {
    setExporting(true);
    setTimeout(() => {
      setExporting(false);
      window.print();
    }, 500);
  }

  return (
    <div className="flex flex-col bg-surface">
      <header className="no-print w-full border-b border-outline-variant bg-surface">
        <div className="max-w-5xl mx-auto px-page-margin h-14 flex items-center justify-between gap-gutter-md">
          <Link
            to={`/incidents/${data.id}`}
            className="inline-flex items-center gap-gutter-sm text-on-surface-variant hover:text-on-surface transition-all duration-state-change ease-state-change"
          >
            <span className="material-symbols-outlined text-[18px]">arrow_back</span>
            <span className="font-body text-body-sm">Back to Incident Detail</span>
          </Link>
          <div className="flex items-center gap-gutter-sm">
            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={copyLink}
              className="inline-flex items-center justify-center gap-gutter-xs px-3.5 py-1.5 rounded-lg bg-surface-container text-on-surface border border-outline font-body text-label-lg hover:bg-surface-container-high hover:-translate-y-0.5 hover:border-primary/60 transition-all duration-state-change ease-state-change cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">link</span>
              {copied ? 'Link copied' : 'Copy link'}
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={exportPdf}
              className="inline-flex items-center justify-center gap-gutter-xs px-3.5 py-1.5 rounded-lg bg-gradient-to-br from-primary to-secondary text-white shadow-md shadow-secondary/20 font-body text-label-lg hover:opacity-90 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/25 active:translate-y-0 transition-all duration-state-change ease-state-change cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">picture_as_pdf</span>
              {exporting ? 'Preparing…' : 'Export as PDF'}
            </motion.button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full py-gutter-xl px-page-margin">
        <motion.article
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.2, 0, 0, 1] }}
          className="max-w-3xl mx-auto bg-surface-container border border-outline rounded-md p-gutter-xl flex flex-col gap-gutter-xl"
        >
          <header className="border-b border-outline-variant pb-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <span className="font-label text-label-md text-on-surface-variant tabular-nums">{data.id}</span>
                <span className="text-outline">·</span>
                <time className="font-label text-label-md text-on-surface-variant tabular-nums">November 27, 2026 · 14:02 UTC</time>
              </div>
              <span className="inline-flex items-center gap-gutter-xs px-2.5 py-0.5 rounded-full bg-error-container border border-error text-on-error-container font-label text-label-md">
                Critical
              </span>
            </div>
            <h1 className="font-headline text-headline-lg text-on-surface text-balance">
              Incident Report: DB Connection Pool Exhaustion
            </h1>
          </header>

          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.10, ease: [0.2, 0, 0, 1] }}
            className="flex flex-col gap-gutter-sm"
          >
            <h2 className="font-title text-title-md text-primary">Summary</h2>
            <p className="font-body text-body-md text-on-surface leading-relaxed text-pretty">
              At 14:02 UTC during peak Black Friday checkout traffic, Primary DB exhausted all 100 available
              connections, stalling downstream queries across the order-processing path. Within 15 seconds, blocked
              worker threads caused cascading 504 and 502 errors across App Server, Web Server, Firewall, and CDN.
              Deterministic dependency-graph traversal isolated Primary DB as the single upstream root cause, and
              pool capacity was restored within 4 minutes and 20 seconds.
            </p>
          </motion.section>

          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.18, ease: [0.2, 0, 0, 1] }}
            className="flex flex-col gap-gutter-sm"
          >
            <h2 className="font-title text-title-md text-primary">Timeline</h2>
            <ol className="flex flex-col gap-gutter-sm border-l border-outline pl-gutter-md">
              {data.chain.map((n) => (
                <li key={n.node} className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-gutter-md">
                  <span className={`shrink-0 font-label text-label-md tabular-nums w-20 ${n.role === 'ROOT CAUSE' ? 'text-error' : 'text-on-surface-variant'}`}>
                    {n.t}
                  </span>
                  <span className="font-body text-body-md text-on-surface">
                    <strong className="font-label text-on-surface">{n.node}</strong> — {n.metric}
                  </span>
                </li>
              ))}
              <li className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-gutter-md">
                <span className="shrink-0 font-label text-label-md text-success tabular-nums w-20">t+4m 20s</span>
                <span className="font-body text-body-md text-on-surface">
                  <strong className="font-label text-on-surface">Resolution</strong> — Idle read connections recycled and pool limit raised; error rates returned to baseline.
                </span>
              </li>
            </ol>
          </motion.section>

          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.26, ease: [0.2, 0, 0, 1] }}
            className="flex flex-col gap-gutter-sm"
          >
            <h2 className="font-title text-title-md text-primary">Root Cause</h2>
            <div className="bg-error-container border border-error rounded-lg p-gutter-md flex items-start gap-gutter-sm">
              <span className="material-symbols-outlined text-error text-[20px] mt-0.5 shrink-0">error</span>
              <div className="flex flex-col gap-gutter-xs">
                <p className="font-title text-title-md text-on-error-container">
                  Confirmed: Primary DB (db) connection pool exhaustion
                </p>
                <p className="font-body text-body-md text-on-error-container leading-relaxed text-pretty">
                  Primary DB is the terminal leaf node of the affected dependency chain and fired the earliest
                  critical alert (t+0s). Exhaustion of all 100 pooled connections directly blocked App Server workers
                  and propagated upstream through Web Server, Firewall, and CDN.
                </p>
              </div>
            </div>
          </motion.section>

          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.34, ease: [0.2, 0, 0, 1] }}
            className="flex flex-col gap-gutter-sm"
          >
            <h2 className="font-title text-title-md text-primary">Ruled Out</h2>
            <ul className="flex flex-col gap-gutter-xs">
              {data.ruledOut.map((item) => (
                <li key={item.node} className="font-body text-body-sm text-on-surface-variant leading-relaxed">
                  <strong className="text-on-surface font-medium">{item.node}</strong> — {item.reason}
                </li>
              ))}
            </ul>
          </motion.section>

          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.42, ease: [0.2, 0, 0, 1] }}
            className="flex flex-col gap-gutter-sm"
          >
            <h2 className="font-title text-title-md text-primary">Confidence &amp; Methodology</h2>
            <div className="bg-surface-container-low border border-outline-variant rounded-lg p-gutter-md flex flex-col gap-gutter-xs">
              <p className="font-body text-body-sm text-on-surface-variant leading-relaxed text-pretty">
                Confidence score (<span className="font-label text-on-surface tabular-nums">{data.confidence} · High</span>) is
                a heuristic derived from topological ancestor uniqueness, monotonic timestamp ordering from leaf to
                edge, and alert coverage across the dependency subgraph. The AI narrator receives only the
                pre-computed root cause and verified evidence chain — never raw logs.
              </p>
            </div>
          </motion.section>

          <footer className="border-t border-outline-variant pt-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="inline-flex items-center gap-gutter-sm">
              <span className="w-2 h-2 rounded-full bg-success shrink-0" />
              <span className="font-label text-label-md text-on-surface-variant">
                Narration source: Live LLM call (constrained to pre-computed root cause &amp; evidence chain)
              </span>
            </div>
            <span className="font-label text-label-md text-on-surface-variant">Generated by RCA Graph</span>
          </footer>
        </motion.article>
      </main>
    </div>
  );
}
