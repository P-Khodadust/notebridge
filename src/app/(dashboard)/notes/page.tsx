import { NotebookText, Plus, Search } from "lucide-react";
import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Tags } from "@/components/tags";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { requireUser } from "@/lib/session";
import { NotFoundError } from "@/server/errors";
import { getNote, listNoteTags, searchNotes } from "@/server/notes";
import { newNote } from "./actions";
import { NoteEditor } from "./note-editor";

export const metadata: Metadata = { title: "Notes" };

const LIST_LIMIT = 100;
const TAG_LIMIT = 8;

export default async function NotesPage({ searchParams }: PageProps<"/notes">) {
  const user = await requireUser();
  const params = await searchParams;
  const [query, tag, selectedId] = [params.q, params.tag, params.note].map((value) =>
    typeof value === "string" ? value : "",
  ) as [string, string, string];

  const [{ total, notes }, tags, selected] = await Promise.all([
    searchNotes(user.id, { query, tag, limit: LIST_LIMIT }),
    listNoteTags(user.id),
    selectedId ? getNote(user.id, selectedId).catch(nullIfNotFound) : null,
  ]);

  const link = (changes: Record<string, string>) => {
    const next = Object.entries({ q: query, tag, ...changes }).filter(([, value]) => value);
    return `/notes?${new URLSearchParams(next)}`;
  };
  const filtered = Boolean(query || tag);

  return (
    <div className="lg:grid lg:grid-cols-[20rem_minmax(0,1fr)]">
      <section
        aria-label="All notes"
        className={`px-4 py-6 lg:sticky lg:top-0 lg:block lg:h-dvh lg:overflow-y-auto lg:border-r lg:px-3 lg:py-5 ${selectedId ? "hidden" : ""}`}
      >
        <div className="mb-4 flex items-center justify-between lg:pl-2">
          <h1 className="text-2xl font-semibold tracking-tight lg:text-xl">Notes</h1>
          <form action={newNote}>
            <Button type="submit">
              <Plus aria-hidden="true" />
              New note
            </Button>
          </form>
        </div>

        <Form action="/notes" role="search" className="relative mb-3">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          {tag && <input type="hidden" name="tag" value={tag} />}
          <Input
            key={query}
            type="search"
            name="q"
            aria-label="Search notes"
            placeholder="Search notes"
            defaultValue={query}
            className="pl-9"
          />
        </Form>

        {tags.length > 0 && (
          <nav aria-label="Filter by tag" className="mb-3">
            <ul className="flex flex-wrap gap-1">
              {[...new Set([...(tag ? [tag] : []), ...tags.slice(0, TAG_LIMIT)])].map((name) => (
                <li key={name}>
                  <Link
                    href={link({ tag: name === tag ? "" : name })}
                    aria-current={name === tag ? "true" : undefined}
                    className="flex h-7 items-center rounded-sm border px-2 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground aria-[current=true]:border-primary aria-[current=true]:bg-primary aria-[current=true]:text-primary-foreground pointer-coarse:h-11 pointer-coarse:px-3"
                  >
                    {name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {notes.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>{filtered ? "No notes match" : "No notes yet"}</EmptyTitle>
              <EmptyDescription>
                {filtered
                  ? "Try fewer words or another tag."
                  : "Write one here, or connect an app and ask it to save one for you."}
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Link
                href={filtered ? "/notes" : "/connections"}
                className={buttonVariants({ variant: "outline" })}
              >
                {filtered ? "Show all notes" : "Connect an app"}
              </Link>
            </EmptyContent>
          </Empty>
        ) : (
          <ul className="space-y-0.5 max-lg:-mx-2">
            {notes.map(({ note, excerpt }) => (
              <li key={note.id}>
                <Link
                  href={link({ note: note.id })}
                  aria-current={note.id === selectedId ? "true" : undefined}
                  className="block space-y-1 rounded-lg border border-transparent p-2 transition-colors hover:bg-muted aria-[current=true]:border-border aria-[current=true]:bg-card"
                >
                  <span dir="auto" className="block truncate font-medium">
                    {note.title}
                  </span>
                  {excerpt && (
                    <span dir="auto" className="line-clamp-2 text-xs text-muted-foreground">
                      {excerpt}
                    </span>
                  )}
                  <Tags tags={note.tags} />
                </Link>
              </li>
            ))}
          </ul>
        )}
        {total > notes.length && (
          <p className="p-2 text-xs text-muted-foreground">
            Showing the latest {notes.length} of {total}. Search to find older ones.
          </p>
        )}
      </section>

      <section aria-label="Note" className={selectedId ? "" : "hidden lg:block"}>
        {selected ? (
          <NoteEditor key={selected.id} note={selected} backTo={link({})} />
        ) : (
          (selectedId || notes.length > 0) && (
            <Empty className="min-h-[70dvh]">
              <NotebookText className="size-6 text-muted-foreground" aria-hidden="true" />
              {selectedId ? (
                <>
                  <EmptyTitle>This note doesn&apos;t exist</EmptyTitle>
                  <EmptyDescription>
                    It may have been deleted. <Link href="/notes">Show all notes</Link>
                  </EmptyDescription>
                </>
              ) : (
                <EmptyDescription>Choose a note to read or edit it.</EmptyDescription>
              )}
            </Empty>
          )
        )}
      </section>
    </div>
  );
}

function nullIfNotFound(error: unknown) {
  if (error instanceof NotFoundError) return null;
  throw error;
}
