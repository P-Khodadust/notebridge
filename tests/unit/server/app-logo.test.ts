import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import { appLogo } from "@/server/app-logo";

const registered = (...redirectUris: string[]) => appLogo({ clientId: "abc", redirectUris });
const published = (clientId: string) =>
  appLogo({ clientId, redirectUris: ["http://localhost/callback"] });

it("shows the logo of apps that prove who they are", () => {
  const found = [
    registered("https://claude.ai/api/mcp/auth_callback"),
    registered("https://claude.ai/api/mcp/auth_callback", "https://claude.com/api/mcp/auth_callback"),
    published("https://claude.ai/oauth/claude-code-client-metadata"),
    registered("https://chatgpt.com/connector/oauth/abc123"),
    published("https://vscode.dev/oauth/client-metadata.json"),
    registered("http://127.0.0.1:6274/oauth/callback"),
  ];
  expect(found).toEqual([
    "claude.svg",
    "claude.svg",
    "claude.svg",
    "chatgpt.svg",
    "vscode.png",
    "mcp.svg",
  ]);
  for (const logo of found) expect(existsSync(`public/logos/${logo}`)).toBe(true);
});

it.each([
  ["a second address of its own", ["https://claude.ai/callback", "https://evil.example/callback"]],
  ["addresses of two brands", ["https://claude.ai/callback", "https://chatgpt.com/callback"]],
  ["a lookalike domain", ["https://claude.ai.evil.example/callback"]],
  ["a brand in the user name", ["https://claude.ai@evil.example/callback"]],
  ["an address on the user's computer", ["http://localhost:3118/callback"]],
  ["the redirect service of vscode.dev", ["https://vscode.dev/redirect"]],
  ["MCP Inspector's address and one of its own", ["http://127.0.0.1:6274/", "https://evil.example/"]],
  ["no addresses", []],
])("doesn't trust an app with %s", (_, redirectUris) => {
  expect(registered(...redirectUris)).toBeNull();
});

it("goes by the published client ID, not by the addresses listed in it", () => {
  const redirectUris = ["https://claude.ai/callback"];
  expect(appLogo({ clientId: "https://evil.example/client.json", redirectUris })).toBeNull();
});
