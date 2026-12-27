import { db } from "@/lib/db";
import { UserError } from "@/server/errors";

export const RATE_LIMIT = 60;
const WINDOW_SECONDS = 60;

export type Caller = { userId: string; clientId: string };

/**
 * Runs an app's action on the user's data, within the rate limit and with a record of it.
 * Only throws UserError, because the MCP SDK sends error messages to the app as they are.
 */
export async function audited<T>(caller: Caller, action: string, run: () => Promise<T>) {
  try {
    await enforceRateLimit(caller.userId);
    return await recorded(caller, action, run);
  } catch (error) {
    if (error instanceof UserError) throw error;
    console.error(`MCP action "${action}" failed`, error);
    throw new UserError(
      "NoteBridge had an internal error. Try once more, and tell the user if it fails again.",
    );
  }
}

async function recorded<T>(caller: Caller, action: string, run: () => Promise<T>) {
  // Written before the action runs, so nothing an app does can go missing from the log.
  const { id } = await db.auditLog.create({ data: { ...caller, action } });
  try {
    return await run();
  } catch (error) {
    await db.auditLog.update({ where: { id }, data: { succeeded: false } });
    throw error;
  }
}

// shortcut: calls that arrive together can slip a few past the limit; use an atomic counter if it
// ever has to be exact.
async function enforceRateLimit(userId: string) {
  const now = Date.now();
  const recent = await db.auditLog.findMany({
    where: { userId, createdAt: { gt: new Date(now - WINDOW_SECONDS * 1000) } },
    orderBy: { createdAt: "desc" },
    take: RATE_LIMIT,
    select: { createdAt: true },
  });
  if (recent.length < RATE_LIMIT) return;

  const oldest = recent[recent.length - 1]!.createdAt.getTime();
  const wait = Math.max(1, Math.ceil(WINDOW_SECONDS - (now - oldest) / 1000));
  throw new UserError(
    `Rate limit reached: ${RATE_LIMIT} calls per minute. Wait ${wait} seconds, then try again.`,
  );
}

/** What apps did, newest first. Ids are time-ordered, so `before` works as a page cursor. */
export async function listActivity(userId: string, limit: number, before?: string) {
  const entries = await db.auditLog.findMany({
    where: { userId, ...(before && { id: { lt: before } }) },
    orderBy: { id: "desc" },
    take: limit + 1,
    include: { client: { select: { clientId: true, name: true, redirectUris: true } } },
  });
  const page = entries.slice(0, limit);
  return { entries: page, older: entries.length > limit ? page[page.length - 1]!.id : null };
}
