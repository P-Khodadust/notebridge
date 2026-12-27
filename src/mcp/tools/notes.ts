import type { McpServer } from "@modelcontextprotocol/server";
import * as z from "zod";
import type { Note } from "@/generated/prisma/client";
import { needsScope } from "@/mcp/scopes";
import { audited, type Caller } from "@/server/audit";
import { id, tag } from "@/server/fields";
import { createNote, getNote, noteInput, searchNotes, updateNote } from "@/server/notes";

const summaryOutput = z.object({
  id: z.string(),
  title: z.string(),
  tags: z.array(z.string()),
  updated_at: z.string(),
});
const noteOutput = summaryOutput.extend({ body: z.string() });

const summarize = (note: Note) => ({
  id: note.id,
  title: note.title,
  tags: note.tags,
  updated_at: note.updatedAt.toISOString(),
});
const present = (note: Note) => ({ ...summarize(note), body: note.body });

export function registerNoteTools(server: McpServer, caller: Caller) {
  server.registerTool(
    "search_notes",
    {
      title: "Search notes",
      description:
        "Search the user's notes. Returns up to 20 matches, most recently updated first, each with a short excerpt. `total` says how many matched. Use get_note to read a full note.",
      inputSchema: z.object({
        query: z
          .string()
          .max(200)
          .describe(
            'Words that must all appear in the title, body or tags. Pass "" for the latest notes.',
          ),
        tag: tag.optional().describe("Only notes with exactly this tag"),
      }),
      outputSchema: z.object({
        total: z.number(),
        notes: z.array(summaryOutput.extend({ excerpt: z.string() })),
      }),
      annotations: { readOnlyHint: true, openWorldHint: false },
      ...needsScope("notes:read"),
    },
    async ({ query, tag }) => ({
      structuredContent: await audited(caller, "search_notes", async () => {
        const { total, notes } = await searchNotes(caller.userId, { query, tag, limit: 20 });
        return {
          total,
          notes: notes.map(({ note, excerpt }) => ({ ...summarize(note), excerpt })),
        };
      }),
    }),
  );

  server.registerTool(
    "get_note",
    {
      title: "Read a note",
      description: "Read one note in full. Get the id from search_notes.",
      inputSchema: z.object({ id: id.describe("The note's id") }),
      outputSchema: noteOutput,
      annotations: { readOnlyHint: true, openWorldHint: false },
      ...needsScope("notes:read"),
    },
    async ({ id }) => ({
      structuredContent: await audited(caller, "get_note", async () =>
        present(await getNote(caller.userId, id)),
      ),
    }),
  );

  server.registerTool(
    "create_note",
    {
      title: "Create a note",
      description: "Save a new note for the user. Returns the saved note with its id.",
      inputSchema: z.object({
        title: noteInput.shape.title.describe("Short title, up to 200 characters"),
        body: noteInput.shape.body.describe("The note's text. Markdown is fine."),
        tags: noteInput.shape.tags
          .default([])
          .describe("Labels to find the note by. Saved in lowercase."),
      }),
      outputSchema: noteOutput,
      annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
      ...needsScope("notes:write"),
    },
    async (input) => ({
      structuredContent: await audited(caller, "create_note", async () =>
        present(await createNote(caller.userId, input)),
      ),
    }),
  );

  server.registerTool(
    "update_note",
    {
      title: "Edit a note",
      description:
        "Change a note's title, body or tags. Fields you leave out stay as they are. A field you send replaces the old value completely, so to add to a note, call get_note first and send the whole new body.",
      inputSchema: z
        .object({
          id: id.describe("The note's id"),
          title: noteInput.shape.title.optional().describe("New title"),
          body: noteInput.shape.body.optional().describe("New full text"),
          tags: noteInput.shape.tags.optional().describe("New full list of tags"),
        })
        .refine((input) => [input.title, input.body, input.tags].some((v) => v !== undefined), {
          message: "Send at least one of title, body or tags",
        }),
      outputSchema: noteOutput,
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
        openWorldHint: false,
      },
      ...needsScope("notes:write"),
    },
    async ({ id, ...changes }) => ({
      structuredContent: await audited(caller, "update_note", async () =>
        present(await updateNote(caller.userId, id, changes)),
      ),
    }),
  );
}
