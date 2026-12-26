/** An error whose message is safe to show and tells the reader what to do next. */
export class UserError extends Error {}

export class NotFoundError extends UserError {}
