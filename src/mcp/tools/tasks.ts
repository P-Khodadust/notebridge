import type { McpServer } from "@modelcontextprotocol/server";
import * as z from "zod";
import type { Task } from "@/generated/prisma/client";
import { needsScope } from "@/mcp/scopes";
import { audited, type Caller } from "@/server/audit";
import { day, id } from "@/server/fields";
import {
  completeTask,
  createTask,
  formatDay,
  listTasks,
  taskInput,
  taskStatus,
} from "@/server/tasks";

const taskOutput = z.object({
  id: z.string(),
  title: z.string(),
  status: z.enum(["open", "completed"]),
  due: z.string().nullable(),
  tags: z.array(z.string()),
  completed_at: z.string().nullable(),
});

const present = (task: Task) => ({
  id: task.id,
  title: task.title,
  status: task.completedAt ? ("completed" as const) : ("open" as const),
  due: formatDay(task.due),
  tags: task.tags,
  completed_at: task.completedAt?.toISOString() ?? null,
});

export function registerTaskTools(server: McpServer, caller: Caller) {
  server.registerTool(
    "list_tasks",
    {
      title: "List tasks",
      description:
        "List the user's tasks, soonest due date first and undated tasks last. Returns up to 50; `total` says how many matched. Shows open tasks unless you set status.",
      inputSchema: z.object({
        status: taskStatus.default("open").describe("Which tasks to include"),
        due_before: day
          .optional()
          .describe(
            "Only tasks due before this day (YYYY-MM-DD), not including it, and including overdue ones. For tasks due by Sunday, pass Monday's date.",
          ),
      }),
      outputSchema: z.object({ total: z.number(), tasks: z.array(taskOutput) }),
      annotations: { readOnlyHint: true, openWorldHint: false },
      ...needsScope("tasks:read"),
    },
    async ({ status, due_before }) => ({
      structuredContent: await audited(caller, "list_tasks", async () => {
        const { total, tasks } = await listTasks(caller.userId, { status, dueBefore: due_before,
          limit: 50 });
        return { total, tasks: tasks.map(present) };
      }),
    }),
  );

  server.registerTool(
    "create_task",
    {
      title: "Create a task",
      description: "Add a task to the user's list. Returns the saved task with its id.",
      inputSchema: z.object({
        title: taskInput.shape.title.describe("What needs doing, up to 200 characters"),
        due: day.optional().describe("Due day as YYYY-MM-DD. Leave out if there is no deadline."),
      }),
      outputSchema: taskOutput,
      annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
      ...needsScope("tasks:write"),
    },
    async ({ title, due }) => ({
      structuredContent: await audited(caller, "create_task", async () =>
        present(await createTask(caller.userId, { title, due: due ?? null, tags: [] })),
      ),
    }),
  );

  server.registerTool(
    "complete_task",
    {
      title: "Complete a task",
      description:
        "Mark a task as done. Get the id from list_tasks. Completing a finished task again changes nothing.",
      inputSchema: z.object({ id: id.describe("The task's id") }),
      outputSchema: taskOutput,
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
      ...needsScope("tasks:write"),
    },
    async ({ id }) => ({
      structuredContent: await audited(caller, "complete_task", async () =>
        present(await completeTask(caller.userId, id)),
      ),
    }),
  );
}
