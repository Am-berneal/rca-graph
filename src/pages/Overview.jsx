import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  show: (i = 0) => ({ opacity: 1, y: 0, transition: { duration: 0.45, delay: i * 0.08, ease: [0.2, 0, 0, 1] } }),
};

const STEPS = [
  { icon: 'notifications_active', title: 'Alerts fire', body: 'Monitoring systems emit alerts across every layer of the stack as a failure cascades.', accent: 'primary' },
  { icon: 'account_tree', title: 'Graph finds the ancestor', body: 'Deterministic traversal of the dependency graph isolates the single upstream root cause.', accent: 'secondary' },
  { icon: 'description', title: 'AI narrates it', body: 'A constrained LLM — or a template fallback — turns the computed result into plain English.', accent: 'primary' },
];

export default function Overview() {
  return (
    <div className="relative max-w-7xl mx-auto px-page-margin py-section flex flex-col gap-section overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/3 top-0 -translate-x-1/2 -translate-y-1/3 w-[520px] h-[520px] rounded-full bg-primary/15 blur-[110px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-1/3 top-10 translate-x-1/2 -translate-y-1/4 w-[480px] h-[480px] rounded-full bg-secondary/15 blur-[110px]"
      />
      <section className="relative flex flex-col items-center text-center gap-gutter-lg max-w-3xl mx-auto">
        <motion.img
          src="/logo-full.png"
          alt="RCA Graph"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.2, 0, 0, 1] }}
          className="h-10 md:h-12 w-auto"
        />
        <motion.h1
          custom={1}
          initial="hidden"
          animate="show"
          variants={fadeUp}
          className="font-display text-display-lg-mobile md:text-display-lg text-on-surface text-balance"
        >
          The AI doesn't guess the root cause.
          <br />
          <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
            It explains the one the graph already found.
          </span>
        </motion.h1>
        <motion.p
          custom={2}
          initial="hidden"
          animate="show"
          variants={fadeUp}
          className="font-body text-body-lg text-on-surface-variant max-w-2xl"
        >
          RCA Graph separates the hard part — finding the root cause — from the easy part — explaining it. A
          deterministic graph algorithm does the former; the LLM only ever narrates a result it cannot override.
        </motion.p>
        <motion.div custom={3} initial="hidden" animate="show" variants={fadeUp} className="flex flex-wrap items-center justify-center gap-gutter-md">
          <Link
            to="/dashboard"
            className="inline-flex items-center justify-center gap-gutter-sm px-5 py-2.5 rounded-lg bg-gradient-to-br from-primary to-secondary text-white shadow-md shadow-secondary/20 font-body text-label-lg hover:opacity-90 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/25 active:translate-y-0 transition-all duration-state-change ease-state-change"
          >
            View Live Dashboard
          </Link>
          <a
            href="#how-it-works"
            className="inline-flex items-center justify-center gap-gutter-sm px-5 py-2.5 rounded-lg bg-surface-container text-on-surface border border-outline font-body text-label-lg hover:bg-surface-container-high hover:-translate-y-0.5 hover:border-primary/60 transition-all duration-state-change ease-state-change"
          >
            How it works
          </a>
        </motion.div>
      </section>

      <section id="how-it-works" className="flex flex-col gap-gutter-xl">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
          {STEPS.map((step, i) => (
            <motion.div
              key={step.title}
              custom={i}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, margin: '-80px' }}
              variants={fadeUp}
              whileHover={{ y: -4, borderColor: '#58A6FF' }}
              className="flex flex-col gap-gutter-sm bg-surface-container border border-outline rounded-lg p-gutter-lg transition-shadow duration-200 hover:shadow-lg hover:shadow-primary/10"
            >
              <span
                className={`inline-flex items-center justify-center w-10 h-10 rounded-lg border border-outline ${
                  step.accent === 'secondary'
                    ? 'icon-glow-secondary bg-secondary-container text-secondary'
                    : 'icon-glow-primary bg-primary-container text-primary'
                }`}
              >
                <span className="material-symbols-outlined text-[20px]">{step.icon}</span>
              </span>
              <h3 className="font-title text-title-md text-on-surface">{step.title}</h3>
              <p className="font-body text-body-sm text-on-surface-variant">{step.body}</p>
            </motion.div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
          <motion.div
            initial={{ opacity: 0, x: -16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4 }}
            className="bg-error-container border border-error rounded-lg p-gutter-lg flex flex-col gap-gutter-sm"
          >
            <span className="inline-flex items-center gap-gutter-xs font-label text-label-md text-on-error-container">
              <span className="material-symbols-outlined text-[16px]">warning</span>
              Typical AI tools
            </span>
            <p className="font-body text-body-md text-on-error-container">
              Freeform LLM reasoning over logs — fluent, confident, and occasionally hallucinating a root cause that
              doesn't exist.
            </p>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, x: 16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4 }}
            className="bg-primary-container border border-primary rounded-lg p-gutter-lg flex flex-col gap-gutter-sm"
          >
            <span className="inline-flex items-center gap-gutter-xs font-label text-label-md text-on-primary-container">
              <span className="material-symbols-outlined text-[16px]">check_circle</span>
              RCA Graph
            </span>
            <p className="font-body text-body-md text-on-primary-container">
              A deterministic graph algorithm finds the root cause. The LLM only narrates that pre-computed result —
              it can't invent one.
            </p>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
