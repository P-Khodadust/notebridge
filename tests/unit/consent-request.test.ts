import { describe, expect, it, vi } from "vitest";
import { describeRedirect } from "@/server/consent-request";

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
