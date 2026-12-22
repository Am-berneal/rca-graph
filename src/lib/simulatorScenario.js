// Shared scenario constants for the Counterfactual Simulator, split out of
// CounterfactualGraph.jsx so that file only exports the component (keeps
// Fast Refresh happy and oxlint quiet).
export const ALL_NODES = ['cdn', 'firewall', 'web_server', 'app_server', 'db', 'search_service', 'file_storage'];

export const BASE_EDGES = [
  ['cdn', 'firewall'],
  ['firewall', 'web_server'],
  ['web_server', 'app_server'],
  ['app_server', 'db'],
  ['app_server', 'search_service'],
  ['app_server', 'file_storage'],
];

export const ADDABLE_EDGE = ['db', 'file_storage'];

export const EVENTS = { db: 0, app_server: 15, web_server: 31, firewall: 38, cdn: 44, file_storage: 12 };
