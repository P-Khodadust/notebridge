import { describe, expect, it } from "vitest";
import { changesFrom, toDraft } from "@/app/(dashboard)/notes/note-draft";

const saved = { title: "Trip", body: "Pack", tags: ["travel", "home"] };

describe("changesFrom", () => {
  it("finds nothing to save in an untouched note", () => {
    expect(changesFrom(saved, toDraft(saved))).toBeNull();
  });

  it("returns only the fields that changed, so other fields can't be overwritten", () => {
    expect(changesFrom(saved, { ...toDraft(saved), body: "" })).toEqual({ body: "" });
  });

  it("ignores spaces, capitals, repeats and a trailing comma in tags", () => {
    expect(changesFrom(saved, { ...toDraft(saved), tags: " Travel,home, home ," })).toBeNull();
  });

  it("gives a note without a title a name", () => {
    expect(changesFrom(saved, { ...toDraft(saved), title: " " })).toEqual({
      title: "Untitled note",
    });
  });
});
