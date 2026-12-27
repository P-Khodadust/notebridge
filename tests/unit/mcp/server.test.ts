import { afterEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db";
import { SCOPES } from "@/mcp/scopes";
import { RATE_LIMIT } from "@/server/audit";
import * as notes from "@/server/notes";
import { connectAs, createUser } from "../../support/mcp-session";

afterEach(() => vi.restoreAllMocks());

const TOOL_SCOPES = {
  search_notes: "notes:read",
  get_note: "notes:read",
  create_note: "notes:write",
  update_note: "notes:write",
  list_tasks: "tasks:read",
  create_task: "tasks:write",
  complete_task: "tasks:write",
};

describe("scopes", () => {
  it("documents every tool with a description, schemas and the scope it needs", async () => {
    const { client } = await connectAs((await createUser()).id);
    const { tools } = await client.listTools();

    const scopes = tools.map(({ name, _meta }) => [
      name,
      (_meta?.securitySchemes as { scopes: string[] }[])[0]!.scopes[0],
    ]);
    expect(Object.fromEntries(scopes)).toEqual(TOOL_SCOPES);
    for (const tool of tools) {
      expect(tool.description, tool.name).toBeTruthy();
      expect(tool.outputSchema, tool.name).toBeDefined();
      expect(tool.annotations?.readOnlyHint, tool.name).toBe(
        TOOL_SCOPES[tool.name as keyof typeof TOOL_SCOPES].endsWith(":read"),
      );
      // Some clients reject the shorthand type: ["string", "null"], which zod's nullable() produces.
      expect(JSON.stringify(tool), tool.name).not.toContain('"type":[');
    }
  });

  it.each(Object.entries(TOOL_SCOPES))("%s is refused without %s", async (name, scope) => {
    const { id: userId } = await createUser();
    const others = Object.keys(SCOPES).filter((other) => other !== scope);
    const { client } = await connectAs(userId, others);

    await expect(client.callTool({ name, arguments: {} })).rejects.toThrow();

    expect(await db.auditLog.count({ where: { userId } })).toBe(0);
  });

  it("hides notes from the resource list without notes:read", async () => {
    const { id } = await createUser();
    await (await connectAs(id)).call("create_note", { title: "Private", body: "" });
    const { client } = await connectAs(id, ["tasks:read"]);
    expect((await client.listResources()).resources).toEqual([]);
  });
});

describe("audit log", () => {
  it("records who did what, and whether it worked", async () => {
    const { id: userId } = await createUser();
    const { call, callError, clientId } = await connectAs(userId);

    await call("create_task", { title: "Call Sam" });
    await callError("get_note", { id: "nope" });

    const log = await db.auditLog.findMany({ where: { userId }, orderBy: { id: "asc" } });
    expect(log).toMatchObject([
      { clientId, action: "create_task", succeeded: true },
      { clientId, action: "get_note", succeeded: false },
    ]);
  });
});

describe("rate limit", () => {
  it("stops a user's apps at the limit and says how long to wait", async () => {
    const { id: userId } = await createUser();
    const { call, callError, clientId } = await connectAs(userId);
    const entry = { userId, clientId, action: "list_tasks" };
    await db.auditLog.createMany({ data: Array(RATE_LIMIT - 1).fill(entry) });

    await call("list_tasks");
    expect(await callError("list_tasks")).toMatch(/^Rate limit reached.*Wait \d+ seconds/);

    const other = await connectAs((await createUser()).id);
    await expect(other.call("list_tasks")).resolves.toBeDefined();
  });

  it("forgets calls older than a minute", async () => {
    const { id: userId } = await createUser();
    const { call, clientId } = await connectAs(userId);
    const createdAt = new Date(Date.now() - 61_000);
    const entry = { userId, clientId, action: "list_tasks", createdAt };
    await db.auditLog.createMany({ data: Array(RATE_LIMIT).fill(entry) });

    await expect(call("list_tasks")).resolves.toBeDefined();
  });
});

it("never shows internal errors to the app", async () => {
  vi.spyOn(notes, "getNote").mockRejectedValue(new Error("password=hunter2"));
  vi.spyOn(console, "error").mockImplementation(() => {});
  const { client, callError } = await connectAs((await createUser()).id);

  expect(await callError("get_note", { id: "x" })).toContain("NoteBridge had an internal error");
  await expect(client.readResource({ uri: "notes://x" })).rejects.toThrow(/internal error/);
});

describe("notes://{id}", () => {
  it("lists and reads notes as Markdown", async () => {
    const { client, call } = await connectAs((await createUser()).id);
    const { id } = await call("create_note", { title: "Plan", body: "Ship it" });

    expect((await client.listResources()).resources).toMatchObject([
      { uri: `notes://${id}`, name: "Plan" },
    ]);
    const { contents } = await client.readResource({ uri: `notes://${id}` });
    expect(contents).toEqual([
      { uri: `notes://${id}`, mimeType: "text/markdown", text: "# Plan\n\nShip it" },
    ]);
  });

  it("reports a missing note", async () => {
    const { client } = await connectAs((await createUser()).id);
    await expect(client.readResource({ uri: "notes://nope" })).rejects.toThrow(/no note with id/);
  });
});

describe("weekly_review", () => {
  const promptText = async (session: Awaited<ReturnType<typeof connectAs>>) => {
    const { messages } = await session.client.getPrompt({ name: "weekly_review" });
    const { content } = messages[0]!;
    return content.type === "text" ? content.text : "";
  };

  it("includes tasks completed in the last 7 days and nothing else", async () => {
    const { id: userId } = await createUser();
    const session = await connectAs(userId);
    const { id } = await session.call("create_task", { title: "Fresh win" });
    await session.call("complete_task", { id });
    await session.call("create_task", { title: "Still open" });
    const completedAt = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000);
    await db.task.create({ data: { userId, title: "Old win", completedAt } });

    const text = await promptText(session);

    expect(text).toContain("Fresh win");
    expect(text).not.toMatch(/Still open|Old win/);
  });

  it("handles a week without completed tasks", async () => {
    expect(await promptText(await connectAs((await createUser()).id))).toContain(
      "I completed no tasks",
    );
  });
});
