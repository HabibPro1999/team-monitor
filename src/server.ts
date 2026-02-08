import { join } from "node:path";
import { addEvent } from "./state.ts";
import { getSession, listSessions } from "./state.ts";
import { EventType, type MonitorEvent } from "./types/events.ts";
import type { ServerWebSocket } from "bun";
import indexHtml from "../frontend/index.html";

const PORT = parseInt(process.env.MONITOR_PORT || "7654", 10);
const startTime = Date.now();

// Track WebSocket clients
const wsClients = new Set<ServerWebSocket>();

// Track session_id -> agent_name for resolving "unknown" agent names
const sessionAgentMap = new Map<string, string>();

function resolveAgentName(
  sessionId: string,
  agentName: string | undefined,
): string {
  const name = agentName && agentName !== "unknown" ? agentName : undefined;
  if (name) {
    sessionAgentMap.set(sessionId, name);
    return name;
  }
  return sessionAgentMap.get(sessionId) || "unknown";
}

function broadcastEvent(event: MonitorEvent) {
  const message = JSON.stringify(event);
  for (const ws of wsClients) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(message);
    }
  }
}

interface EventPayload {
  hookEventName: string;
  sessionId: string;
  timestamp: string;
  toolName?: string;
  toolInput?: Record<string, unknown>;
  agentName?: string;
  agentType?: string;
}

// Write port to shared file for hooks to discover
const portFile = join(process.env.HOME || "~", ".claude/team-monitor-port");
await Bun.write(portFile, String(PORT));

// Start server with Bun.serve() using routes
const server = Bun.serve({
  port: PORT,
  hostname: "127.0.0.1",

  routes: {
    // Frontend HTML (Bun bundles React automatically)
    "/": indexHtml,

    // Health check endpoint
    "/health": {
      GET() {
        return Response.json({
          status: "ok",
          uptime: Math.floor((Date.now() - startTime) / 1000),
        });
      },
    },

    // List all sessions
    "/sessions": {
      GET() {
        const sessions = listSessions();
        return Response.json({
          sessions: sessions.map((s) => ({
            sessionId: s.sessionId,
            teamName: s.teamName,
            projectDir: s.projectDir,
            startTime: s.startTime,
            eventCount: s.events.length,
          })),
        });
      },
    },

    // Get events for a specific session
    "/sessions/:id/events": {
      GET(req) {
        const sessionId = req.params.id;
        if (!sessionId) {
          return Response.json(
            { error: "Invalid session ID" },
            { status: 400 },
          );
        }
        const session = getSession(sessionId);
        if (!session) {
          return Response.json({ error: "Session not found" }, { status: 404 });
        }

        let events = session.events;
        const url = new URL(req.url);
        const since = url.searchParams.get("since");
        if (since) {
          events = events.filter((e) => e.timestamp > since);
        }

        return Response.json({ events });
      },
    },

    // POST /events - receive events from hooks
    "/events": {
      async POST(req) {
        let payload: EventPayload;
        try {
          payload = (await req.json()) as EventPayload;
        } catch (error) {
          return Response.json({ error: "Invalid JSON body" }, { status: 400 });
        }

        // Validate required fields
        if (
          !payload.sessionId ||
          !payload.timestamp ||
          !payload.hookEventName
        ) {
          return Response.json(
            {
              error:
                "Missing required fields: sessionId, timestamp, hookEventName",
            },
            { status: 400 },
          );
        }

        let event: MonitorEvent | null = null;

        // Transform hookEventName to MonitorEvent
        const hookName = payload.hookEventName;

        if (hookName === "SessionStart") {
          // Register agent name from SessionStart for future lookups
          resolveAgentName(payload.sessionId, payload.agentName);
          event = {
            type: EventType.SESSION_START,
            sessionId: payload.sessionId,
            teamName: (payload.toolInput?.teamName as string) || "unknown",
            projectDir: (payload.toolInput?.projectDir as string) || "",
            timestamp: payload.timestamp,
          };
        } else if (
          hookName === "SubagentStart" ||
          hookName === "SubagentStop" ||
          hookName === "TeammateIdle"
        ) {
          const eventType =
            hookName === "SubagentStart"
              ? "start"
              : hookName === "SubagentStop"
                ? "stop"
                : "idle";
          event = {
            type: EventType.AGENT_LIFECYCLE,
            sessionId: payload.sessionId,
            agentName: resolveAgentName(payload.sessionId, payload.agentName),
            agentType: payload.agentType || "unknown",
            event: eventType,
            timestamp: payload.timestamp,
          };
        } else if (hookName === "PreToolUse" || hookName === "PostToolUse") {
          const toolName = payload.toolName;
          if (!toolName) {
            return Response.json(
              { error: "toolName required for tool events" },
              { status: 400 },
            );
          }

          // Special handling for SendMessage tool (only on PreToolUse to avoid duplicates)
          if (toolName === "SendMessage") {
            if (hookName === "PostToolUse") {
              return Response.json({ ok: true }, { status: 201 });
            }
            const input = payload.toolInput || {};
            event = {
              type: EventType.MESSAGE,
              sessionId: payload.sessionId,
              from: resolveAgentName(payload.sessionId, payload.agentName),
              to: (input.recipient as string | null) || null,
              content: (input.content as string) || "",
              summary: (input.summary as string) || "",
              timestamp: payload.timestamp,
            };
          }
          // Handle TaskCreate/TaskUpdate (only on PreToolUse to avoid duplicates)
          else if (toolName === "TaskCreate" || toolName === "TaskUpdate") {
            if (hookName === "PostToolUse") {
              return Response.json({ ok: true }, { status: 201 });
            }
            const input = payload.toolInput || {};
            event = {
              type: EventType.TASK_UPDATE,
              sessionId: payload.sessionId,
              taskId:
                (input.taskId as string) ||
                (input.task_id as string) ||
                "unknown",
              subject:
                (input.subject as string) || (input.title as string) || "",
              owner:
                (input.owner as string | null) ||
                (input.assignee as string | null) ||
                null,
              status:
                (input.status as "pending" | "in_progress" | "completed") ||
                "pending",
              blocks: (input.blocks as string[]) || [],
              blockedBy:
                (input.blockedBy as string[]) ||
                (input.blocked_by as string[]) ||
                [],
              timestamp: payload.timestamp,
            };
          }
          // Generic tool use event
          else {
            event = {
              type: EventType.TOOL_USE,
              sessionId: payload.sessionId,
              agentName: resolveAgentName(payload.sessionId, payload.agentName),
              toolName,
              toolInput: payload.toolInput || {},
              timestamp: payload.timestamp,
              status: hookName === "PreToolUse" ? "pre" : "post",
            };
          }
        } else {
          return Response.json(
            { error: `Unknown hookEventName: ${hookName}` },
            { status: 400 },
          );
        }

        if (event) {
          addEvent(payload.sessionId, event);
          broadcastEvent(event);
        }

        return Response.json({ ok: true }, { status: 201 });
      },
    },

    // WebSocket upgrade
    "/ws": {
      GET(req, server) {
        const upgraded = server.upgrade(req);
        if (!upgraded) {
          return new Response("WebSocket upgrade failed", { status: 400 });
        }
        return undefined;
      },
    },
  },

  websocket: {
    open(ws) {
      wsClients.add(ws);
      console.log("WebSocket client connected");
    },
    close(ws) {
      wsClients.delete(ws);
      console.log("WebSocket client disconnected");
    },
    message(ws, message) {
      // Echo messages if needed (currently frontend only receives, doesn't send)
    },
  },
});

console.log(`Team Monitor Dashboard running at http://localhost:${PORT}`);
console.log(`WebSocket endpoint: ws://localhost:${PORT}/ws`);
console.log(`Port file written to: ${portFile}`);
