#!/bin/bash
set -e

PLUGIN_ROOT="${CLAUDE_PLUGIN_ROOT:-$(cd "$(dirname "$0")/../.." && pwd)}"
PORT_FILE="$HOME/.claude/team-monitor-port"
SESSION_ID="${CLAUDE_CODE_SESSION_ID:-unknown}"
BROWSER_FLAG="/tmp/team-monitor-browser-$SESSION_ID"

# 1. Validate dependencies
bash "$PLUGIN_ROOT/.claude-plugin/hooks/check-dependencies.sh" || exit 1

# 2. Read port (default 7654)
if [ -f "$PORT_FILE" ]; then
  MONITOR_PORT=$(cat "$PORT_FILE" 2>/dev/null || echo "7654")
else
  MONITOR_PORT="${MONITOR_PORT:-7654}"
fi

# 3. Health check - is server running?
if curl -s "http://localhost:$MONITOR_PORT/health" &>/dev/null; then
  # Server running - just open browser if first session
  if [ ! -f "$BROWSER_FLAG" ]; then
    touch "$BROWSER_FLAG"
    if command -v open &>/dev/null; then
      open "http://localhost:$MONITOR_PORT" &>/dev/null || true
    elif command -v xdg-open &>/dev/null; then
      xdg-open "http://localhost:$MONITOR_PORT" &>/dev/null || true
    fi
  fi
  exit 0
fi

# 4. Server not running - start it
cd "$PLUGIN_ROOT"
nohup bun run src/server.ts &>/dev/null &
SERVER_PID=$!
disown

# 5. Wait for health check (max 5 seconds)
for i in {1..10}; do
  sleep 0.5
  if curl -s "http://localhost:$MONITOR_PORT/health" &>/dev/null; then
    echo "✅ Team Monitor started: http://localhost:$MONITOR_PORT"

    # Open browser on first session
    if [ ! -f "$BROWSER_FLAG" ]; then
      touch "$BROWSER_FLAG"
      if command -v open &>/dev/null; then
        open "http://localhost:$MONITOR_PORT" &>/dev/null || true
      elif command -v xdg-open &>/dev/null; then
        xdg-open "http://localhost:$MONITOR_PORT" &>/dev/null || true
      fi
    fi
    exit 0
  fi
done

echo "❌ Team Monitor failed to start"
echo "   Check logs: ps aux | grep bun"
exit 1
