#!/usr/bin/env bash
#
# Auto-open browser on first SubagentStart event per session.
# Creates a flag file in /tmp to track which sessions have been opened.
#

set -euo pipefail

# Extract session ID from environment
SESSION_ID="${CLAUDE_CODE_SESSION_ID:-unknown}"
FLAG_FILE="/tmp/claude-monitor-${SESSION_ID}.flag"

# Read port from shared port file
PORT_FILE="$HOME/.claude/team-monitor-port"
MONITOR_PORT=$(cat "$PORT_FILE" 2>/dev/null || echo "7654")

# Check if this session has already opened the browser
if [[ ! -f "$FLAG_FILE" ]]; then
    # Create flag file
    touch "$FLAG_FILE"

    # Open browser with dynamic port (cross-platform)
    if command -v open &>/dev/null; then
        open "http://localhost:$MONITOR_PORT" &>/dev/null || true
    elif command -v xdg-open &>/dev/null; then
        xdg-open "http://localhost:$MONITOR_PORT" &>/dev/null || true
    else
        echo "Dashboard: http://localhost:$MONITOR_PORT"
    fi
fi

# Always exit 0
exit 0
