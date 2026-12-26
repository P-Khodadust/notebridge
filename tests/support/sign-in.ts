import { randomUUID } from "node:crypto";
import { expect, vi } from "vitest";
import { auth } from "@/lib/auth";
import { sendMagicLinkEmail } from "@/lib/email";

export const APP_URL = "http://localhost:3000";

/** Signs in a brand-new user through the real magic link endpoints. Needs @/lib/email mocked. */
export async function signInNewUser(callbackURL = "/notes") {
  const email = `${randomUUID()}@example.com`;
  const requested = await auth.handler(
    new Request(`${APP_URL}/api/auth/sign-in/magic-link`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: APP_URL },
      body: JSON.stringify({ email, callbackURL }),
    }),
  );
  expect(requested.status).toBe(200);

  const link = vi.mocked(sendMagicLinkEmail).mock.calls.find(([to]) => to === email)![1];
  const verified = await auth.handler(new Request(link));
  const cookie = verified.headers
    .getSetCookie()
    .map((value) => value.split(";")[0])
    .join("; ");
  const session = await auth.api.getSession({ headers: new Headers({ cookie }) });
  return { email, link, verified, cookie, userId: session!.user.id };
}
