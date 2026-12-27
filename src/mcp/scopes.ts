import { requireScopes } from "@modelcontextprotocol/server";

/** What each scope lets a connected app do, in the words shown to the user. */
export const SCOPES = {
  "notes:read": { can: "see", what: "your notes" },
  "notes:write": { can: "change", what: "create and edit notes" },
  "tasks:read": { can: "see", what: "your tasks" },
  "tasks:write": { can: "change", what: "create and complete tasks" },
} as const;

export type Scope = keyof typeof SCOPES;

/** Sorts granted scopes into what the app can see and what it can change. */
export function describeScopes(granted: string[]) {
  const scopes = granted.filter((scope): scope is Scope => scope in SCOPES).map((s) => SCOPES[s]);
  const list = (can: "see" | "change") =>
    scopes.filter((scope) => scope.can === can).map((scope) => scope.what);
  return { see: list("see"), change: list("change") };
}

/** Makes a tool require a scope, and tells ChatGPT about it in the form it reads. */
export function needsScope(scope: Scope) {
  return {
    scopeChallenge: requireScopes(scope),
    _meta: { securitySchemes: [{ type: "oauth2", scopes: [scope] }] },
  };
}
