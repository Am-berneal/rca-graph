// Talks to the real FastAPI backend from the rca-prototype project
// (backend/main.py). If VITE_API_BASE isn't set, defaults to the
// standard local dev port the prototype's run.sh starts on.
const API_BASE = import.meta.env.VITE_API_BASE || 'http://127.0.0.1:8000';

// Real: the backend enforces multi-tenant auth on every endpoint via the
// X-Tenant-Key header (see backend/main.py). This single-tenant UI always
// identifies itself as the "acme" demo tenant -- there's no login screen
// here, just a fixed demo key, same as the backend's own demo tenant set.
// A second tenant ("globex", key demo-key-globex) exists purely to prove
// isolation from the command line; see the README's multi-tenant example.
const TENANT_KEY = import.meta.env.VITE_TENANT_KEY || 'demo-key-acme';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      'X-Tenant-Key': TENANT_KEY,
    },
    ...options,
  });
  if (!res.ok) {
    throw new Error(`${options.method || 'GET'} ${path} failed: ${res.status}`);
  }
  return res.json();
}

export const api = {
  getGraph: () => request('/api/graph'),
  getEvents: () => request('/api/incident/events'),
  investigate: () => request('/api/incident/investigate', { method: 'POST' }),
  saveGraph: (graph) =>
    request('/api/graph', { method: 'PUT', body: JSON.stringify(graph) }),
  getIncidentHistory: () => request('/api/incidents'),
  getIncident: (id) => request(`/api/incidents/${id}`),
  getSystemHealth: () => request('/api/system/health'),
};

export { API_BASE, TENANT_KEY };
