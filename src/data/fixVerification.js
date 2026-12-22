// Closes the loop the rest of the app leaves open: every other page suggests
// a remediation and stops. This tracks whether it actually held, reusing the
// same incident ids already seeded in mockIncidents.js so this isn't a
// fourth disconnected dataset.
export const fixes = [
  {
    incidentId: 'INC-2026-1142',
    node: 'Primary DB',
    title: 'Primary DB connection pool exhaustion',
    remediation: 'Scale connection pool to 200, add circuit breaker',
    appliedOn: 'Nov 29, 2026',
    outcome: 'held',
    recurrences: 0,
    daysTracked: 23,
  },
  {
    incidentId: 'INC-2026-1139',
    node: 'Firewall',
    title: 'Edge Firewall SYN queue saturation',
    remediation: 'Raise somaxconn backlog to 4096 on edge nodes',
    appliedOn: 'Dec 4, 2026',
    outcome: 'recurred',
    recurrences: 1,
    daysToRecurrence: 9,
    newIncidentId: 'INC-2026-1151',
  },
  {
    incidentId: 'INC-2026-1134',
    node: 'App Server',
    title: 'App Server worker thread deadlock',
    remediation: 'Add 5s request timeout and bounded webhook retry queue',
    appliedOn: 'Dec 3, 2026',
    outcome: 'held',
    recurrences: 0,
    daysTracked: 18,
  },
  {
    incidentId: 'INC-2026-1128',
    node: 'CDN',
    title: 'CDN origin cache stampede on static assets',
    remediation: 'Enable stale-while-revalidate and origin request coalescing',
    appliedOn: 'Dec 11, 2026',
    outcome: 'recurred',
    recurrences: 1,
    daysToRecurrence: 4,
    newIncidentId: 'INC-2026-1155',
  },
];

export const fixSummary = {
  verified: 12,
  held: 9,
  recurred: 3,
};
