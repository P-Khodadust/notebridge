"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import * as z from "zod";
import { requireUser } from "@/lib/session";
import { NotFoundError } from "@/server/errors";
import { id as idField } from "@/server/fields";
import { createNote, deleteNote, noteInput, updateNote } from "@/server/notes";
import { UNTITLED } from "./note-draft";

export async function newNote() {
  const user = await requireUser();
  const note = await createNote(user.id, { title: UNTITLED, body: "", tags: [] });
  redirect(`/notes?note=${note.id}`);
}

const changesInput = noteInput.partial();

/** Saves an edit made to the given version of the note, so it can't undo what an app just wrote. */
export async function saveNote(id: string, input: z.input<typeof changesInput>, version: Date) {
  const user = await requireUser();
  const changes = changesInput.safeParse(input);
  if (!changes.success) return { error: changes.error.issues[0]!.message };

  try {
    const note = await updateNote(
      user.id,
      idField.parse(id),
      changes.data,
      z.date().parse(version),
    );
    refresh();
    return { note };
  } catch (error) {
    if (error instanceof NotFoundError) return { conflict: true };
    throw error;
  }
}

export async function removeNote(id: string) {
  const user = await requireUser();
  await deleteNote(user.id, idField.parse(id));
  redirect("/notes");
}
