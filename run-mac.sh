#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is required to run this app."
  echo "Install it from https://nodejs.org/ or with Homebrew: brew install node"
  exit 1
fi

PORT="${PORT:-5173}"
URL="http://127.0.0.1:${PORT}"

echo "Starting Trans Italia on ${URL}"
echo "Press Ctrl+C in this window to stop the server."

PORT="$PORT" node scripts/serve.mjs &
SERVER_PID=$!

cleanup() {
  if kill -0 "$SERVER_PID" >/dev/null 2>&1; then
    kill "$SERVER_PID" >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT INT TERM

sleep 1
open "$URL"

wait "$SERVER_PID"
