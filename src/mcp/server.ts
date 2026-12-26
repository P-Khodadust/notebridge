import { type AuthInfo, McpServer } from "@modelcontextprotocol/server";
import { registerWeeklyReview } from "@/mcp/prompts";
import { registerNoteResource } from "@/mcp/resources";
import { registerNoteTools } from "@/mcp/tools/notes";
import { registerTaskTools } from "@/mcp/tools/tasks";

/** Builds the server for one request, bound to the user and app the access token was issued to. */
export function buildServer({ authInfo }: { authInfo?: AuthInfo }) {
  const userId = authInfo?.extra?.userId;
  if (!authInfo || typeof userId !== "string")
    throw new Error("The MCP server needs a signed-in user");
  const caller = { userId, clientId: authInfo.clientId };

  const server = new McpServer(
    { name: "notebridge", title: "NoteBridge", version: "1.0.0" },
    {
      instructions:
        "NoteBridge holds the user's personal notes and tasks. Dates are calendar days (YYYY-MM-DD) without a time.",
    },
  );
  registerNoteTools(server, caller);
  registerTaskTools(server, caller);
  registerNoteResource(server, caller, authInfo.scopes);
  registerWeeklyReview(server, caller);
  return server;
}
