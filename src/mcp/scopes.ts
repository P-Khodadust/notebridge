import { requireScopes } from "@modelcontextprotocol/server";

/** What each scope lets a connected app do, in the words shown on the consent screen. */
export const SCOPES = {
  "notes:read": "Read your notes",
  "notes:write": "Create and edit your notes",
  "tasks:read": "See your tasks",
  "tasks:write": "Create and complete your tasks",
} as const;

export type Scope = keyof typeof SCOPES;

/** Makes a tool require a scope, and tells ChatGPT about it in the form it reads. */
export function needsScope(scope: Scope) {
  return {
    scopeChallenge: requireScopes(scope),
    _meta: { securitySchemes: [{ type: "oauth2", scopes: [scope] }] },
  };
}
