/** What each scope lets a connected app do, in the words shown on the consent screen. */
export const SCOPES = {
  "notes:read": "Read your notes",
  "notes:write": "Create and edit your notes",
  "tasks:read": "See your tasks",
  "tasks:write": "Create and complete your tasks",
} as const;

export type Scope = keyof typeof SCOPES;
