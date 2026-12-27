import {
  type McpServer,
  ResourceNotFoundError,
  ResourceTemplate,
} from "@modelcontextprotocol/server";
import { needsScope } from "@/mcp/scopes";
import { audited, type Caller } from "@/server/audit";
import { NotFoundError } from "@/server/errors";
import { getNote, searchNotes } from "@/server/notes";

export function registerNoteResource(server: McpServer, caller: Caller, scopes: string[]) {
  server.registerResource(
    "note",
    new ResourceTemplate("notes://{id}", {
      list: async () => {
        if (!scopes.includes("notes:read")) return { resources: [] };
        const { notes } = await audited(caller, "list notes", () =>
          searchNotes(caller.userId, { query: "", limit: 20 }),
        );
        return {
          resources: notes.map(({ note }) => ({
            uri: `notes://${note.id}`,
            name: note.title,
            mimeType: "text/markdown",
          })),
        };
      },
    }),
    {
      title: "Note",
      description: "One of the user's notes, as Markdown",
      mimeType: "text/markdown",
      scopeChallenge: needsScope("notes:read").scopeChallenge,
    },
    async (uri, { id }) => {
      try {
        const note = await audited(caller, "read note", () => getNote(caller.userId, String(id)));
        return {
          contents: [
            { uri: uri.href, mimeType: "text/markdown", text: `# ${note.title}\n\n${note.body}` },
          ],
        };
      } catch (error) {
        if (error instanceof NotFoundError)
          throw new ResourceNotFoundError(uri.href, error.message);
        throw error;
      }
    },
  );
}
