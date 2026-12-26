import { beforeEach, describe, expect, it } from "vitest";
import { connectAs, createUser } from "../../support/mcp-session";

let session: Awaited<ReturnType<typeof connectAs>>;
beforeEach(async () => {
  session = await connectAs((await createUser()).id);
});

const launchPlan = { title: "Launch plan", body: "Ship the beta on Friday", tags: ["work"] };

describe("create_note", () => {
  it("saves the note and returns it with an id", async () => {
    const note = await session.call("create_note", launchPlan);
    expect(note).toMatchObject({ ...launchPlan, id: expect.any(String) });
  });

  it("cleans up tags", async () => {
    const note = await session.call("create_note", {
      ...launchPlan,
      tags: ["Work ", "work", "Q3"],
    });
    expect(note.tags).toEqual(["work", "q3"]);
  });

  it("says which field is wrong", async () => {
    expect(await session.callError("create_note", { title: "  ", body: "" })).toContain(
      "Title can't be empty",
    );
  });
});

describe("get_note", () => {
  it("returns the full note", async () => {
    const { id } = await session.call("create_note", launchPlan);
    expect(await session.call("get_note", { id })).toMatchObject(launchPlan);
  });

  it("tells the model how to recover from a wrong id", async () => {
    expect(await session.callError("get_note", { id: "nope" })).toBe(
      'There is no note with id "nope". Use search_notes to find it.',
    );
  });

  it("doesn't reveal another user's note", async () => {
    const { id } = await session.call("create_note", launchPlan);
    const stranger = await connectAs((await createUser()).id);
    expect(await stranger.callError("get_note", { id })).toContain("There is no note");
  });
});

describe("search_notes", () => {
  beforeEach(async () => {
    await session.call("create_note", launchPlan);
    await session.call("create_note", {
      title: "Groceries",
      body: "Milk, 100% rye",
      tags: ["home"],
    });
  });

  const titles = async (args: Record<string, unknown>) =>
    (await session.call("search_notes", args)).notes.map((note: { title: string }) => note.title);

  it.each([
    ["words from the title and body in any order", { query: "friday LAUNCH" }, ["Launch plan"]],
    ["a tag as a word", { query: "home" }, ["Groceries"]],
    ["an exact tag", { query: "", tag: "work" }, ["Launch plan"]],
    ["special characters literally", { query: "100%" }, ["Groceries"]],
    ["nothing when one word is missing", { query: "launch milk" }, []],
    ["the latest notes for an empty query", { query: "" }, ["Groceries", "Launch plan"]],
  ])("finds %s", async (_, args, expected) => {
    expect(await titles(args)).toEqual(expected);
  });

  it("shows the matching part of a long note", async () => {
    await session.call("create_note", {
      title: "Long",
      body: `${"filler ".repeat(100)}needle ${"filler ".repeat(100)}`,
    });
    const { notes } = await session.call("search_notes", { query: "needle" });
    expect(notes[0].excerpt).toMatch(/^….*needle.*…$/);
    expect(notes[0]).not.toHaveProperty("body");
  });

  it("only searches the user's own notes", async () => {
    const stranger = await connectAs((await createUser()).id);
    expect(await stranger.call("search_notes", { query: "" })).toEqual({ total: 0, notes: [] });
  });
});

describe("update_note", () => {
  it("changes only the fields it is given", async () => {
    const { id } = await session.call("create_note", launchPlan);
    const updated = await session.call("update_note", { id, title: "New plan" });
    expect(updated).toMatchObject({ ...launchPlan, title: "New plan" });
  });

  it("can empty a note", async () => {
    const { id } = await session.call("create_note", launchPlan);
    expect((await session.call("update_note", { id, body: "" })).body).toBe("");
  });

  it("asks for at least one change", async () => {
    expect(await session.callError("update_note", { id: "any" })).toContain(
      "Send at least one of title, body or tags",
    );
  });

  it("can't change another user's note", async () => {
    const { id } = await session.call("create_note", launchPlan);
    const stranger = await connectAs((await createUser()).id);
    expect(await stranger.callError("update_note", { id, title: "Mine" })).toContain(
      "There is no note",
    );
    expect((await session.call("get_note", { id })).title).toBe("Launch plan");
  });
});
