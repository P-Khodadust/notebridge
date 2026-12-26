import type { McpServer } from "@modelcontextprotocol/server";
import { needsScope } from "@/mcp/scopes";
import { audited, type Caller } from "@/server/audit";
import { formatDay, listCompletedSince } from "@/server/tasks";

const WEEK = 7 * 24 * 60 * 60 * 1000;

export function registerWeeklyReview(server: McpServer, caller: Caller) {
  server.registerPrompt(
    "weekly_review",
    {
      title: "Weekly review",
      description: "Summarize the tasks completed in the last 7 days",
      scopeChallenge: needsScope("tasks:read").scopeChallenge,
    },
    async () => {
      const since = new Date(Date.now() - WEEK);
      const tasks = await audited(caller, "weekly_review", () =>
        listCompletedSince(caller.userId, since),
      );
      const list = tasks
        .map(({ title, tags, completedAt }) => {
          const labels = tags.length > 0 ? ` (${tags.join(", ")})` : "";
          return `- ${formatDay(completedAt)}: ${title}${labels}`;
        })
        .join("\n");

      const text =
        tasks.length > 0
          ? `Here are the tasks I completed in the last 7 days:\n\n${list}\n\nWrite my weekly review. Group related work under short headings, point out the most important results, and end with one suggestion for next week. Use only the tasks above.`
          : "I completed no tasks in the last 7 days. Tell me so in one sentence, then use list_tasks to show what is still open and help me choose where to start.";
      return { messages: [{ role: "user", content: { type: "text", text } }] };
    },
  );
}
