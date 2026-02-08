import { test, expect, beforeEach } from "bun:test";
import { addEvent, getSession, resetSessions } from "./state.ts";
import { EventType, type SessionStartEvent } from "./types/events.ts";

// Reset state between tests
beforeEach(() => {
  resetSessions();
});

test("team session: projectDir starts with team path", () => {
  const event: SessionStartEvent = {
    type: EventType.SESSION_START,
    sessionId: "test-team-session",
    teamName: "Alpha Team",
    projectDir: `${process.env.HOME || "~"}/.claude/teams/alpha`,
    timestamp: new Date().toISOString(),
  };

  addEvent(event.sessionId, event);
  const session = getSession(event.sessionId);

  expect(session).toBeDefined();
  expect(session?.sessionType).toBe("team");
  expect(session?.teamName).toBe("Alpha Team");
  expect(session?.agentName).toBeUndefined(); // Teams don't have agentName
});

test("standalone session: projectDir does not start with team path", () => {
  const event: SessionStartEvent = {
    type: EventType.SESSION_START,
    sessionId: "test-standalone-session",
    teamName: "unknown",
    projectDir: `${process.env.HOME || "~"}/projects/my-app`,
    timestamp: new Date().toISOString(),
  };

  addEvent(event.sessionId, event);
  const session = getSession(event.sessionId);

  expect(session).toBeDefined();
  expect(session?.sessionType).toBe("standalone");
});

test("standalone session: empty projectDir defaults to standalone", () => {
  const event: SessionStartEvent = {
    type: EventType.SESSION_START,
    sessionId: "test-empty-projectdir",
    teamName: "unknown",
    projectDir: "",
    timestamp: new Date().toISOString(),
  };

  addEvent(event.sessionId, event);
  const session = getSession(event.sessionId);

  expect(session).toBeDefined();
  expect(session?.sessionType).toBe("standalone");
});

test("standalone session: agentName populated from agent_lifecycle event", () => {
  const sessionStartEvent: SessionStartEvent = {
    type: EventType.SESSION_START,
    sessionId: "test-agent-name",
    teamName: "unknown",
    projectDir: `${process.env.HOME || "~"}/projects/test`,
    timestamp: new Date().toISOString(),
  };

  addEvent(sessionStartEvent.sessionId, sessionStartEvent);

  // Add an agent lifecycle event with agentName
  const lifecycleEvent = {
    type: EventType.AGENT_LIFECYCLE as EventType.AGENT_LIFECYCLE,
    sessionId: "test-agent-name",
    agentName: "fixer",
    agentType: "fixer",
    event: "start" as const,
    timestamp: new Date().toISOString(),
  };

  addEvent(lifecycleEvent.sessionId, lifecycleEvent);

  const session = getSession(sessionStartEvent.sessionId);

  expect(session).toBeDefined();
  expect(session?.sessionType).toBe("standalone");
  expect(session?.agentName).toBe("fixer");
});

test("standalone session: agentName populated from tool_use event", () => {
  const sessionStartEvent: SessionStartEvent = {
    type: EventType.SESSION_START,
    sessionId: "test-tool-agent-name",
    teamName: "unknown",
    projectDir: `${process.env.HOME || "~"}/projects/test`,
    timestamp: new Date().toISOString(),
  };

  addEvent(sessionStartEvent.sessionId, sessionStartEvent);

  // Add a tool use event with agentName
  const toolUseEvent = {
    type: EventType.TOOL_USE as EventType.TOOL_USE,
    sessionId: "test-tool-agent-name",
    agentName: "researcher",
    toolName: "Grep",
    toolInput: { pattern: "test" },
    status: "pre" as const,
    timestamp: new Date().toISOString(),
  };

  addEvent(toolUseEvent.sessionId, toolUseEvent);

  const session = getSession(sessionStartEvent.sessionId);

  expect(session).toBeDefined();
  expect(session?.sessionType).toBe("standalone");
  expect(session?.agentName).toBe("researcher");
});

test("team session: agentName not populated even with agent events", () => {
  const event: SessionStartEvent = {
    type: EventType.SESSION_START,
    sessionId: "test-team-no-agent-name",
    teamName: "Beta Team",
    projectDir: `${process.env.HOME || "~"}/.claude/teams/beta`,
    timestamp: new Date().toISOString(),
  };

  addEvent(event.sessionId, event);

  // Add an agent lifecycle event
  const lifecycleEvent = {
    type: EventType.AGENT_LIFECYCLE as EventType.AGENT_LIFECYCLE,
    sessionId: "test-team-no-agent-name",
    agentName: "engineer",
    agentType: "engineer",
    event: "start" as const,
    timestamp: new Date().toISOString(),
  };

  addEvent(lifecycleEvent.sessionId, lifecycleEvent);

  const session = getSession(event.sessionId);

  expect(session).toBeDefined();
  expect(session?.sessionType).toBe("team");
  expect(session?.agentName).toBeUndefined(); // Teams don't track single agentName
});
