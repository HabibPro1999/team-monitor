# Installation Guide

## Prerequisites

### 1. Bun Runtime

```bash
curl -fsSL https://bun.sh/install | bash
source ~/.bashrc  # or ~/.zshrc
bun --version  # verify
```

### 2. Python 3

```bash
python3 --version  # should show 3.x
```

## Plugin Installation

### Via Claude Code Plugin System

```bash
# Add marketplace
/plugin marketplace add HabibPro1999/team-monitor

# Install plugin
/plugin install team-monitor@HabibPro1999
```

This automatically:

- Registers SessionStart and PreToolUse hooks
- Configures event capture to monitor server
- Sets up browser auto-open on first team spawn

## Manual Installation (for development)

```bash
# Clone repository
git clone https://github.com/melashri/team-monitor.git
cd team-monitor

# Install dependencies (optional - node_modules committed)
bun install

# Start server
bun run src/server.ts
```

## Configuration

All paths auto-detected. Optional environment variables:

- `MONITOR_PORT` - Server port (default: 7654)
- `MONITOR_URL` - Full event endpoint URL (default: http://localhost:7654/events)
- `TEAM_DIR_PREFIX` - Team directory path (default: ~/.claude/teams/)

## Troubleshooting

### Port conflict

If port 7654 is in use:

```bash
export MONITOR_PORT=8080
bun run src/server.ts
```

### Server not starting

Check health endpoint:

```bash
curl http://localhost:7654/health
# Should return: {"status":"ok"}
```

### Dashboard not opening

Manually open: http://localhost:7654

### Events not appearing

Check hook is registered:

```bash
cat ~/.claude/settings.json | grep team-monitor
```

## Platform Support

- ✅ macOS - Full support
- ✅ Linux - Full support
- ⚠️ Windows - Requires WSL (Windows Subsystem for Linux)
