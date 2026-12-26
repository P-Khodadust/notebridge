import { describe, expect, it } from "vitest";
import { parseEnv } from "@/lib/env";

const valid = {
  DATABASE_URL: "postgresql://localhost/notebridge",
  APP_URL: "https://notebridge.example/",
  BETTER_AUTH_SECRET: "x".repeat(32),
};

describe("parseEnv", () => {
  it("normalizes APP_URL to an origin, because it is compared as an exact string", () => {
    expect(parseEnv(valid).APP_URL).toBe("https://notebridge.example");
  });

  it("treats blank optional values as not set", () => {
    const env = parseEnv({ ...valid, GITHUB_CLIENT_ID: "", GITHUB_CLIENT_SECRET: "" });
    expect(env.GITHUB_CLIENT_ID).toBeUndefined();
  });

  it.each([
    ["a short secret", { BETTER_AUTH_SECRET: "short" }, "BETTER_AUTH_SECRET"],
    ["half a GitHub config", { GITHUB_CLIENT_ID: "id" }, "GITHUB_CLIENT_SECRET"],
    ["Resend without a sender", { RESEND_API_KEY: "key" }, "EMAIL_FROM"],
  ])("rejects %s and names the variable", (_, override, name) => {
    expect(() => parseEnv({ ...valid, ...override })).toThrow(name);
  });
});
