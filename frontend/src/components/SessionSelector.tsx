import type { SessionState } from "../../../src/types/events";

interface SessionSelectorProps {
  sessions: SessionState[];
  selectedSessionId: string | null;
  onSessionChange: (sessionId: string) => void;
}

export function SessionSelector({
  sessions,
  selectedSessionId,
  onSessionChange,
}: SessionSelectorProps) {
  // Group sessions by type
  const teamSessions = sessions.filter((s) => s.sessionType === "team");
  const standaloneSessions = sessions.filter(
    (s) => s.sessionType === "standalone",
  );

  return (
    <select
      value={selectedSessionId || ""}
      onChange={(e) => onSessionChange(e.target.value)}
      style={{
        padding: "5px 10px",
        fontSize: "12px",
        fontWeight: 500,
        background: "var(--bg-tertiary)",
        color: "var(--text-primary)",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius-sm)",
        cursor: "pointer",
        outline: "none",
      }}
    >
      {/* Teams group */}
      {teamSessions.length > 0 && (
        <optgroup
          label={`Teams (${teamSessions.length})`}
          style={{
            fontWeight: 700,
            textTransform: "uppercase",
            fontSize: "11px",
          }}
        >
          {teamSessions.map((session) => (
            <option key={session.sessionId} value={session.sessionId}>
              {session.teamName} ({session.events.length} events)
            </option>
          ))}
        </optgroup>
      )}

      {/* Standalone agents group */}
      {standaloneSessions.length > 0 && (
        <optgroup
          label={`Standalone Agents (${standaloneSessions.length})`}
          style={{
            fontWeight: 700,
            textTransform: "uppercase",
            fontSize: "11px",
          }}
        >
          {standaloneSessions.map((session) => (
            <option key={session.sessionId} value={session.sessionId}>
              {session.agentName || session.sessionId.slice(0, 8)} (
              {session.events.length} events)
            </option>
          ))}
        </optgroup>
      )}

      {/* Empty state */}
      {teamSessions.length === 0 && standaloneSessions.length === 0 && (
        <option disabled>No sessions yet</option>
      )}
    </select>
  );
}
