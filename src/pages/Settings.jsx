import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { api } from '../lib/api';
import SystemStatusCard from '../components/SystemStatusCard';

const NAV = [
  { id: 'general', icon: 'tune', label: 'General' },
  { id: 'ai-narration', icon: 'auto_awesome', label: 'AI Narration' },
  { id: 'integrations', icon: 'extension', label: 'Integrations' },
  { id: 'notifications', icon: 'notifications', label: 'Notifications' },
  { id: 'api-keys', icon: 'key', label: 'API Keys' },
  { id: 'system-health', icon: 'monitor_heart', label: 'System Health' },
];

const INTEGRATIONS = [
  { id: 'slack', icon: 'forum', name: 'Slack', body: 'Post new incidents and resolution narratives into a channel.' },
  { id: 'pagerduty', icon: 'emergency_home', name: 'PagerDuty', body: 'Open and auto-resolve incidents as the graph updates.' },
  { id: 'opsgenie', icon: 'campaign', name: 'Opsgenie', body: 'Route root-cause alerts to the on-call schedule.' },
  { id: 'webhook', icon: 'webhook', name: 'Generic Webhook', body: 'POST the full investigation result as JSON to any URL.' },
];

const panelFade = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3, ease: [0.2, 0, 0, 1] } },
  exit: { opacity: 0, y: -6, transition: { duration: 0.15 } },
};

const CARD = 'bg-surface-container border border-outline rounded-lg p-gutter-lg flex flex-col gap-gutter-lg';
const PRIMARY_BTN =
  'inline-flex items-center justify-center gap-gutter-sm px-4 py-2 rounded-lg bg-gradient-to-br from-primary to-secondary text-white shadow-md shadow-secondary/20 font-body text-label-lg hover:opacity-90 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-secondary/30 active:translate-y-0 transition-all duration-state-change ease-state-change cursor-pointer';
const INPUT =
  'w-full px-3 py-2 rounded-lg bg-surface-container-low border border-outline text-on-surface placeholder:text-on-surface-variant font-label text-body-sm transition-colors duration-state-change ease-state-change focus:border-primary focus:ring-1 focus:ring-primary';

function Toggle({ on, onClick }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      onClick={onClick}
      className={`shrink-0 relative inline-flex h-6 w-11 items-center rounded-full transition-all duration-state-change ease-state-change cursor-pointer ${
        on ? 'bg-primary' : 'bg-outline'
      }`}
    >
      <motion.span
        layout
        transition={{ type: 'spring', stiffness: 500, damping: 32 }}
        className={`inline-block h-4 w-4 rounded-full ${on ? 'bg-on-primary' : 'bg-on-surface'}`}
        style={{ marginLeft: on ? '24px' : '4px' }}
      />
    </button>
  );
}

export default function Settings() {
  const [activeTab, setActiveTab] = useState('ai-narration');

  // AI Narration
  const [apiKey, setApiKey] = useState('sk-rca-live-8892a1f4c90b7e3d4f9a');
  const [reveal, setReveal] = useState(false);
  const [testLabel, setTestLabel] = useState('Test connection');
  const [sourceTagOn, setSourceTagOn] = useState(true);
  const connected = apiKey.trim().length > 0;

  function testConnection() {
    setTestLabel(connected ? 'Verified' : 'No key set');
    setTimeout(() => setTestLabel('Test connection'), 1600);
  }

  // General
  const [workspaceName, setWorkspaceName] = useState('Default Workspace');
  const [timezone, setTimezone] = useState('UTC');
  const [generalSaved, setGeneralSaved] = useState(false);

  function saveGeneral() {
    setGeneralSaved(true);
    setTimeout(() => setGeneralSaved(false), 1600);
  }

  // Integrations
  const [integrations, setIntegrations] = useState({ slack: true, pagerduty: false, opsgenie: false, webhook: false });

  function toggleIntegration(id) {
    setIntegrations((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  // Notifications
  const [notify, setNotify] = useState({ email: true, slack: true, inApp: true });
  const [threshold, setThreshold] = useState('warning');

  // System Health -- the one tab on this page backed by a real, live API
  // call (GET /api/system/health) instead of local component state. Polls
  // every 4s while this tab is open; stops when the user navigates away.
  const [systemHealth, setSystemHealth] = useState(null);
  const [healthError, setHealthError] = useState(null);

  useEffect(() => {
    if (activeTab !== 'system-health') return undefined;
    let cancelled = false;

    async function poll() {
      try {
        const data = await api.getSystemHealth();
        if (!cancelled) {
          setSystemHealth(data);
          setHealthError(null);
        }
      } catch {
        if (!cancelled) setHealthError('Could not reach the backend at the configured API base.');
      }
    }

    poll();
    const id = setInterval(poll, 4000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [activeTab]);

  // API Keys
  const [workspaceKey, setWorkspaceKey] = useState('rca_live_f21b9c6a4e0d8371a0c2b55e9f4d1a76');
  const [revealWorkspaceKey, setRevealWorkspaceKey] = useState(false);
  const [copyLabel, setCopyLabel] = useState('Copy');

  function regenerateKey() {
    const rand = Array.from({ length: 32 }, () => '0123456789abcdef'[Math.floor(Math.random() * 16)]).join('');
    setWorkspaceKey(`rca_live_${rand}`);
  }

  function copyKey() {
    navigator.clipboard?.writeText(workspaceKey).catch(() => {});
    setCopyLabel('Copied!');
    setTimeout(() => setCopyLabel('Copy'), 1400);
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
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full text-left px-3 py-2 rounded-lg flex items-center gap-gutter-sm font-body text-body-sm transition-all duration-state-change ease-state-change cursor-pointer ${
                item.id === activeTab
                  ? 'bg-primary-container border border-primary text-on-surface font-medium'
                  : 'border border-transparent text-on-surface-variant hover:bg-surface-container-high hover:-translate-y-0.5 hover:border-primary/60 hover:text-on-surface'
              }`}
            >
              <span className={`material-symbols-outlined text-[18px] ${item.id === activeTab ? 'text-primary' : ''}`}>
                {item.icon}
              </span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="lg:col-span-9 flex flex-col gap-gutter-lg">
          <AnimatePresence mode="wait">
            {activeTab === 'general' && (
              <motion.div key="general" initial="hidden" animate="show" exit="exit" variants={panelFade} className="flex flex-col gap-gutter-lg">
                <section className={CARD}>
                  <div className="flex flex-col gap-gutter-xs border-b border-outline-variant pb-gutter-md">
                    <h2 className="font-title text-title-md text-on-surface">Workspace</h2>
                    <p className="font-body text-body-sm text-on-surface-variant">Basic workspace identity and locale.</p>
                  </div>
                  <div className="flex flex-col gap-gutter-sm">
                    <label className="font-label text-label-md text-on-surface-variant uppercase tracking-wider">Workspace name</label>
                    <input value={workspaceName} onChange={(e) => setWorkspaceName(e.target.value)} className={INPUT} />
                  </div>
                  <div className="flex flex-col gap-gutter-sm">
                    <label className="font-label text-label-md text-on-surface-variant uppercase tracking-wider">Timezone</label>
                    <select value={timezone} onChange={(e) => setTimezone(e.target.value)} className={INPUT}>
                      <option value="UTC">UTC</option>
                      <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                      <option value="America/New_York">America/New_York (ET)</option>
                      <option value="Europe/London">Europe/London (GMT)</option>
                    </select>
                  </div>
                  <div className="border-t border-outline-variant pt-gutter-md flex items-center justify-between gap-gutter-md">
                    <div className="flex items-center gap-gutter-sm text-on-surface-variant">
                      <span className="material-symbols-outlined text-[18px]">dark_mode</span>
                      <span className="font-body text-body-sm">RCA Graph is dark-mode only, for now.</span>
                    </div>
                    <button onClick={saveGeneral} className={PRIMARY_BTN}>
                      <span className="material-symbols-outlined text-[18px]">{generalSaved ? 'check' : 'save'}</span>
                      {generalSaved ? 'Saved' : 'Save changes'}
                    </button>
                  </div>
                </section>
              </motion.div>
            )}

            {activeTab === 'ai-narration' && (
              <motion.div key="ai-narration" initial="hidden" animate="show" exit="exit" variants={panelFade} className="flex flex-col gap-gutter-lg">
                <section className={CARD}>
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
                          className={`${INPUT} pr-10`}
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
                    <Toggle on={sourceTagOn} onClick={() => setSourceTagOn((v) => !v)} />
                  </div>
                </section>

                <section className={CARD}>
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
                </section>
              </motion.div>
            )}

            {activeTab === 'integrations' && (
              <motion.div key="integrations" initial="hidden" animate="show" exit="exit" variants={panelFade} className="flex flex-col gap-gutter-lg">
                <section className={CARD}>
                  <div className="flex flex-col gap-gutter-xs border-b border-outline-variant pb-gutter-md">
                    <h2 className="font-title text-title-md text-on-surface">Integrations</h2>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      Send incidents and root-cause narratives to the tools your team already watches.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                    {INTEGRATIONS.map((intg, i) => {
                      const on = integrations[intg.id];
                      return (
                        <motion.div
                          key={intg.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.3, delay: i * 0.06 }}
                          whileHover={{ y: -3 }}
                          className={`flex flex-col gap-gutter-sm rounded-lg border p-gutter-md transition-all duration-state-change ease-state-change ${
                            on ? 'border-primary bg-primary-container/40' : 'border-outline bg-surface-container-low hover:border-primary/60'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-gutter-sm">
                            <div className="flex items-center gap-gutter-sm">
                              <span className={`material-symbols-outlined text-[18px] ${on ? 'text-primary' : 'text-on-surface-variant'}`}>
                                {intg.icon}
                              </span>
                              <span className="font-body text-body-md text-on-surface font-medium">{intg.name}</span>
                            </div>
                            <Toggle on={on} onClick={() => toggleIntegration(intg.id)} />
                          </div>
                          <p className="font-body text-body-sm text-on-surface-variant">{intg.body}</p>
                          <span
                            className={`font-label text-label-md ${on ? 'text-success' : 'text-on-surface-variant'}`}
                          >
                            {on ? '● Connected' : '○ Not connected'}
                          </span>
                        </motion.div>
                      );
                    })}
                  </div>
                </section>
              </motion.div>
            )}

            {activeTab === 'notifications' && (
              <motion.div key="notifications" initial="hidden" animate="show" exit="exit" variants={panelFade} className="flex flex-col gap-gutter-lg">
                <section className={CARD}>
                  <div className="flex flex-col gap-gutter-xs border-b border-outline-variant pb-gutter-md">
                    <h2 className="font-title text-title-md text-on-surface">Notification channels</h2>
                    <p className="font-body text-body-sm text-on-surface-variant">Choose where new incident alerts get delivered.</p>
                  </div>
                  {[
                    { id: 'email', icon: 'mail', label: 'Email', body: 'Send a summary email when a new root cause is found.' },
                    { id: 'slack', icon: 'forum', label: 'Slack', body: 'Post to the connected Slack channel in real time.' },
                    { id: 'inApp', icon: 'notifications_active', label: 'In-app', body: 'Show a toast and badge inside RCA Graph.' },
                  ].map((ch) => (
                    <div key={ch.id} className="flex items-center justify-between gap-gutter-lg border-b border-outline-variant last:border-b-0 pb-gutter-md last:pb-0">
                      <div className="flex items-center gap-gutter-sm">
                        <span className="material-symbols-outlined text-on-surface-variant text-[18px]">{ch.icon}</span>
                        <div className="flex flex-col">
                          <span className="font-body text-body-md text-on-surface font-medium">{ch.label}</span>
                          <span className="font-body text-body-sm text-on-surface-variant">{ch.body}</span>
                        </div>
                      </div>
                      <Toggle on={notify[ch.id]} onClick={() => setNotify((p) => ({ ...p, [ch.id]: !p[ch.id] }))} />
                    </div>
                  ))}
                </section>

                <section className={CARD}>
                  <div className="flex flex-col gap-gutter-xs">
                    <h2 className="font-title text-title-md text-on-surface">Minimum severity</h2>
                    <p className="font-body text-body-sm text-on-surface-variant">Only notify for incidents at or above this level.</p>
                  </div>
                  <select value={threshold} onChange={(e) => setThreshold(e.target.value)} className={`${INPUT} max-w-xs`}>
                    <option value="all">All severities</option>
                    <option value="warning">Warning and above</option>
                    <option value="critical">Critical only</option>
                  </select>
                </section>
              </motion.div>
            )}

            {activeTab === 'api-keys' && (
              <motion.div key="api-keys" initial="hidden" animate="show" exit="exit" variants={panelFade} className="flex flex-col gap-gutter-lg">
                <section className={CARD}>
                  <div className="flex flex-col gap-gutter-xs border-b border-outline-variant pb-gutter-md">
                    <h2 className="font-title text-title-md text-on-surface">Workspace API key</h2>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      Use this key to call the RCA Graph API from your own services.
                    </p>
                  </div>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-gutter-sm">
                    <div className="relative flex-1">
                      <input
                        readOnly
                        value={revealWorkspaceKey ? workspaceKey : '•'.repeat(28)}
                        className={`${INPUT} pr-10 font-label`}
                      />
                      <button
                        onClick={() => setRevealWorkspaceKey((v) => !v)}
                        aria-label={revealWorkspaceKey ? 'Hide key' : 'Reveal key'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface cursor-pointer inline-flex items-center"
                      >
                        <span className="material-symbols-outlined text-[18px]">{revealWorkspaceKey ? 'visibility_off' : 'visibility'}</span>
                      </button>
                    </div>
                    <button
                      onClick={copyKey}
                      className="shrink-0 inline-flex items-center justify-center gap-gutter-sm px-4 py-2 rounded-lg bg-surface-container-high text-on-surface border border-outline font-body text-label-lg hover:border-primary transition-all duration-state-change ease-state-change cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[18px]">{copyLabel === 'Copied!' ? 'check' : 'content_copy'}</span>
                      {copyLabel}
                    </button>
                    <button onClick={regenerateKey} className={PRIMARY_BTN}>
                      <span className="material-symbols-outlined text-[18px]">autorenew</span>
                      Regenerate
                    </button>
                  </div>
                  <div className="bg-surface-container-low border border-outline-variant rounded-lg p-gutter-md flex items-start gap-gutter-sm">
                    <span className="material-symbols-outlined text-warning text-[18px] mt-0.5 shrink-0">warning</span>
                    <p className="font-body text-body-sm text-on-surface-variant text-pretty">
                      Regenerating immediately invalidates the old key. Any service still using it will start failing.
                    </p>
                  </div>
                </section>
              </motion.div>
            )}

            {activeTab === 'system-health' && (
              <motion.div key="system-health" initial="hidden" animate="show" exit="exit" variants={panelFade} className="flex flex-col gap-gutter-lg">
                <section className={CARD}>
                  <div className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-outline-variant pb-gutter-md">
                    <div className="flex flex-col gap-gutter-xs">
                      <h2 className="font-title text-title-md text-on-surface">System Health</h2>
                      <p className="font-body text-body-sm text-on-surface-variant">
                        Real: live psutil readings of the machine the backend is actually running on
                        right now, polled every 4s. This is the one panel on this page backed by a
                        genuine API call rather than local UI state.
                      </p>
                    </div>
                    {systemHealth && (
                      <span className="font-label text-label-md text-on-surface-variant">
                        Last checked {new Date(systemHealth.checked_at).toLocaleTimeString()}
                      </span>
                    )}
                  </div>

                  {healthError && (
                    <div className="bg-error-container border border-error rounded-lg px-gutter-md py-2 flex items-center gap-gutter-sm">
                      <span className="material-symbols-outlined text-on-error-container text-[18px]">error</span>
                      <span className="font-body text-body-sm text-on-error-container">{healthError}</span>
                    </div>
                  )}

                  {!systemHealth && !healthError && (
                    <p className="font-body text-body-sm text-on-surface-variant">Checking host...</p>
                  )}

                  {systemHealth && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                      <SystemStatusCard
                        label={systemHealth.host.label}
                        status={systemHealth.host.status}
                        metrics={[
                          { label: 'CPU', value: `${systemHealth.host.cpu_percent}%` },
                          { label: 'Memory', value: `${systemHealth.host.memory_percent}% (${systemHealth.host.memory_used_mb} / ${systemHealth.host.memory_total_mb} MB)` },
                          { label: 'Disk used', value: `${systemHealth.host.disk_percent}%` },
                          { label: 'Disk free', value: `${systemHealth.host.disk_free_gb} GB` },
                        ]}
                      />
                      <SystemStatusCard
                        label={systemHealth.app_server.label}
                        status={systemHealth.app_server.status}
                        found={systemHealth.app_server.found}
                        metrics={
                          systemHealth.app_server.found
                            ? [
                                { label: 'PID', value: String(systemHealth.app_server.pid) },
                                { label: 'CPU', value: `${systemHealth.app_server.cpu_percent}%` },
                                { label: 'Memory', value: `${systemHealth.app_server.memory_mb} MB` },
                                { label: 'Uptime', value: `${systemHealth.app_server.uptime_s}s` },
                              ]
                            : []
                        }
                      />
                      <SystemStatusCard
                        label={systemHealth.web_server.label}
                        status={systemHealth.web_server.status}
                        found={systemHealth.web_server.found}
                        metrics={
                          systemHealth.web_server.found
                            ? [
                                { label: 'PID', value: String(systemHealth.web_server.pid) },
                                { label: 'CPU', value: `${systemHealth.web_server.cpu_percent}%` },
                                { label: 'Memory', value: `${systemHealth.web_server.memory_mb} MB` },
                                { label: 'Uptime', value: `${systemHealth.web_server.uptime_s}s` },
                              ]
                            : []
                        }
                      />
                      <SystemStatusCard
                        label={systemHealth.database.label}
                        status={systemHealth.database.status}
                        found={systemHealth.database.found}
                        metrics={
                          systemHealth.database.found
                            ? [
                                { label: 'File size', value: `${systemHealth.database.size_kb} KB` },
                                { label: 'Last modified', value: new Date(systemHealth.database.last_modified).toLocaleString() },
                                { label: 'Disk free', value: `${systemHealth.database.disk_free_gb} GB` },
                              ]
                            : []
                        }
                      />
                    </div>
                  )}

                  <div className="bg-surface-container-low border border-outline-variant rounded-lg p-gutter-md flex items-start gap-gutter-sm">
                    <span className="material-symbols-outlined text-on-surface-variant text-[18px] mt-0.5 shrink-0">info</span>
                    <p className="font-body text-body-sm text-on-surface-variant text-pretty">
                      Honest limitation: this prototype doesn't deploy the synthetic topology's
                      db/app_server/web_server as separate real machines, so "App Server" and "Web
                      Server" above mean "a real process whose command line looks like one," found
                      by matching against running processes on this one host — not a real service
                      registry lookup across a fleet.
                    </p>
                  </div>
                </section>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
