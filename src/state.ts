import type { MonitorEvent, SessionState } from "./types/events.ts";

const sessions = new Map<string, SessionState>();

// Configurable team directory prefix via env var
const TEAM_DIR_PREFIX =
  process.env.TEAM_DIR_PREFIX || `${process.env.HOME || "~"}/.claude/teams/`;

function detectSessionType(projectDir: string): "team" | "standalone" {
  if (!projectDir) return "standalone";
  return projectDir.startsWith(TEAM_DIR_PREFIX) ? "team" : "standalone";
}

function extractAgentName(event: MonitorEvent): string | undefined {
  if (event.type === "agent_lifecycle") {
    return event.agentName;
  }
  if (event.type === "tool_use") {
    return event.agentName;
  }
  return undefined;
}

export function addEvent(sessionId: string, event: MonitorEvent): void {
  let session = sessions.get(sessionId);

  if (!session) {
    // Create session on first event
    const projectDir = event.type === "session_start" ? event.projectDir : "";
    const sessionType = detectSessionType(projectDir);
    const teamName =
      event.type === "session_start" ? event.teamName : "unknown";
    const agentName =
      sessionType === "standalone" ? extractAgentName(event) : undefined;

    session = {
      sessionId,
      teamName,
      projectDir,
      events: [],
      startTime: event.timestamp,
      sessionType,
      agentName,
    };
    sessions.set(sessionId, session);
  }

  // Update agentName for standalone sessions if not yet set
  if (session.sessionType === "standalone" && !session.agentName) {
    const agentName = extractAgentName(event);
    if (agentName) {
      session.agentName = agentName;
    }
  }

  session.events.push(event);
}

export function getSession(sessionId: string): SessionState | undefined {
  return sessions.get(sessionId);
}

export function listSessions(): SessionState[] {
  return Array.from(sessions.values());
}

// For testing only
export function resetSessions(): void {
  sessions.clear();
}
