import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import SourceTag from '../components/SourceTag';
import { incidentDetail } from '../data/mockIncidents';

// Every clause below is a literal fragment of incidentDetail.narrative (the
// same object IncidentDetail.jsx and IncidentReport.jsx already render) --
// this page doesn't invent a new scenario, it zooms into the existing one
// and shows, clause by clause, which field of the real result backs it.
const CLAUSES = [
  {
    text: 'During the Black Friday checkout surge at 14:02 UTC, incoming write volume saturated the connection pool on Primary DB (100/100 active connections).',
    factId: 'FACT-01',
    fact: [
      ['node', `"${incidentDetail.chain[0].node}"`],
      ['role', `"${incidentDetail.chain[0].role}"`],
      ['timestamp', `"${incidentDetail.chain[0].t}"`],
      ['metric', `"${incidentDetail.chain[0].metric}"`],
    ],
  },
  {
    text: 'Because Primary DB sits at the terminal leaf of the order-processing dependency chain, blocked queries immediately stalled worker threads in App Server, triggering 504 gateway timeouts within 4 seconds.',
    factId: 'FACT-02',
    fact: [
      ['tie_break_note', `"${incidentDetail.tieBreak}"`],
      ['node', `"${incidentDetail.chain[1].node}"`],
      ['timestamp', `"${incidentDetail.chain[1].t}"`],
      ['metric', `"${incidentDetail.chain[1].metric}"`],
    ],
  },
  {
    text: 'Backpressure propagated upstream along the exact service topology: Web Server began returning 502 responses at t+9s, Firewall hit SYN queue saturation at t+12s,',
    factId: 'FACT-03',
    fact: [
      ['node', `"${incidentDetail.chain[2].node}"`],
      ['timestamp', `"${incidentDetail.chain[2].t}"`],
      ['metric', `"${incidentDetail.chain[2].metric}"`],
      ['node', `"${incidentDetail.chain[3].node}"`],
      ['timestamp', `"${incidentDetail.chain[3].t}"`],
      ['metric', `"${incidentDetail.chain[3].metric}"`],
    ],
  },
  {
    text: 'and CDN origin fetch latency breached 2,480ms at t+15s.',
    factId: 'FACT-04',
    fact: [
      ['node', `"${incidentDetail.chain[4].node}"`],
      ['timestamp', `"${incidentDetail.chain[4].t}"`],
      ['metric', `"${incidentDetail.chain[4].metric}"`],
    ],
  },
  {
    text: `${incidentDetail.ruledOut.map((r) => r.node).join(' and ')} were investigated and ruled out as unrelated.`,
    factId: 'FACT-05',
    fact: incidentDetail.ruledOut.flatMap((r) => [
      ['excluded_node', `"${r.node}"`],
      ['reason', `"${r.reason}"`],
    ]),
  },
];

export default function GroundedNarrative() {
  const [selected, setSelected] = useState(0);
  const active = CLAUSES[selected];

  return (
    <div className="max-w-7xl mx-auto px-page-margin py-gutter-lg flex flex-col gap-gutter-lg">
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="flex flex-col gap-gutter-xs border-b border-outline-variant pb-gutter-md"
      >
        <h1 className="font-headline text-headline-lg text-on-surface">Grounded Narrative</h1>
        <p className="font-label text-label-md text-on-surface-variant">
          Sentence-level trust highlighting maps every claim in the AI explanation directly to
          deterministic graph facts from <code>{incidentDetail.id}</code>.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.2, 0, 0, 1] }}
          className="lg:col-span-7 bg-surface-container border border-outline rounded-lg p-gutter-lg flex flex-col gap-gutter-md"
        >
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-outline-variant pb-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined text-primary text-[18px]">fact_check</span>
              <h2 className="font-title text-title-md text-on-surface">Root Cause Explanation</h2>
            </div>
            <SourceTag source="llm" />
          </div>

          <div className="flex items-center gap-gutter-sm">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg border border-primary bg-primary/10 text-primary font-label text-label-md">
              Verified claim
            </span>
            <span className="font-label text-label-md text-on-surface-variant">
              Every clause in this narrative traces to a real graph fact &mdash; this demo has no example of an unverified one.
            </span>
          </div>

          <p className="font-body text-body-md text-pretty leading-relaxed">
            {CLAUSES.map((clause, i) => (
              <motion.span
                key={clause.factId}
                onClick={() => setSelected(i)}
                whileHover={{ y: -1 }}
                className={`cursor-pointer rounded px-1 py-0.5 mr-1 inline border-l-2 transition-colors duration-state-change ease-state-change ${
                  selected === i
                    ? 'bg-primary/25 border-primary text-on-surface'
                    : 'bg-primary/10 border-primary/50 text-on-surface hover:bg-primary/20'
                }`}
              >
                {clause.text}
              </motion.span>
            ))}
          </p>

          <div className="flex items-center justify-between gap-gutter-sm px-gutter-md py-gutter-sm rounded-lg border border-success bg-success-container/20">
            <span className="inline-flex items-center gap-gutter-sm font-label text-label-md text-success">
              <span className="material-symbols-outlined text-[16px]">check_circle</span>
              {CLAUSES.length} of {CLAUSES.length} factual claims verified against graph data
            </span>
            <span className="font-label text-label-md text-success">100% grounded</span>
          </div>
        </motion.section>

        <motion.aside
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.08, ease: [0.2, 0, 0, 1] }}
          className="lg:col-span-5 bg-surface-container border border-outline rounded-lg p-gutter-lg flex flex-col gap-gutter-md"
        >
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-outline-variant pb-gutter-sm">
            <h2 className="font-title text-title-md text-on-surface">Graph Fact Trace</h2>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-primary bg-primary/10 text-primary font-label text-label-md">
              Verified claim
            </span>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={active.factId}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="flex flex-col gap-gutter-md"
            >
              <div className="bg-surface-container-low border border-outline-variant rounded-lg p-gutter-md flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface-variant uppercase tracking-wider">Selected clause</span>
                <p className="font-body text-body-sm text-on-surface italic">&ldquo;{active.text}&rdquo;</p>
              </div>

              <div className="bg-surface-container-low border border-outline-variant rounded-lg p-gutter-md flex flex-col gap-1.5">
                <span className="font-label text-label-md text-primary tracking-wider">
                  GRAPH FACT · <span className="text-secondary">{active.factId}</span>
                </span>
                <div className="font-mono text-body-sm text-on-surface-variant flex flex-col gap-0.5">
                  {active.fact.map(([k, v], i) => (
                    <span key={i}>
                      <span className="text-on-surface">{k}</span> = {v}
                    </span>
                  ))}
                </div>
              </div>

              <p className="font-label text-label-md text-on-surface-variant">
                Click any highlighted clause on the left to see the field it traces to.
              </p>
            </motion.div>
          </AnimatePresence>
        </motion.aside>
      </div>
    </div>
  );
}
