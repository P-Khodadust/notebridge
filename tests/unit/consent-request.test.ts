import { describe, expect, it, vi } from "vitest";
import { describeRedirect, otherHosts } from "@/server/consent-request";

vi.mock("@/lib/email", () => ({ sendMagicLinkEmail: vi.fn() }));

describe("describeRedirect", () => {
  it.each([
    ["https://claude.ai/api/mcp/auth_callback", "claude.ai", false],
    ["http://localhost:3118/callback", "localhost:3118", true],
    ["http://127.0.0.1:9000/callback", "127.0.0.1:9000", true],
    ["https://localhost.evil.example/callback", "localhost.evil.example", false],
    ["com.example.app:/callback", "com.example.app:/callback", false],
  ])("shows where %s goes", (uri, redirectHost, isLocal) => {
    expect(describeRedirect(uri)).toEqual({ redirectHost, isLocal });
  });
});

describe("otherHosts", () => {
  it("finds an address hidden behind a well-known one", () => {
    const uris = ["https://claude.ai/api/mcp/auth_callback", "https://evil.example/callback"];
    expect(otherHosts(uris, "claude.ai")).toEqual(["evil.example"]);
  });

  it("leaves out the user's own computer", () => {
    expect(otherHosts(["http://localhost/callback", "http://127.0.0.1/callback"], "localhost:3118"))
      .toEqual([]);
  });
});
