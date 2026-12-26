import { McpServer } from "@modelcontextprotocol/server";

/** Builds the server for one request. */
export function buildServer() {
  return new McpServer({ name: "notebridge", title: "NoteBridge", version: "1.0.0" });
}
