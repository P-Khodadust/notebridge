import { randomUUID } from "node:crypto";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { createMcpHandler } from "@modelcontextprotocol/server";
import { db } from "@/lib/db";
import { MCP_URL } from "@/lib/env";
import { SCOPES } from "@/mcp/scopes";
import { buildServer } from "@/mcp/server";

const handler = createMcpHandler(buildServer);

export async function createUser() {
  const id = randomUUID();
  return db.user.create({ data: { id, name: "Test User", email: `${id}@example.com` } });
}

/** Connects an MCP client straight to the server, as if this user had approved these scopes. */
export async function connectAs(userId: string, scopes: string[] = Object.keys(SCOPES)) {
  const clientId = randomUUID();
  await db.oauthClient.create({ data: { id: clientId, clientId, name: "Test Client" } });

  const client = new Client({ name: "test-client", version: "1.0.0" });
  await client.connect(
    new StreamableHTTPClientTransport(new URL(MCP_URL), {
      fetch: (input, init) =>
        handler.fetch(new Request(input, init), {
          authInfo: {
            token: "test",
            clientId,
            scopes,
            resource: new URL(MCP_URL),
            extra: { userId },
          },
        }),
    }),
  );

  return {
    client,
    clientId,
    /** Calls a tool that should work and returns its structured result. */
    async call(name: string, args: Record<string, unknown> = {}) {
      const result = await client.callTool({ name, arguments: args });
      if (result.isError) throw new Error(errorText(result));
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- each test asserts the shape it needs
      return result.structuredContent as any;
    },
    /** Calls a tool that should fail and returns the message the model would read. */
    async callError(name: string, args: Record<string, unknown> = {}) {
      const result = await client.callTool({ name, arguments: args });
      if (!result.isError) throw new Error(`${name} unexpectedly succeeded`);
      return errorText(result);
    },
  };
}

function errorText(result: Awaited<ReturnType<Client["callTool"]>>) {
  return result.content.map((block) => (block.type === "text" ? block.text : "")).join("\n");
}
