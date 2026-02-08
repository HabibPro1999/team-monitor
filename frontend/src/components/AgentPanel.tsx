import type { MonitorEvent } from "../../../src/types/events";
import {
  getAgentColor,
  getAgentInitials,
  getStatusColor,
  relativeTime,
} from "../utils";

interface AgentPanelProps {
  events: MonitorEvent[];
  selectedAgent: string | null;
  onSelectAgent: (agent: string | null) => void;
}

interface AgentState {
  name: string;
  type: string;
  status: "active" | "idle" | "stopped";
  lastActivity: string;
  currentTool: string | null;
}

export function AgentPanel({
  events,
  selectedAgent,
  onSelectAgent,
}: AgentPanelProps) {
  const agents = new Map<string, AgentState>();

  for (const event of events) {
    if (event.type === "agent_lifecycle") {
      const agentName = event.agentName;
      const existing = agents.get(agentName);
      let status: "active" | "idle" | "stopped";
      if (event.event === "start") status = "active";
      else if (event.event === "idle") status = "idle";
      else status = "stopped";

      agents.set(agentName, {
        name: agentName,
        type: event.agentType || "unknown",
        status,
        lastActivity: event.timestamp,
        currentTool: existing?.currentTool || null,
      });
    }

    if (event.type === "tool_use") {
      const agentName = event.agentName;
      const existing = agents.get(agentName);

      if (event.status === "pre") {
        agents.set(agentName, {
          name: agentName,
          type: existing?.type || "unknown",
          status: "active",
          lastActivity: event.timestamp,
          currentTool: event.toolName,
        });
      } else if (event.status === "post") {
        agents.set(agentName, {
          name: agentName,
          type: existing?.type || "unknown",
          status: existing?.status || "active",
          lastActivity: event.timestamp,
          currentTool: null,
        });
      }
    }

    // Infer agents from message events too
    if (event.type === "message") {
      const from = event.from;
      if (from && !agents.has(from)) {
        agents.set(from, {
          name: from,
          type: "unknown",
          status: "active",
          lastActivity: event.timestamp,
          currentTool: null,
        });
      }
    }
  }

  const agentArray = Array.from(agents.values()).sort((a, b) => {
    const order = { active: 0, idle: 1, stopped: 2 };
    return order[a.status] - order[b.status];
  });

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        background: "var(--bg-secondary)",
        borderRight: "1px solid var(--border)",
      }}
    >
      <div
        style={{
          padding: "16px",
          borderBottom: "1px solid var(--border)",
        }}
      >
        <h2
          style={{
            margin: 0,
            fontSize: "12px",
            fontWeight: 600,
            color: "var(--text-muted)",
            textTransform: "uppercase",
            letterSpacing: "0.05em",
          }}
        >
          Agents ({agentArray.length})
        </h2>
      </div>

      <div
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "8px",
          display: "flex",
          flexDirection: "column",
          gap: "4px",
        }}
      >
        {selectedAgent && (
          <button
            onClick={() => onSelectAgent(null)}
            style={{
              padding: "8px 12px",
              fontSize: "12px",
              fontWeight: 500,
              background: "var(--bg-tertiary)",
              color: "var(--text-secondary)",
              border: "none",
              borderRadius: "var(--radius-sm)",
              cursor: "pointer",
              marginBottom: "4px",
              textAlign: "left",
            }}
          >
            Show all agents
          </button>
        )}

        {agentArray.length === 0 && (
          <div
            style={{
              padding: "24px 16px",
              textAlign: "center",
              color: "var(--text-muted)",
              fontSize: "13px",
            }}
          >
            No agents yet
          </div>
        )}

        {agentArray.map((agent) => {
          const isSelected = selectedAgent === agent.name;
          const color = getAgentColor(agent.name);

          return (
            <button
              key={agent.name}
              onClick={() => onSelectAgent(isSelected ? null : agent.name)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                padding: "10px 12px",
                background: isSelected ? "var(--bg-tertiary)" : "transparent",
                border: isSelected
                  ? `1px solid ${color}40`
                  : "1px solid transparent",
                borderRadius: "var(--radius-sm)",
                cursor: "pointer",
                textAlign: "left",
                transition: "background 0.15s",
                width: "100%",
              }}
            >
              {/* Avatar */}
              <div
                style={{
                  width: "32px",
                  height: "32px",
                  borderRadius: "var(--radius-sm)",
                  background: `${color}20`,
                  color: color,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "11px",
                  fontWeight: 700,
                  flexShrink: 0,
                }}
              >
                {getAgentInitials(agent.name)}
              </div>

              {/* Info */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    fontSize: "13px",
                    fontWeight: 600,
                    color: "var(--text-primary)",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {agent.name}
                </div>
                <div
                  style={{
                    fontSize: "11px",
                    color: "var(--text-muted)",
                    marginTop: "2px",
                  }}
                >
                  {agent.currentTool
                    ? `Using ${agent.currentTool}`
                    : relativeTime(agent.lastActivity)}
                </div>
              </div>

              {/* Status dot */}
              <div
                style={{
                  width: "8px",
                  height: "8px",
                  borderRadius: "50%",
                  background: getStatusColor(agent.status),
                  flexShrink: 0,
                  boxShadow:
                    agent.status === "active"
                      ? `0 0 6px ${getStatusColor(agent.status)}80`
                      : "none",
                }}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
