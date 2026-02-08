const AGENT_COLORS = [
  "#3b82f6", // blue
  "#22c55e", // green
  "#f97316", // orange
  "#a855f7", // purple
  "#06b6d4", // cyan
  "#ec4899", // pink
  "#eab308", // yellow
  "#ef4444", // red
];

export function getAgentColor(agentName: string): string {
  const hash = agentName
    .split("")
    .reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return AGENT_COLORS[hash % AGENT_COLORS.length];
}

export function getAgentInitials(name: string): string {
  return name
    .split("-")
    .map((p) => p[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export function relativeTime(timestamp: string): string {
  const now = Date.now();
  const then = new Date(timestamp).getTime();
  const diff = Math.max(0, now - then);
  const seconds = Math.floor(diff / 1000);
  if (seconds < 10) return "just now";
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return new Date(timestamp).toLocaleDateString();
}

export function getStatusColor(status: string): string {
  switch (status) {
    case "active":
      return "#22c55e";
    case "idle":
      return "#eab308";
    case "stopped":
      return "#64748b";
    default:
      return "#64748b";
  }
}

export function getEventIcon(type: string, subType?: string): string {
  switch (type) {
    case "message":
      return "\u{1F4AC}";
    case "tool_use":
      return "\u{1F527}";
    case "task_update":
      if (subType === "completed") return "\u2705";
      if (subType === "in_progress") return "\u{1F3C3}";
      return "\u{1F4CB}";
    case "agent_lifecycle":
      if (subType === "start") return "\u{1F680}";
      if (subType === "stop" || subType === "shutdown") return "\u23F9\uFE0F";
      return "\u{1F916}";
    case "session_start":
      return "\u{1F3AC}";
    default:
      return "\u{1F4E1}";
  }
}

export function formatToolName(rawToolName: string): string {
  // Skip special tool names that are handled as other event types
  if (["SendMessage", "TaskCreate", "TaskUpdate"].includes(rawToolName)) {
    return rawToolName;
  }

  // MCP tools: convert mcp_* format to Mcp.* format
  // e.g., "mcp_context7_query_docs" → "Mcp.context7.query-docs"
  if (rawToolName.startsWith("mcp_")) {
    const parts = rawToolName.slice(4).split("_");
    const server = parts[0];
    const method = parts.slice(1).join("-");
    return `Mcp.${server}.${method}`;
  }

  // Standard tools: add parentheses
  // e.g., "Read" → "Read()", "Write" → "Write()"
  return `${rawToolName}()`;
}
