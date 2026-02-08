// src/types/events.ts

export enum EventType {
  TOOL_USE = "tool_use",
  MESSAGE = "message",
  TASK_UPDATE = "task_update",
  AGENT_LIFECYCLE = "agent_lifecycle",
  SESSION_START = "session_start",
}

export interface ToolUseEvent {
  type: EventType.TOOL_USE;
  sessionId: string;
  agentName: string;
  toolName: string;
  toolInput: Record<string, unknown>;
  timestamp: string;
  status: "pre" | "post" | "failure";
}

export interface MessageEvent {
  type: EventType.MESSAGE;
  sessionId: string;
  from: string;
  to: string | null; // null = broadcast
  content: string;
  summary: string;
  timestamp: string;
}

export interface TaskUpdateEvent {
  type: EventType.TASK_UPDATE;
  sessionId: string;
  taskId: string;
  subject: string;
  owner: string | null;
  status: "pending" | "in_progress" | "completed";
  blocks: string[];
  blockedBy: string[];
  timestamp: string;
}

export interface AgentLifecycleEvent {
  type: EventType.AGENT_LIFECYCLE;
  sessionId: string;
  agentName: string;
  agentType: string;
  event: "start" | "stop" | "idle";
  timestamp: string;
}

export interface SessionStartEvent {
  type: EventType.SESSION_START;
  sessionId: string;
  teamName: string;
  projectDir: string;
  timestamp: string;
}

export type MonitorEvent =
  | ToolUseEvent
  | MessageEvent
  | TaskUpdateEvent
  | AgentLifecycleEvent
  | SessionStartEvent;

// In-memory store
export interface SessionState {
  sessionId: string;
  teamName: string;
  projectDir: string;
  events: MonitorEvent[];
  startTime: string;
  sessionType: "team" | "standalone";
  agentName?: string; // For standalone agents only
}
