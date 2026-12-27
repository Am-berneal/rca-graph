import { Fragment, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import SourceTag from '../components/SourceTag';
import { incidentDetail } from '../data/mockIncidents';

export default function IncidentDetail() {
  const { id } = useParams();
  const [resolved, setResolved] = useState(incidentDetail.status === 'Resolved');
  const [copied, setCopied] = useState(false);
  const data = incidentDetail;

  function copySummary() {
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="max-w-7xl mx-auto px-page-margin py-gutter-xl flex flex-col gap-gutter-xl">
      <section className="flex flex-col gap-gutter-sm border-b border-outline-variant pb-gutter-lg">
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <p className="font-label text-label-md text-on-surface-variant tabular-nums">Incidents / {id || data.id}</p>
          <motion.span
            layout
            className={`inline-flex items-center gap-gutter-xs px-2.5 py-0.5 rounded-full border font-label text-label-md ${
              resolved ? 'bg-success-container border-success text-on-success-container' : 'bg-warning-container border-warning text-on-warning-container'
            }`}
          >
            <span className="material-symbols-outlined text-[14px]">{resolved ? 'check_circle' : 'bolt'}</span>
            {resolved ? 'Resolved' : 'Investigating'}
          </motion.span>
        </div>
        <h1 className="font-headline text-headline-lg text-on-surface text-balance">{data.title}</h1>
      </section>

      <section className="flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between gap-gutter-md">
          <h2 className="font-label text-label-md text-on-surface-variant uppercase tracking-wider">Propagation Chain</h2>
          <span className="font-label text-label-md text-primary tabular-nums">
            Total cascade: {data.chain[data.chain.length - 1].t} across {data.chain.length} services
          </span>
        </div>
        <div className="w-full overflow-x-auto pb-2">
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-gutter-sm min-w-0 lg:min-w-[960px]">
            {data.chain.map((node, i) => (
              <Fragment key={node.node}>
                <motion.article
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.08, duration: 0.3 }}
                  className={`flex-1 border rounded-lg p-gutter-md flex flex-col gap-gutter-sm ${
                    i === 0 ? 'bg-error-container border-error' : 'bg-surface-container border-primary'
                  }`}
                >
                  <div className="flex items-center justify-between gap-gutter-xs">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-lg font-label text-label-md border ${
                        i === 0 ? 'bg-surface border-error text-on-error-container' : 'text-primary border-transparent'
                      }`}
                    >
                      {node.role}
                    </span>
                    <span className={`font-label text-label-md tabular-nums ${i === 0 ? 'text-on-error-container' : 'text-on-surface-variant'}`}>
                      {node.t}
                    </span>
                  </div>
                  <div className="flex flex-col gap-gutter-xs">
                    <h3 className="font-title text-title-md text-on-surface">{node.node}</h3>
                    <p className={`font-label text-label-md tabular-nums ${i === 0 ? 'text-on-error-container' : 'text-on-surface-variant'}`}>
                      {node.metric}
                    </p>
                  </div>
                </motion.article>
                {i < data.chain.length - 1 && (
                  <div className="flex lg:flex-col items-center justify-center gap-gutter-xs shrink-0 px-1 text-primary">
                    <span className="font-label text-label-md text-primary tabular-nums">{data.chain[i + 1].delta}</span>
                    <span className="material-symbols-outlined text-[20px] rotate-90 lg:rotate-0">arrow_forward</span>
                  </div>
                )}
              </Fragment>
            ))}
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <motion.article
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.2, 0, 0, 1] }}
          className="lg:col-span-7 bg-surface-container border border-outline rounded-lg p-gutter-lg flex flex-col gap-gutter-md"
        >
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-outline-variant pb-gutter-sm">
            <h2 className="font-title text-title-md text-on-surface">AI Narrative</h2>
            <SourceTag source="llm" />
          </div>
          <div className="flex flex-col gap-gutter-md max-w-prose">
            {data.narrative.map((p, i) => (
              <p key={i} className={`font-body text-body-md text-pretty ${i === 0 ? 'text-on-surface' : 'text-on-surface-variant'}`}>
                {p}
              </p>
            ))}
          </div>
        </motion.article>

        <motion.article
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1, ease: [0.2, 0, 0, 1] }}
          className="lg:col-span-5 bg-surface-container border border-outline rounded-lg p-gutter-lg flex flex-col gap-gutter-md"
        >
          <div className="border-b border-outline-variant pb-gutter-sm">
            <h2 className="font-title text-title-md text-on-surface">Evidence &amp; Confidence</h2>
          </div>
          <div className="bg-surface-container-low border border-outline-variant rounded-lg p-gutter-md flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-primary uppercase tracking-wider">
              Confidence: {data.confidence} (High)
            </span>
            <p className="font-body text-body-sm text-on-surface text-pretty">{data.confidenceNote}</p>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <h3 className="font-label text-label-md text-on-surface-variant uppercase tracking-wider">Tie-break analysis</h3>
            <p className="font-body text-body-sm text-on-surface-variant text-pretty">{data.tieBreak}</p>
          </div>
          <details open className="border-t border-outline-variant pt-gutter-sm group">
            <summary className="flex items-center justify-between gap-gutter-sm cursor-pointer list-none font-label text-label-md text-on-surface-variant hover:text-on-surface">
              <span>Ruled out as noise ({data.ruledOut.length})</span>
              <span className="material-symbols-outlined text-[18px] transition-transform duration-state-change group-open:rotate-180">
                expand_more
              </span>
            </summary>
            <ul className="mt-gutter-sm flex flex-col gap-gutter-sm">
              {data.ruledOut.map((item) => (
                <li key={item.node} className="flex flex-col gap-gutter-xs">
                  <span className="font-body text-body-sm text-on-surface-variant line-through">
                    {item.node} — {item.metric}
                  </span>
                  <span className="font-label text-label-md text-on-surface-variant">Graph reason: {item.reason}</span>
                </li>
              ))}
            </ul>
          </details>
        </motion.article>
      </section>

      {data.remediation?.length > 0 && (
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.18, ease: [0.2, 0, 0, 1] }}
          className="bg-surface-container border border-outline rounded-lg p-gutter-lg flex flex-col gap-gutter-md"
        >
          <div className="flex items-center gap-gutter-sm border-b border-outline-variant pb-gutter-sm">
            <span className="material-symbols-outlined text-success text-[18px]">build_circle</span>
            <h2 className="font-title text-title-md text-on-surface">Suggested next steps</h2>
            <span className="font-label text-label-md text-on-surface-variant ml-auto">Rule-based, not AI-guessed</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            {data.remediation.map((step, i) => (
              <motion.div
                key={step.title}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.22 + i * 0.08 }}
                whileHover={{ y: -3 }}
                className="flex flex-col gap-gutter-sm rounded-lg border border-outline bg-surface-container-low p-gutter-md hover:border-primary/60 transition-all duration-state-change ease-state-change"
              >
                <div className="flex items-center gap-gutter-sm">
                  <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-success-container border border-success text-success shrink-0">
                    <span className="material-symbols-outlined text-[16px]">{step.icon}</span>
                  </span>
                  <h3 className="font-title text-title-md text-on-surface">{step.title}</h3>
                </div>
                <p className="font-body text-body-sm text-on-surface-variant text-pretty">{step.body}</p>
              </motion.div>
            ))}
          </div>
        </motion.section>
      )}

      <section className="border-t border-outline-variant pt-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex flex-wrap items-center gap-gutter-md">
          <Link
            to={`/incidents/${id || data.id}/report`}
            className="inline-flex items-center justify-center gap-gutter-sm px-5 py-2.5 rounded-lg bg-surface-container text-on-surface border border-outline font-body text-label-lg hover:bg-surface-container-high hover:-translate-y-0.5 hover:border-primary/60 transition-all duration-state-change ease-state-change"
          >
            <span className="material-symbols-outlined text-[18px]">description</span>
            Export report
          </Link>
          <button
            onClick={copySummary}
            className="inline-flex items-center justify-center gap-gutter-sm px-5 py-2.5 rounded-lg bg-surface-container text-on-surface border border-outline font-body text-label-lg hover:bg-surface-container-high hover:-translate-y-0.5 hover:border-primary/60 transition-all duration-state-change ease-state-change cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">content_copy</span>
            {copied ? 'Copied summary' : 'Copy summary'}
          </button>
        </div>
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={() => setResolved(true)}
          className="inline-flex items-center justify-center gap-gutter-sm px-5 py-2.5 rounded-lg bg-gradient-to-br from-primary to-secondary text-white shadow-md shadow-secondary/20 font-body text-label-lg hover:opacity-90 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/25 active:translate-y-0 transition-all duration-state-change ease-state-change cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px]">task_alt</span>
          {resolved ? 'Marked as resolved' : 'Mark as resolved'}
        </motion.button>
      </section>
    </div>
  );
}
