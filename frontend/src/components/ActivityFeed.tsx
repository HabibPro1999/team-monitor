import { useEffect, useRef, useState } from "react";
import type { MonitorEvent } from "../../../src/types/events";
import {
  getAgentColor,
  getAgentInitials,
  getEventIcon,
  relativeTime,
  formatToolName,
} from "../utils";

interface ActivityFeedProps {
  events: MonitorEvent[];
  agentFilter: string | null;
}

export function ActivityFeed({ events, agentFilter }: ActivityFeedProps) {
  const [isPaused, setIsPaused] = useState(false);
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null);
  const feedEndRef = useRef<HTMLDivElement>(null);

  const filtered = agentFilter
    ? events.filter((e) => {
        if (e.type === "tool_use" || e.type === "agent_lifecycle") {
          return e.agentName === agentFilter;
        }
        if (e.type === "message") {
          return e.from === agentFilter || e.to === agentFilter;
        }
        return false;
      })
    : events;

  useEffect(() => {
    if (!isPaused && feedEndRef.current) {
      feedEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [filtered.length, isPaused]);

  function getAgentName(event: MonitorEvent): string {
    if (event.type === "tool_use" || event.type === "agent_lifecycle") {
      return event.agentName;
    }
    if (event.type === "message") {
      return event.from;
    }
    return "System";
  }

  function getEventSubType(event: MonitorEvent): string | undefined {
    if (event.type === "agent_lifecycle") return event.event;
    if (event.type === "task_update") return event.status;
    return undefined;
  }

  function formatEvent(event: MonitorEvent): {
    title: string;
    detail?: string;
  } {
    switch (event.type) {
      case "tool_use": {
        const rawToolName = event.toolName || "Tool";
        const toolName = formatToolName(rawToolName);
        const status = event.status;
        return {
          title:
            status === "pre" ? `Using ${toolName}` : `Completed ${toolName}`,
        };
      }
      case "message": {
        const to = event.to;
        const summary = event.summary || "";
        return {
          title: to === null ? `Broadcast: ${summary}` : `To ${to}: ${summary}`,
          detail: event.content,
        };
      }
      case "task_update": {
        const taskId = event.taskId || "?";
        const status = event.status || "?";
        const subject = event.subject || "";
        return {
          title: `Task #${taskId} ${status}`,
          detail: subject,
        };
      }
      case "agent_lifecycle": {
        const lifecycleEvent = event.event || "unknown";
        return {
          title:
            lifecycleEvent.charAt(0).toUpperCase() + lifecycleEvent.slice(1),
        };
      }
      case "session_start": {
        const teamName = event.teamName || "Unknown";
        return { title: `Session started: ${teamName}` };
      }
      default:
        return { title: `${event.type}` };
    }
  }

  function getEventTypeColor(type: string): string {
    switch (type) {
      case "message":
        return "var(--accent-blue)";
      case "tool_use":
        return "var(--accent-orange)";
      case "task_update":
        return "var(--accent-green)";
      case "agent_lifecycle":
        return "var(--accent-purple)";
      case "session_start":
        return "var(--accent-cyan)";
      default:
        return "var(--text-muted)";
    }
  }

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        background: "var(--bg-primary)",
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: "12px 16px",
          borderBottom: "1px solid var(--border)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          background: "var(--bg-secondary)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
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
            Activity
          </h2>
          <span
            style={{
              fontSize: "11px",
              color: "var(--text-muted)",
              background: "var(--bg-tertiary)",
              padding: "2px 6px",
              borderRadius: "10px",
            }}
          >
            {filtered.length}
          </span>
          {agentFilter && (
            <span
              style={{
                fontSize: "11px",
                color: getAgentColor(agentFilter),
                background: `${getAgentColor(agentFilter)}15`,
                padding: "2px 8px",
                borderRadius: "10px",
                fontWeight: 500,
              }}
            >
              {agentFilter}
            </span>
          )}
        </div>
        <button
          onClick={() => setIsPaused(!isPaused)}
          style={{
            padding: "4px 10px",
            fontSize: "11px",
            fontWeight: 600,
            background: isPaused
              ? "var(--accent-yellow)"
              : "var(--accent-green)",
            color: isPaused ? "#000" : "#000",
            border: "none",
            borderRadius: "12px",
            cursor: "pointer",
          }}
        >
          {isPaused ? "Paused" : "Live"}
        </button>
      </div>

      {/* Feed */}
      <div
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "8px 0",
        }}
      >
        {filtered.length === 0 && (
          <div
            style={{
              padding: "48px 16px",
              textAlign: "center",
              color: "var(--text-muted)",
              fontSize: "13px",
            }}
          >
            <div style={{ fontSize: "24px", marginBottom: "8px" }}>
              {"\u{1F4E1}"}
            </div>
            Waiting for events...
          </div>
        )}

        {filtered.map((event, idx) => {
          const agentName = getAgentName(event);
          const color = getAgentColor(agentName);
          const { title, detail } = formatEvent(event);
          const isExpanded = expandedIdx === idx;
          const subType = getEventSubType(event);
          const icon = getEventIcon(event.type, subType);
          const typeColor = getEventTypeColor(event.type);

          return (
            <div
              key={idx}
              onClick={() => {
                if (detail) setExpandedIdx(isExpanded ? null : idx);
              }}
              style={{
                display: "flex",
                gap: "12px",
                padding: "8px 16px",
                cursor: detail ? "pointer" : "default",
                transition: "background 0.1s",
                borderLeft: `2px solid transparent`,
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLDivElement).style.background =
                  "var(--bg-card-hover)";
                (e.currentTarget as HTMLDivElement).style.borderLeftColor =
                  typeColor;
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLDivElement).style.background =
                  "transparent";
                (e.currentTarget as HTMLDivElement).style.borderLeftColor =
                  "transparent";
              }}
            >
              {/* Avatar */}
              <div
                style={{
                  width: "28px",
                  height: "28px",
                  borderRadius: "var(--radius-sm)",
                  background: `${color}18`,
                  color: color,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "10px",
                  fontWeight: 700,
                  flexShrink: 0,
                  marginTop: "2px",
                }}
              >
                {getAgentInitials(agentName)}
              </div>

              {/* Content */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    marginBottom: "2px",
                  }}
                >
                  <span
                    style={{
                      fontSize: "13px",
                      fontWeight: 600,
                      color: "var(--text-primary)",
                    }}
                  >
                    {agentName}
                  </span>
                  <span style={{ fontSize: "12px" }}>{icon}</span>
                  <span
                    style={{
                      fontSize: "11px",
                      color: "var(--text-muted)",
                      marginLeft: "auto",
                      flexShrink: 0,
                    }}
                  >
                    {relativeTime(event.timestamp)}
                  </span>
                </div>
                <div
                  style={{
                    fontSize: "13px",
                    color: "var(--text-secondary)",
                    lineHeight: 1.4,
                  }}
                >
                  {title}
                </div>

                {isExpanded && detail && (
                  <div
                    style={{
                      marginTop: "8px",
                      padding: "10px 12px",
                      background: "var(--bg-secondary)",
                      border: "1px solid var(--border)",
                      borderRadius: "var(--radius-sm)",
                      color: "var(--text-secondary)",
                      fontSize: "12px",
                      whiteSpace: "pre-wrap",
                      lineHeight: 1.5,
                    }}
                  >
                    {detail}
                  </div>
                )}
              </div>
            </div>
          );
        })}
        <div ref={feedEndRef} />
      </div>
    </div>
  );
}
