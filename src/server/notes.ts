import * as z from "zod";
import type { Note, Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { NotFoundError } from "@/server/errors";
import { tags, title, uniqueTags } from "@/server/fields";

export const noteInput = z.object({ title, body: z.string().max(50_000), tags });
export type NoteInput = z.infer<typeof noteInput>;

const SEARCH_LIMIT = 20;
const EXCERPT_LENGTH = 200;

/** Finds notes where every word appears in the title, body or tags. No words means the latest notes. */
export async function searchNotes(userId: string, query: string, tag?: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const where: Prisma.NoteWhereInput = {
    userId,
    ...(tag && { tags: { has: tag } }),
    // shortcut: scans the user's notes with ILIKE; add Postgres full-text search past ~10k notes each.
    AND: words.map((word) => ({
      OR: [
        { title: { contains: word, mode: "insensitive" } },
        { body: { contains: word, mode: "insensitive" } },
        { tags: { has: word } },
      ],
    })),
  };
  const [total, notes] = await Promise.all([
    db.note.count({ where }),
    db.note.findMany({ where, orderBy: { updatedAt: "desc" }, take: SEARCH_LIMIT }),
  ]);
  return { total, notes: notes.map((note) => ({ note, excerpt: excerpt(note.body, words) })) };
}

/** The part of the body around the first match, so a result shows why it was found. */
export function excerpt(body: string, words: string[]) {
  const matches = words.map((word) => body.toLowerCase().indexOf(word)).filter((at) => at >= 0);
  const start = matches.length > 0 ? Math.max(0, Math.min(...matches) - 60) : 0;
  const end = start + EXCERPT_LENGTH;
  return `${start > 0 ? "…" : ""}${body.slice(start, end).trim()}${end < body.length ? "…" : ""}`;
}

export async function getNote(userId: string, id: string) {
  return found(await db.note.findFirst({ where: { id, userId } }), id);
}

export async function createNote(userId: string, input: NoteInput) {
  return db.note.create({ data: { ...input, tags: uniqueTags(input.tags), userId } });
}

export async function updateNote(userId: string, id: string, changes: Partial<NoteInput>) {
  const [note] = await db.note.updateManyAndReturn({
    where: { id, userId },
    data: { ...changes, ...(changes.tags && { tags: uniqueTags(changes.tags) }) },
  });
  return found(note, id);
}

function found(note: Note | null | undefined, id: string) {
  if (!note) {
    throw new NotFoundError(`There is no note with id "${id}". Use search_notes to find it.`);
  }
  return note;
}
