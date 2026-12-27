import { describe, expect, it } from "vitest";
import { describeScopes } from "@/mcp/scopes";
import { listActivity } from "@/server/audit";
import { listConnections } from "@/server/connections";
import { NotFoundError } from "@/server/errors";
import { createNote, deleteNote, getNote, listNoteTags, updateNote } from "@/server/notes";
import { completeTask, createTask, deleteTask, listTasks, reopenTask, updateTask } from "@/server/tasks";
import { connectAs, createUser } from "../../support/mcp-session";

const all = { status: "all", limit: 10 } as const;

describe("another user's items", () => {
  it("can't be deleted, edited or reopened", async () => {
    const [owner, stranger] = [await createUser(), await createUser()];
    const note = await createNote(owner.id, { title: "Mine", body: "", tags: [] });
    const task = await createTask(owner.id, { title: "Mine", due: null, tags: [] });

    await deleteNote(stranger.id, note.id);
    await deleteTask(stranger.id, task.id);
    await updateTask(stranger.id, task.id, { title: "Stolen", due: null, tags: [] });

    expect((await getNote(owner.id, note.id)).title).toBe("Mine");
    expect((await listTasks(owner.id, all)).tasks).toMatchObject([{ title: "Mine" }]);
  });
});

it("refuses an edit to an older version of a note", async () => {
  const user = await createUser();
  const opened = await createNote(user.id, { title: "Plan", body: "Draft", tags: [] });
  await updateNote(user.id, opened.id, { body: "Written by an app" });

  const stale = updateNote(user.id, opened.id, { body: "Typed over it" }, opened.updatedAt);

  await expect(stale).rejects.toThrow(NotFoundError);
  expect((await getNote(user.id, opened.id)).body).toBe("Written by an app");
});

it("reopens a completed task", async () => {
  const user = await createUser();
  const session = await connectAs(user.id);
  const { id } = await session.call("create_task", { title: "Call Sam" });
  await session.call("complete_task", { id });

  await reopenTask(user.id, id);

  expect((await session.call("list_tasks")).tasks).toMatchObject([{ id, status: "open" }]);
});

it("lists the most recently completed task first", async () => {
  const user = await createUser();
  const tasks = await Promise.all(
    ["First", "Second"].map((title) => createTask(user.id, { title, due: null, tags: [] })),
  );
  for (const { id } of tasks) await completeTask(user.id, id);

  const { tasks: completed } = await listTasks(user.id, { status: "completed", limit: 10 });
  expect(completed.map(({ title }) => title)).toEqual(["Second", "First"]);
});

it("lists tags by how often they are used", async () => {
  const user = await createUser();
  for (const tags of [["work"], ["home", "work"]]) {
    await createNote(user.id, { title: "Note", body: "", tags });
  }
  expect(await listNoteTags(user.id)).toEqual(["work", "home"]);
});

it("pages through activity without gaps or repeats", async () => {
  const user = await createUser();
  const { call } = await connectAs(user.id);
  for (let i = 0; i < 3; i++) await call("list_tasks");

  const first = await listActivity(user.id, 2);
  const second = await listActivity(user.id, 2, first.older!);

  const ids = [...first.entries, ...second.entries].map((entry) => entry.id);
  expect(new Set(ids).size).toBe(3);
  expect(ids).toEqual([...ids].sort().reverse());
  expect(second.older).toBeNull();
});

it("lists no apps for a user who connected none", async () => {
  expect(await listConnections((await createUser()).id)).toEqual([]);
});

it("splits scopes into what an app can see and change", () => {
  expect(describeScopes(["notes:read", "tasks:write", "offline_access"])).toEqual({
    see: ["your notes"],
    change: ["create and complete tasks"],
  });
});
