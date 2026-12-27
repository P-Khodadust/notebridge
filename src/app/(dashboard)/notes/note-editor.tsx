"use client";

import { ArrowLeft, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { ConfirmButton } from "@/components/confirm-button";
import { Button, buttonVariants } from "@/components/ui/button";
import { removeNote, saveNote } from "./actions";
import { changesFrom, toDraft, UNTITLED, type Draft, type Fields } from "./note-draft";

type Note = Fields & { id: string; updatedAt: Date };
type Status = "saved" | "saving" | "conflict" | { error: string };

const SAVE_DELAY = 800;

const plainField =
  "w-full bg-transparent font-serif outline-none placeholder:text-muted-foreground";

export function NoteEditor({ note, backTo }: { note: Note; backTo: string }) {
  const [draft, setDraft] = useState(() => toDraft(note));
  const [status, setStatus] = useState<Status>("saved");
  // The note as the server has it once every save so far is done. Saves queue up on this.
  const saved = useRef(Promise.resolve(note));

  function save() {
    saved.current = saved.current.then(async (known) => {
      const changes = changesFrom(known, draft);
      if (!changes) {
        setStatus((current) => (current === "saving" ? "saved" : current));
        return known;
      }
      try {
        const result = await saveNote(note.id, changes, known.updatedAt);
        setStatus(result.conflict ? "conflict" : result.error ? { error: result.error } : "saved");
        return result.note ?? known;
      } catch {
        setStatus({ error: "Couldn't save. Check your connection, then edit again to retry." });
        return known;
      }
    });
  }
  const saveLatest = useEffectEvent(save);

  useEffect(() => {
    const timer = setTimeout(saveLatest, SAVE_DELAY);
    return () => clearTimeout(timer);
  }, [draft]);

  // Opening another note must not drop the last few keystrokes.
  useEffect(() => () => saveLatest(), []);

  // A connected app changed the note. Show that, unless there are edits here that aren't saved yet.
  const showLatest = useEffectEvent((latest: Note) => {
    void saved.current.then((known) => {
      if (latest.updatedAt <= known.updatedAt || changesFrom(known, draft)) return;
      saved.current = Promise.resolve(latest);
      setDraft(toDraft(latest));
    });
  });
  useEffect(() => showLatest(note), [note]);

  useEffect(() => {
    if (status !== "saving") return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [status]);

  function edit(change: Partial<Draft>) {
    setDraft({ ...draft, ...change });
    setStatus("saving");
  }

  return (
    <div className="mx-auto max-w-3xl px-4 pb-12 md:px-8">
      <h1 className="sr-only lg:hidden">{draft.title}</h1>
      <div className="flex h-14 items-center gap-2">
        <Link
          href={backTo}
          className={buttonVariants({ variant: "ghost", className: "-ml-3.5 lg:hidden" })}
        >
          <ArrowLeft aria-hidden="true" />
          All notes
        </Link>
        <p role="status" className="ml-auto text-xs text-muted-foreground">
          {status === "saving" && "Saving…"}
          {status === "saved" && "Saved"}
        </p>
        <ConfirmButton
          trigger={
            <Button variant="ghost" size="icon" aria-label="Delete note" title="Delete note">
              <Trash2 aria-hidden="true" />
            </Button>
          }
          title="Delete this note?"
          description="You can't undo this."
          confirmLabel="Delete note"
          onConfirm={() => removeNote(note.id)}
        />
      </div>

      {typeof status === "object" && (
        <p role="alert" className="mb-4 text-destructive">
          {status.error}
        </p>
      )}
      {status === "conflict" && (
        <div role="alert" className="mb-4 space-y-3 rounded-lg border border-warning p-4">
          <p className="text-warning">
            This note was changed or deleted somewhere else, so your last edit isn&apos;t saved. Copy
            it if you need it, then load the latest version.
          </p>
          <Button variant="outline" onClick={() => window.location.reload()}>
            Load latest version
          </Button>
        </div>
      )}

      <input
        aria-label="Title"
        dir="auto"
        value={draft.title}
        placeholder={UNTITLED}
        maxLength={200}
        autoFocus={note.title === UNTITLED}
        onFocus={(event) => draft.title === UNTITLED && event.target.select()}
        onChange={(event) => edit({ title: event.target.value })}
        className={`${plainField} text-2xl font-semibold tracking-tight`}
      />
      <input
        aria-label="Tags, separated by commas"
        dir="auto"
        value={draft.tags}
        placeholder="Add tags, separated by commas"
        onChange={(event) => edit({ tags: event.target.value })}
        className="mt-1 h-9 w-full bg-transparent text-muted-foreground outline-none placeholder:text-muted-foreground focus:text-foreground pointer-coarse:h-11 pointer-coarse:text-base"
      />
      <textarea
        aria-label="Note"
        dir="auto"
        value={draft.body}
        placeholder="Write something"
        maxLength={50_000}
        onChange={(event) => edit({ body: event.target.value })}
        className={`${plainField} mt-4 field-sizing-content min-h-[60dvh] resize-none text-note`}
      />
    </div>
  );
}
