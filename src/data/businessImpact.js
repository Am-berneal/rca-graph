// Criticality metadata for the Business Impact page -- deliberately separate
// from the topology/timing data in simulatorScenario.js so it's obvious this
// is a second, independent layer (SLA tier, customer-facing flag, traffic
// share) laid over the same real propagation chain, not fabricated per-node.
export const CRITICALITY = {
  cdn: { tier: 1, tag: 'Customer-facing (40% traffic)', customerFacing: true, trafficPct: 40 },
  firewall: { tier: 1, tag: 'Edge', customerFacing: false },
  web_server: { tier: 1, tag: 'Customer-facing', customerFacing: true },
  app_server: { tier: 1, tag: 'Customer-facing', customerFacing: true },
  db: { tier: 1, tag: 'Root cause', customerFacing: false },
  search_service: { tier: 2, tag: 'Unaffected', customerFacing: false },
  file_storage: { tier: 3, tag: 'Excluded noise', customerFacing: false },
};

// Real ttr for INC-2026-1142 from src/data/mockIncidents.js ('4m 20s' = 260s)
// -- the "minutes at risk" below are derived from this, not invented.
export const INCIDENT_WINDOW_S = 260;
