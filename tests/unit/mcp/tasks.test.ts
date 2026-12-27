import { beforeEach, describe, expect, it } from "vitest";
import { connectAs, createUser } from "../../support/mcp-session";

let session: Awaited<ReturnType<typeof connectAs>>;
beforeEach(async () => {
  session = await connectAs((await createUser()).id);
});

describe("create_task", () => {
  it("saves a task with a due day", async () => {
    const task = await session.call("create_task", { title: "Send invoice", due: "2026-03-31" });
    expect(task).toMatchObject({ title: "Send invoice", due: "2026-03-31", status: "open" });
  });

  it("saves a task without a deadline", async () => {
    expect((await session.call("create_task", { title: "Someday" })).due).toBeUndefined();
  });

  it.each(["next Friday", "2026-02-30"])("explains the date format for %s", async (due) => {
    expect(await session.callError("create_task", { title: "x", due })).toContain("YYYY-MM-DD");
  });
});

describe("list_tasks", () => {
  beforeEach(async () => {
    await session.call("create_task", { title: "Undated" });
    await session.call("create_task", { title: "Later", due: "2026-04-10" });
    await session.call("create_task", { title: "Sooner", due: "2026-04-05" });
    const { id } = await session.call("create_task", { title: "Done", due: "2026-04-01" });
    await session.call("complete_task", { id });
  });

  it.each([
    ["open tasks by default, soonest first", {}, ["Sooner", "Later", "Undated"]],
    ["completed tasks", { status: "completed" }, ["Done"]],
    ["all tasks", { status: "all" }, ["Done", "Sooner", "Later", "Undated"]],
    ["tasks before a day, not on it", { due_before: "2026-04-10" }, ["Sooner"]],
  ])("lists %s", async (_, args, expected) => {
    const { tasks, total } = await session.call("list_tasks", args);
    expect(tasks.map((task: { title: string }) => task.title)).toEqual(expected);
    expect(total).toBe(expected.length);
  });

  it("only lists the user's own tasks", async () => {
    const stranger = await connectAs((await createUser()).id);
    expect(await stranger.call("list_tasks", { status: "all" })).toEqual({ total: 0, tasks: [] });
  });
});

describe("complete_task", () => {
  it("completes a task, and doing it again changes nothing", async () => {
    const { id } = await session.call("create_task", { title: "Call Sam" });
    const first = await session.call("complete_task", { id });
    expect(first).toMatchObject({ status: "completed", completed_at: expect.any(String) });
    expect(await session.call("complete_task", { id })).toEqual(first);
  });

  it("can't complete another user's task", async () => {
    const { id } = await session.call("create_task", { title: "Call Sam" });
    const stranger = await connectAs((await createUser()).id);
    expect(await stranger.callError("complete_task", { id })).toBe(
      `There is no task with id "${id}". Use list_tasks to find it.`,
    );
    expect((await session.call("list_tasks")).total).toBe(1);
  });
});
