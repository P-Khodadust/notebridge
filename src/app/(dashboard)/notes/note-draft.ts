import { parseTags } from "@/components/tags";

export const UNTITLED = "Untitled note";

export type Fields = { title: string; body: string; tags: string[] };

/** What the editor holds. Tags stay as typed, so a comma doesn't vanish under the cursor. */
export type Draft = { title: string; body: string; tags: string };

export const toDraft = ({ title, body, tags }: Fields): Draft => ({
  title,
  body,
  tags: tags.join(", "),
});

/** The fields that differ from the saved note, or null if there is nothing to save. */
export function changesFrom(saved: Fields, draft: Draft): Partial<Fields> | null {
  const title = draft.title.trim() || UNTITLED;
  const tags = parseTags(draft.tags);
  const changes = {
    ...(title !== saved.title && { title }),
    ...(draft.body !== saved.body && { body: draft.body }),
    ...(tags.join() !== saved.tags.join() && { tags }),
  };
  return Object.keys(changes).length > 0 ? changes : null;
}
