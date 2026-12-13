// Talks to the real FastAPI backend from the rca-prototype project
// (backend/main.py). If VITE_API_BASE isn't set, defaults to the
// standard local dev port the prototype's run.sh starts on.
const API_BASE = import.meta.env.VITE_API_BASE || 'http://127.0.0.1:8000';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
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
};

export { API_BASE };
