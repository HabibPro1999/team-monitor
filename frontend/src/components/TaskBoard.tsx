import type { MonitorEvent } from "../../../src/types/events";
import { getAgentColor, getAgentInitials } from "../utils";

interface TaskBoardProps {
  events: MonitorEvent[];
}

interface Task {
  id: string;
  subject: string;
  owner: string | null;
  status: "pending" | "in_progress" | "completed";
  blockedBy: string[];
}

const COLUMNS = [
  { key: "pending" as const, label: "To Do", color: "var(--accent-yellow)" },
  {
    key: "in_progress" as const,
    label: "In Progress",
    color: "var(--accent-blue)",
  },
  { key: "completed" as const, label: "Done", color: "var(--accent-green)" },
];

export function TaskBoard({ events }: TaskBoardProps) {
  const tasks = new Map<string, Task>();

  for (const event of events) {
    if (event.type === "task_update") {
      tasks.set(event.taskId, {
        id: event.taskId,
        subject: event.subject || "",
        owner: event.owner || null,
        status: event.status,
        blockedBy: event.blockedBy || [],
      });
    }
  }

  const tasksByStatus = {
    pending: [] as Task[],
    in_progress: [] as Task[],
    completed: [] as Task[],
  };
  for (const task of tasks.values()) {
    tasksByStatus[task.status]?.push(task);
  }

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        background: "var(--bg-secondary)",
        borderLeft: "1px solid var(--border)",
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
          Tasks ({tasks.size})
        </h2>
      </div>

      <div
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "8px 12px",
        }}
      >
        {tasks.size === 0 && (
          <div
            style={{
              padding: "24px 16px",
              textAlign: "center",
              color: "var(--text-muted)",
              fontSize: "13px",
            }}
          >
            No tasks yet
          </div>
        )}

        {COLUMNS.map((col) => {
          const colTasks = tasksByStatus[col.key];
          if (colTasks.length === 0 && tasks.size === 0) return null;

          return (
            <div key={col.key} style={{ marginBottom: "16px" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  marginBottom: "8px",
                  padding: "0 4px",
                }}
              >
                <div
                  style={{
                    width: "8px",
                    height: "8px",
                    borderRadius: "50%",
                    background: col.color,
                  }}
                />
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: 600,
                    color: "var(--text-muted)",
                    textTransform: "uppercase",
                    letterSpacing: "0.03em",
                  }}
                >
                  {col.label}
                </span>
                <span
                  style={{
                    fontSize: "11px",
                    color: "var(--text-muted)",
                    background: "var(--bg-tertiary)",
                    padding: "0 6px",
                    borderRadius: "10px",
                    lineHeight: "18px",
                  }}
                >
                  {colTasks.length}
                </span>
              </div>

              {colTasks.length === 0 && (
                <div
                  style={{
                    padding: "12px",
                    border: "1px dashed var(--border)",
                    borderRadius: "var(--radius-sm)",
                    textAlign: "center",
                    fontSize: "11px",
                    color: "var(--text-muted)",
                  }}
                >
                  Empty
                </div>
              )}

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "6px",
                }}
              >
                {colTasks.map((task) => {
                  const ownerColor = task.owner
                    ? getAgentColor(task.owner)
                    : "var(--text-muted)";

                  return (
                    <div
                      key={task.id}
                      style={{
                        padding: "10px 12px",
                        background: "var(--bg-card)",
                        border: "1px solid var(--border)",
                        borderRadius: "var(--radius-sm)",
                        boxShadow: "var(--shadow)",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          marginBottom: "6px",
                        }}
                      >
                        <span
                          style={{
                            fontSize: "11px",
                            fontWeight: 600,
                            color: "var(--text-muted)",
                          }}
                        >
                          #{task.id}
                        </span>
                        {task.owner && (
                          <div
                            style={{
                              width: "22px",
                              height: "22px",
                              borderRadius: "var(--radius-sm)",
                              background: `${ownerColor}20`,
                              color: ownerColor,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontSize: "9px",
                              fontWeight: 700,
                            }}
                            title={task.owner}
                          >
                            {getAgentInitials(task.owner)}
                          </div>
                        )}
                      </div>
                      <div
                        style={{
                          fontSize: "12px",
                          color: "var(--text-primary)",
                          lineHeight: 1.4,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                        }}
                      >
                        {task.subject}
                      </div>
                      {task.blockedBy.length > 0 && (
                        <div
                          style={{
                            marginTop: "6px",
                            fontSize: "10px",
                            color: "var(--accent-red)",
                            display: "flex",
                            alignItems: "center",
                            gap: "4px",
                          }}
                        >
                          Blocked by #{task.blockedBy.join(", #")}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
