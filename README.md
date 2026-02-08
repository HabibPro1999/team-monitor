<div align="center">

# 🤖 Team Monitor

**Real-time monitoring dashboard for Claude Code agent teams**

[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Bun](https://img.shields.io/badge/Bun-1.3+-black.svg)](https://bun.sh)
[![React](https://img.shields.io/badge/React-19-61dafb.svg)](https://react.dev)

_Watch your AI agents collaborate in real-time_

[Installation](#-installation) • [Features](#-features) • [Screenshots](#-screenshots) • [Documentation](INSTALL.md)

</div>

---

## ✨ Features

- **Live Activity Feed** - See every tool call, message, and lifecycle event as it happens
- **Agent Panel** - Track agent status (active/idle/stopped) with color-coded indicators
- **Task Board** - Monitor task progress across pending, in-progress, and completed states
- **Multi-Session Support** - Switch between team sessions and standalone agents
- **WebSocket Streaming** - Real-time updates with zero polling overhead
- **Zero Configuration** - Auto-detects paths and ports, works out of the box

> [!TIP]
> Perfect for debugging multi-agent workflows, understanding team coordination patterns, and monitoring long-running tasks.

---

## 📦 Installation

### Quick Install (Claude Code Plugin)

```bash
# Add the marketplace
/plugin marketplace add HabibPro1999/team-monitor

# Install the plugin
/plugin install team-monitor@HabibPro1999
```

The dashboard auto-starts when you spawn a team and opens at `http://localhost:7654`

### Prerequisites

- [Bun runtime](https://bun.sh) - `curl -fsSL https://bun.sh/install | bash`
- Python 3 (for event hooks)
- Bash shell (macOS, Linux, or Windows WSL)

> [!NOTE]
> After installation, the plugin will automatically run `bun install` on first use.

> [!NOTE]
> See [INSTALL.md](INSTALL.md) for manual installation and troubleshooting.

---

## 🚀 Quick Start

1. **Install the plugin** (see above)

2. **Create a team** in Claude Code:

   ```bash
   # Example: spawn a team with multiple agents
   TeamCreate(team_name: "my-team", description: "Building a feature")
   ```

3. **Dashboard opens automatically** at `http://localhost:7654`

4. **Watch your agents work** - See messages, tool calls, and task updates in real-time

---

## 📸 Screenshots

<table>
<tr>
<td width="50%">

### 🎛️ Activity Feed

![Activity Feed](./docs/screenshots/02-activity-feed.png)

Live stream of agent tool calls, messages, and lifecycle events with expandable details.

</td>
<td width="50%">

### 👥 Agent Panel

![Agent Panel](./docs/screenshots/02-activity-feed.png)

Color-coded agent status tracking (🟢 Active, 🟡 Idle, 🔴 Stopped) with real-time updates.

</td>
</tr>
<tr>
<td colspan="2">

### 💬 Team Communication

![Team Messages](./docs/screenshots/03-team-messages.png)

Watch agents send direct messages and broadcast to the team. Full message content with sender/recipient tracking.

</td>
</tr>
<tr>
<td width="50%">

### 📋 Activity Details

![Activity Details](./docs/screenshots/04-activity-details.png)

Expandable event details showing full message content, tool inputs, and agent context.

</td>
<td width="50%">

### 🔄 Engineer Activity

![Engineer Activity](./docs/screenshots/05-engineer-activity.png)

Filter by specific agents to see their individual activity stream and communication patterns.

</td>
</tr>
</table>

### CLI Integration

![CLI Team Launch](./docs/screenshots/01-cli-team-launch.png)

```bash
$ claude "create a team to review this PR"

4 agents launched (ctrl+o to expand)
├─ @researcher-alice (researcher)
│  └─ Test agent Alice (shift+t to manage)
├─ @researcher-bob (researcher)
│  └─ Test agent Bob (shift+t to manage)
├─ @engineer-charlie (engineer)
│  └─ Test agent Charlie (shift+t to manage)
└─ @designer-diana (designer)
   └─ Test agent Diana (shift+t to manage)

View the dashboard:
Open http://localhost:7654 in your browser to see:
- ✅ Tool names formatted as Read(), Glob(), etc.
- ✅ Messages flowing between agents with sender/recipient
- ✅ Team session grouped under "Teams" dropdown
- ✅ Real-time updates as agents communicate
```

---

## 🛠️ Tech Stack

| Component         | Technology                                |
| ----------------- | ----------------------------------------- |
| **Backend**       | Bun.serve() with native WebSocket support |
| **Frontend**      | React 19 with hooks                       |
| **Styling**       | CSS-in-JS (inline styles)                 |
| **Event Capture** | Python 3 hooks + Bash automation          |
| **Plugin System** | Claude Code plugin marketplace            |

---

## ⚙️ Configuration

All configuration is auto-detected. Optional environment variables:

| Variable          | Default                        | Description         |
| ----------------- | ------------------------------ | ------------------- |
| `MONITOR_PORT`    | `7654`                         | Server port         |
| `TEAM_DIR_PREFIX` | `~/.claude/teams/`             | Team directory path |
| `MONITOR_URL`     | `http://localhost:7654/events` | Event endpoint URL  |

---

## 🔍 How It Works

<details>
<summary>Click to expand architecture details</summary>

### Event Flow

```
Claude Code Session
       ↓
  Hook Triggers (PreToolUse, SubagentStart, etc.)
       ↓
  capture.py (Python) → Transforms event → POST /events
       ↓
  Bun Server (src/server.ts)
       ↓
  WebSocket Broadcast → All connected clients
       ↓
  React Frontend (updates UI in real-time)
```

### Session Detection

- **Team sessions**: `projectDir` starts with `~/.claude/teams/` → Shows all agents
- **Standalone sessions**: Everything else → Shows single agent activity

### Hook Configuration

The plugin registers hooks for:

- `SessionStart` - Auto-starts the server, opens browser
- `PreToolUse` - Captures SendMessage, TaskCreate, TaskUpdate
- `PostToolUse` - Captures all other tool calls
- `SubagentStart`, `SubagentStop`, `TeammateIdle` - Agent lifecycle tracking

</details>

---

## 🐛 Troubleshooting

<details>
<summary>Port conflict (7654 already in use)</summary>

```bash
export MONITOR_PORT=8080
bun run src/server.ts
```

Update hooks to read from the new port file at `~/.claude/team-monitor-port`.

</details>

<details>
<summary>Dashboard not opening automatically</summary>

Manually open: `http://localhost:7654`

Check the server is running:

```bash
curl http://localhost:7654/health
# Should return: {"status":"ok"}
```

</details>

<details>
<summary>Events not appearing</summary>

Verify hooks are registered:

```bash
cat ~/.claude/settings.json | grep team-monitor
```

Check the server logs:

```bash
tail -f /tmp/team-monitor-test.log
```

</details>

---

## 🤝 Contributing

Contributions welcome! This is an early-stage project with lots of room for improvement.

**Ideas for contributions:**

- [ ] Event filtering/search
- [ ] Export events to JSON/CSV
- [ ] Persistent storage (SQLite)
- [ ] Dark/light theme toggle
- [ ] Performance metrics dashboard
- [ ] Agent collaboration graph visualization

See existing issues or open a new one to discuss features.

---

## 📄 License

MIT License - see [LICENSE](LICENSE) file for details.

---

## 🙏 Acknowledgments

Built with:

- [Bun](https://bun.sh) - Fast all-in-one JavaScript runtime
- [React](https://react.dev) - UI library

---

<div align="center">

**[⬆ Back to Top](#-team-monitor)**

</div>
