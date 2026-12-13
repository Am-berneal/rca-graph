#!/usr/bin/env bash
# Starts both halves of RCA Graph: the FastAPI backend (deterministic engine +
# API) on :8000, and the React/Vite frontend on :5173.
set -e
cd "$(dirname "$0")"

echo "Installing backend dependencies..."
pip install -q -r requirements.txt --break-system-packages 2>/dev/null || pip install -q -r requirements.txt

if [ ! -d node_modules ]; then
  echo "Installing frontend dependencies (first run)..."
  npm install --silent
fi

echo ""
echo "Set ANTHROPIC_API_KEY in your environment first for live LLM narration;"
echo "without it, the narrator runs in honestly-labeled template-fallback mode."
echo ""

(cd backend && uvicorn main:app --host 127.0.0.1 --port 8000 --reload) &
BACKEND_PID=$!

trap "kill $BACKEND_PID 2>/dev/null" EXIT

sleep 1
echo "Backend:  http://127.0.0.1:8000"
echo "Frontend: http://127.0.0.1:5173"
npm run dev -- --host 127.0.0.1 --port 5173
