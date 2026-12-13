// Sample incident history. The live Incident Dashboard page talks to the
// real deterministic backend; these are illustrative past incidents for
// History/Detail/Report pages, since the prototype has no persistence layer.
// Labeled honestly in the UI -- this is sample data, not a claim of a real database.

export const incidents = [
  {
    id: 'INC-2026-1145',
    title: 'DB Connection Pool Saturation — Checkout API',
    status: 'Investigating',
    severity: 'critical',
    service: 'db',
    ttd: '11s',
    ttr: 'active',
    when: '18 mins ago',
  },
  {
    id: 'INC-2026-1142',
    title: 'DB Connection Pool Exhaustion — Black Friday Spike',
    status: 'Resolved',
    severity: 'critical',
    service: 'db',
    ttd: '15s',
    ttr: '4m 20s',
    when: '1 day ago',
    detail: true,
  },
  {
    id: 'INC-2026-1139',
    title: 'TLS Handshake Timeout on Edge Firewall',
    status: 'Resolved',
    severity: 'warning',
    service: 'firewall',
    ttd: '22s',
    ttr: '6m 45s',
    when: '2 days ago',
  },
  {
    id: 'INC-2026-1134',
    title: 'Worker Thread Deadlock in Payment Webhook',
    status: 'Resolved',
    severity: 'critical',
    service: 'app_server',
    ttd: '19s',
    ttr: '8m 12s',
    when: '3 days ago',
  },
  {
    id: 'INC-2026-1128',
    title: 'Origin Cache Stampede on Static Product Assets',
    status: 'Resolved',
    severity: 'warning',
    service: 'cdn',
    ttd: '24s',
    ttr: '3m 50s',
    when: '5 days ago',
  },
  {
    id: 'INC-2026-1121',
    title: 'Upstream Keepalive Socket Reset Spike',
    status: 'Resolved',
    severity: 'warning',
    service: 'web_server',
    ttd: '16s',
    ttr: '5m 05s',
    when: '6 days ago',
  },
];

export const incidentDetail = {
  id: 'INC-2026-1142',
  title: 'DB Connection Pool Exhaustion — Black Friday Spike',
  status: 'Resolved',
  chain: [
    { node: 'Primary DB', role: 'ROOT CAUSE', t: 't+0s', metric: '100/100 conns active', delta: null },
    { node: 'App Server', role: 'DOWNSTREAM', t: 't+4s', metric: '504 timeout 38%', delta: '+4s' },
    { node: 'Web Server', role: 'DOWNSTREAM', t: 't+9s', metric: '502 error rate 42.8%', delta: '+5s' },
    { node: 'Firewall', role: 'DOWNSTREAM', t: 't+12s', metric: 'SYN queue sat. 84%', delta: '+3s' },
    { node: 'CDN', role: 'EDGE', t: 't+15s', metric: 'Origin p95 > 2,480ms', delta: '+3s' },
  ],
  narrative: [
    'During the Black Friday checkout surge at 14:02 UTC, incoming write volume saturated the connection pool on Primary DB (100/100 active connections). Because Primary DB sits at the terminal leaf of the order-processing dependency chain, blocked queries immediately stalled worker threads in App Server, triggering 504 gateway timeouts within 4 seconds.',
    'Backpressure propagated upstream along the exact service topology: Web Server began returning 502 responses at t+9s, Firewall hit SYN queue saturation at t+12s, and CDN origin fetch latency breached 2,480ms at t+15s.',
  ],
  confidence: 0.96,
  confidenceNote: 'Single common topological ancestor across all 5 firing alerts, with monotonic timestamp progression from leaf to edge.',
  tieBreak: 'Primary DB preceded App Server by 4s and has zero downstream dependencies, breaking any ambiguity with App Server worker exhaustion.',
  ruledOut: [
    { node: 'Search Service', reason: 'Sibling leaf under App Server with no upstream error edges.', metric: '0 alerts, 18ms p99' },
    { node: 'File Storage', reason: 'Disjoint downstream branch unaffected by DB pool lock.', metric: '0 alerts, 200 OK health' },
    { node: 'Firewall', reason: 'Upstream of Web Server; triggered 12s after root node.', metric: 'SYN queue saturation warning' },
  ],
  // Deterministic, rule-based suggestions keyed off the root node -- not an
  // LLM guess, so they carry the same "grounded" guarantee as the narrative.
  remediation: [
    {
      icon: 'restart_alt',
      title: 'Scale the connection pool or add a read replica',
      body: 'Primary DB hit 100/100 active connections. Raising max_connections or routing checkout reads to a replica removes the bottleneck that cascaded upstream.',
    },
    {
      icon: 'hourglass_top',
      title: 'Add circuit-breaker timeouts on App Server',
      body: 'App Server waited on exhausted DB connections before failing. A shorter upstream timeout would have surfaced the 504s faster and protected Web Server from pile-up.',
    },
  ],
};
