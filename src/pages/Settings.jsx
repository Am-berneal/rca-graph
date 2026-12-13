import { useState } from 'react';
import { motion } from 'framer-motion';

const NAV = [
  { id: 'general', icon: 'tune', label: 'General' },
  { id: 'ai-narration', icon: 'auto_awesome', label: 'AI Narration' },
  { id: 'integrations', icon: 'extension', label: 'Integrations' },
  { id: 'notifications', icon: 'notifications', label: 'Notifications' },
  { id: 'api-keys', icon: 'key', label: 'API Keys' },
];

export default function Settings() {
  const [apiKey, setApiKey] = useState('sk-rca-live-8892a1f4c90b7e3d4f9a');
  const [reveal, setReveal] = useState(false);
  const [testLabel, setTestLabel] = useState('Test connection');
  const [sourceTagOn, setSourceTagOn] = useState(true);

  const connected = apiKey.trim().length > 0;

  function testConnection() {
    setTestLabel(connected ? 'Verified' : 'No key set');
    setTimeout(() => setTestLabel('Test connection'), 1600);
  }

  return (
    <div className="max-w-6xl mx-auto px-page-margin py-gutter-xl flex flex-col gap-gutter-lg">
      <header className="border-b border-outline-variant pb-gutter-md flex flex-col gap-gutter-xs">
        <h1 className="font-headline text-headline-lg text-on-surface">Settings</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Configure narration providers, incident integrations, and workspace API access.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        <nav className="lg:col-span-3 bg-surface-container border border-outline rounded-lg p-gutter-sm flex flex-col gap-1">
          {NAV.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className={`px-3 py-2 rounded-lg flex items-center gap-gutter-sm font-body text-body-sm transition-all duration-state-change ease-state-change ${
                item.id === 'ai-narration'
                  ? 'bg-primary-container border border-primary text-on-surface font-medium'
                  : 'text-on-surface-variant hover:bg-surface-container-high hover:-translate-y-0.5 hover:border-primary/60 hover:text-on-surface'
              }`}
            >
              <span className={`material-symbols-outlined text-[18px] ${item.id === 'ai-narration' ? 'text-primary' : ''}`}>
                {item.icon}
              </span>
              {item.label}
            </a>
          ))}
        </nav>

        <div className="lg:col-span-9 flex flex-col gap-gutter-lg">
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.2, 0, 0, 1] }}
            className="bg-surface-container border border-outline rounded-lg p-gutter-lg flex flex-col gap-gutter-lg"
          >
            <div className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-outline-variant pb-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-title text-title-md text-on-surface">LLM Provider</h2>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Connect a model key for plain-English incident summaries, or fall back to deterministic templates.
                </p>
              </div>
              <motion.div
                layout
                className={`inline-flex items-center gap-gutter-sm px-3 py-1 rounded-full border ${
                  connected ? 'bg-success-container border-success' : 'bg-warning-container border-warning'
                }`}
              >
                <span className={`w-2 h-2 rounded-full shrink-0 ${connected ? 'bg-success' : 'bg-warning'}`} />
                <span className={`font-label text-label-md ${connected ? 'text-on-success-container' : 'text-on-warning-container'}`}>
                  {connected ? 'Connected — live narration active' : 'Not configured — using template fallback'}
                </span>
              </motion.div>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              <label className="font-label text-label-md text-on-surface-variant uppercase tracking-wider">Provider API Key</label>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-gutter-sm">
                <div className="relative flex-1">
                  <input
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    type={reveal ? 'text' : 'password'}
                    placeholder="Enter provider API key..."
                    className="w-full pl-3 pr-10 py-2 rounded-lg bg-surface-container-low border border-outline text-on-surface placeholder:text-on-surface-variant font-label text-body-sm transition-colors duration-state-change ease-state-change focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                  <button
                    onClick={() => setReveal((v) => !v)}
                    aria-label={reveal ? 'Hide API key' : 'Reveal API key'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface cursor-pointer inline-flex items-center"
                  >
                    <span className="material-symbols-outlined text-[18px]">{reveal ? 'visibility_off' : 'visibility'}</span>
                  </button>
                </div>
                <button
                  onClick={testConnection}
                  className="shrink-0 inline-flex items-center justify-center gap-gutter-sm px-4 py-2 rounded-lg bg-surface-container-high text-on-surface border border-outline font-body text-label-lg hover:border-primary transition-all duration-state-change ease-state-change cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">cable</span>
                  {testLabel}
                </button>
              </div>
            </div>

            <div className="border-t border-outline-variant pt-gutter-md flex items-start justify-between gap-gutter-lg">
              <div className="flex flex-col gap-gutter-xs max-w-prose">
                <span className="font-body text-body-md text-on-surface font-medium">Always show source tag on narratives</span>
                <p className="font-body text-body-sm text-on-surface-variant text-pretty">
                  Displays whether each explanation was generated by a Live LLM call or the deterministic Template
                  fallback so on-call responders always know the provenance of the text.
                </p>
              </div>
              <button
                role="switch"
                aria-checked={sourceTagOn}
                onClick={() => setSourceTagOn((v) => !v)}
                className={`shrink-0 relative inline-flex h-6 w-11 items-center rounded-full transition-all duration-state-change ease-state-change cursor-pointer ${
                  sourceTagOn ? 'bg-primary' : 'bg-outline'
                }`}
              >
                <motion.span
                  layout
                  transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                  className={`inline-block h-4 w-4 rounded-full ${sourceTagOn ? 'bg-on-primary' : 'bg-on-surface'}`}
                  style={{ marginLeft: sourceTagOn ? '24px' : '4px' }}
                />
              </button>
            </div>
          </motion.section>

          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1, ease: [0.2, 0, 0, 1] }}
            className="bg-surface-container border border-outline rounded-lg p-gutter-lg flex flex-col gap-gutter-md"
          >
            <div className="flex items-center justify-between gap-gutter-md">
              <div className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-on-surface-variant text-[18px]">lock</span>
                <h2 className="font-title text-title-md text-on-surface">Narration constraints</h2>
              </div>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-surface-container-low border border-outline-variant font-label text-label-md text-on-surface-variant">
                Enforced · Read-only
              </span>
            </div>
            <div className="bg-surface-container-low border border-outline-variant rounded-lg p-gutter-md flex items-start gap-gutter-sm">
              <span className="material-symbols-outlined text-primary text-[18px] mt-0.5 shrink-0">verified_user</span>
              <p className="font-body text-body-md text-on-surface text-pretty">
                The AI only receives the pre-computed root cause and evidence chain — never raw logs or the full graph
              </p>
            </div>
          </motion.section>
        </div>
      </div>
    </div>
  );
}
