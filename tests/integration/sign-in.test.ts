import { describe, expect, it, vi } from "vitest";
import { auth } from "@/lib/auth";
import { signInNewUser } from "../support/sign-in";

vi.mock("@/lib/email", () => ({ sendMagicLinkEmail: vi.fn() }));

describe("magic link sign-in", () => {
  it("creates the user, starts a session and lands on the notes page", async () => {
    const { email, verified, cookie } = await signInNewUser();

    expect(verified.headers.get("location")).toMatch(/\/notes$/);
    const session = await auth.api.getSession({ headers: new Headers({ cookie }) });
    expect(session?.user.email).toBe(email);
  });

  it("refuses a link that was already used", async () => {
    const { link } = await signInNewUser();

    const second = await auth.handler(new Request(link));

    expect(second.headers.getSetCookie().join()).not.toContain("session_token=");
    expect(second.headers.get("location")).toContain("error=");
  });
});
