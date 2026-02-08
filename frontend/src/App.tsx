import { useMemo, useState } from "react";
import { useWebSocket } from "./hooks/useWebSocket";
import { ActivityFeed } from "./components/ActivityFeed";
import { TaskBoard } from "./components/TaskBoard";
import { AgentPanel } from "./components/AgentPanel";
import { SessionSelector } from "./components/SessionSelector";
import type { SessionState } from "../../src/types/events";

export function App() {
  const wsUrl = `ws://${window.location.host}/ws`;
  const { isConnected, events, error, clearEvents } = useWebSocket(wsUrl);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(
    null,
  );
  const [selectedAgent, setSelectedAgent] = useState<string | null>(null);

  // Derive sessions from events
  const sessions = useMemo(() => {
    const sessionMap = new Map<string, SessionState>();

    // Team directory detection handled by backend, frontend just groups events

    for (const event of events) {
      let session = sessionMap.get(event.sessionId);

      if (!session) {
        // Session type comes from event (set by backend)
        const projectDir =
          event.type === "session_start" ? event.projectDir || "" : "";
        const sessionType =
          event.type === "session_start"
            ? (event as any).sessionType || "standalone"
            : "standalone";

        // Extract agent name for standalone sessions
        let agentName: string | undefined;
        if (sessionType === "standalone") {
          if (event.type === "agent_lifecycle" || event.type === "tool_use") {
            agentName = event.agentName;
          }
        }

        session = {
          sessionId: event.sessionId,
          teamName:
            event.type === "session_start"
              ? event.teamName || "Unknown Team"
              : event.sessionId.slice(0, 8),
          projectDir,
          events: [event],
          startTime: event.timestamp,
          sessionType,
          agentName,
        };
        sessionMap.set(event.sessionId, session);
      } else {
        session.events.push(event);

        // Update agentName for standalone sessions if not yet set
        if (session.sessionType === "standalone" && !session.agentName) {
          if (event.type === "agent_lifecycle" || event.type === "tool_use") {
            session.agentName = event.agentName;
          }
        }
      }
    }

    return Array.from(sessionMap.values());
  }, [events]);

  // Auto-select first session
  const effectiveSessionId =
    selectedSessionId && sessions.some((s) => s.sessionId === selectedSessionId)
      ? selectedSessionId
      : sessions.length > 0
        ? sessions[0].sessionId
        : null;

  // Filter events strictly by session
  const filteredEvents = useMemo(() => {
    if (!effectiveSessionId) return [];
    return events.filter((e) => e.sessionId === effectiveSessionId);
  }, [events, effectiveSessionId]);

  function handleSessionChange(sessionId: string) {
    setSelectedSessionId(sessionId);
    setSelectedAgent(null);
  }

  function handleClearSession() {
    if (effectiveSessionId) {
      clearEvents(effectiveSessionId);
    }
  }

  function handleClearAll() {
    clearEvents();
    setSelectedSessionId(null);
    setSelectedAgent(null);
  }

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100vh",
        background: "var(--bg-primary)",
      }}
    >
      {/* Top bar */}
      <header
        style={{
          padding: "0 20px",
          height: "48px",
          borderBottom: "1px solid var(--border)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          background: "var(--bg-secondary)",
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
          <h1
            style={{
              margin: 0,
              fontSize: "14px",
              fontWeight: 700,
              color: "var(--text-primary)",
              letterSpacing: "-0.01em",
            }}
          >
            Team Monitor
          </h1>

          {sessions.length > 0 && (
            <>
              <div
                style={{
                  width: "1px",
                  height: "20px",
                  background: "var(--border)",
                }}
              />
              <SessionSelector
                sessions={sessions}
                selectedSessionId={effectiveSessionId}
                onSessionChange={handleSessionChange}
              />
            </>
          )}
        </div>

        <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
          {sessions.length > 0 && (
            <>
              <button
                onClick={handleClearSession}
                style={{
                  padding: "5px 10px",
                  fontSize: "11px",
                  fontWeight: 500,
                  background: "transparent",
                  color: "var(--text-muted)",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--radius-sm)",
                  cursor: "pointer",
                }}
              >
                Clear Session
              </button>
              <button
                onClick={handleClearAll}
                style={{
                  padding: "5px 10px",
                  fontSize: "11px",
                  fontWeight: 500,
                  background: "transparent",
                  color: "var(--accent-red)",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--radius-sm)",
                  cursor: "pointer",
                }}
              >
                Clear All
              </button>
            </>
          )}

          {/* Connection status */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "4px 10px",
              fontSize: "11px",
              fontWeight: 600,
              borderRadius: "12px",
              background: isConnected
                ? "rgba(34, 197, 94, 0.12)"
                : "rgba(239, 68, 68, 0.12)",
              color: isConnected ? "var(--accent-green)" : "var(--accent-red)",
            }}
          >
            <div
              style={{
                width: "6px",
                height: "6px",
                borderRadius: "50%",
                background: isConnected
                  ? "var(--accent-green)"
                  : "var(--accent-red)",
                boxShadow: isConnected ? "0 0 6px var(--accent-green)" : "none",
              }}
            />
            {isConnected ? "Connected" : "Disconnected"}
          </div>
        </div>
      </header>

      {error && (
        <div
          style={{
            padding: "8px 20px",
            background: "rgba(239, 68, 68, 0.1)",
            color: "var(--accent-red)",
            fontSize: "12px",
            borderBottom: "1px solid rgba(239, 68, 68, 0.2)",
          }}
        >
          {error}
        </div>
      )}

      {/* Main 3-column layout */}
      <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
        {/* Left: Agent sidebar */}
        <div style={{ width: "240px", flexShrink: 0 }}>
          <AgentPanel
            events={filteredEvents}
            selectedAgent={selectedAgent}
            onSelectAgent={setSelectedAgent}
          />
        </div>

        {/* Center: Activity feed */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <ActivityFeed events={filteredEvents} agentFilter={selectedAgent} />
        </div>

        {/* Right: Task board */}
        <div style={{ width: "280px", flexShrink: 0 }}>
          <TaskBoard events={filteredEvents} />
        </div>
      </div>
    </div>
  );
}
