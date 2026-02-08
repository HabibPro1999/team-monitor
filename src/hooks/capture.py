#!/usr/bin/env python3
"""
Claude Code hook script to capture events and forward to monitor dashboard.
Reads hook data from stdin, transforms to MonitorEvent schema, POSTs to server.
Always exits 0 to never block agent execution.
"""

import json
import sys
import os
from urllib.request import Request, urlopen
from urllib.error import URLError, HTTPError
from datetime import datetime, timezone

# Read port from shared port file, default to 7654
PORT_FILE = os.path.join(os.environ.get("HOME", "~"), ".claude/team-monitor-port")
try:
    with open(PORT_FILE, "r") as f:
        port = f.read().strip()
except:
    port = "7654"

MONITOR_URL = os.environ.get("MONITOR_URL", f"http://localhost:{port}/events")
SESSION_AGENT_MAP = "/tmp/claude-agent-sessions.json"


def load_agent_map():
    """Load the session_id -> agent_name mapping from disk."""
    try:
        with open(SESSION_AGENT_MAP, "r") as f:
            return json.load(f)
    except (FileNotFoundError, json.JSONDecodeError):
        return {}


def save_agent_map(mapping):
    """Save the session_id -> agent_name mapping to disk."""
    try:
        with open(SESSION_AGENT_MAP, "w") as f:
            json.dump(mapping, f)
    except OSError:
        pass


def resolve_agent_name(input_data, session_id):
    """Resolve agent name from stdin fields, session mapping, or fallback."""
    # 1. Direct field from stdin (may exist for lifecycle events)
    name = input_data.get("agent_name", "")
    if name:
        return name

    # 2. agent_type from stdin (available in SessionStart since v1.0.50+)
    agent_type = input_data.get("agent_type", "")
    if agent_type:
        return agent_type

    # 3. Look up from persistent session mapping
    mapping = load_agent_map()
    name = mapping.get(session_id, "")
    if name:
        return name

    # 4. Env var fallback
    name = os.environ.get("CLAUDE_AGENT_NAME", "")
    if name:
        return name

    return "unknown"


def main():
    try:
        # Read JSON from stdin (Claude Code passes all context here)
        input_data = json.load(sys.stdin)

        # Extract hook context from stdin JSON (primary) with env var fallbacks
        hook_event_name = input_data.get("hook_event_name", "") or os.environ.get(
            "CLAUDE_HOOK_EVENT", ""
        )
        session_id = input_data.get("session_id", "") or os.environ.get(
            "CLAUDE_CODE_SESSION_ID", "unknown"
        )
        project_dir = input_data.get("cwd", "") or os.environ.get(
            "CLAUDE_PROJECT_DIR", ""
        )
        agent_name = resolve_agent_name(input_data, session_id)
        agent_type = input_data.get("agent_type", "") or os.environ.get(
            "CLAUDE_AGENT_TYPE", "unknown"
        )

        # Persist session -> agent_name mapping for future lookups
        if (
            agent_name
            and agent_name != "unknown"
            and session_id
            and session_id != "unknown"
        ):
            mapping = load_agent_map()
            mapping[session_id] = agent_name
            save_agent_map(mapping)

        # Build event payload
        payload = {
            "hookEventName": hook_event_name,
            "sessionId": session_id,
            "timestamp": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
            "agentName": agent_name,
            "agentType": agent_type,
        }

        # Add tool-specific fields for PreToolUse/PostToolUse events
        if hook_event_name in ("PreToolUse", "PostToolUse"):
            payload["toolName"] = input_data.get("tool_name", "unknown")
            payload["toolInput"] = input_data.get("tool_input", {})

        # Add project dir for SessionStart
        if hook_event_name == "SessionStart":
            payload["toolInput"] = {
                "teamName": agent_name,
                "projectDir": project_dir,
            }

        # Send to monitor server
        req = Request(
            MONITOR_URL,
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )

        with urlopen(req, timeout=2) as response:
            if response.status not in (200, 201):
                print(f"Monitor server returned {response.status}", file=sys.stderr)

    except (json.JSONDecodeError, KeyError) as e:
        print(f"Invalid input data: {e}", file=sys.stderr)
    except (URLError, HTTPError) as e:
        print(f"Failed to send event to monitor: {e}", file=sys.stderr)
    except Exception as e:
        print(f"Unexpected error in capture hook: {e}", file=sys.stderr)

    # Always exit 0 - never block agent execution
    sys.exit(0)


if __name__ == "__main__":
    main()
