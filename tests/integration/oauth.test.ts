import { describe, expect, it, vi } from "vitest";
import { afterSignIn } from "@/app/sign-in/after-sign-in";
import { MCP_URL } from "@/lib/env";
import { listConnections, revokeConnection } from "@/server/connections";
import {
  answerConsent,
  appFetch,
  connectClient,
  startAuthorization,
  TestOAuthProvider,
} from "../support/mcp-client";
import { signInNewUser } from "../support/sign-in";

vi.mock("@/lib/email", () => ({ sendMagicLinkEmail: vi.fn() }));

const CLIENT_METADATA_URL = "https://client.example/oauth/client.json";
vi.mock("@better-auth/cimd/node", () => ({
  fetchClientMetadataResource: async () =>
    Response.json({
      client_id: CLIENT_METADATA_URL,
      client_name: "Metadata Client",
      redirect_uris: ["https://client.example/callback"],
      grant_types: ["authorization_code", "refresh_token"],
      token_endpoint_auth_method: "none",
    }),
}));

const ISSUER = "http://localhost:3000/api/auth";

function callMcp(token?: string, method = "ping", params = {}) {
  return appFetch(MCP_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
}

function requestToken(fields: Record<string, string>) {
  return appFetch(`${ISSUER}/oauth2/token`, {
    method: "POST",
    body: new URLSearchParams({ resource: MCP_URL, ...fields }),
  });
}

async function finishAuthorization(provider: TestOAuthProvider, cookie: string) {
  const callback = await answerConsent(provider.authorizationUrl!, cookie);
  const response = await requestToken({
    grant_type: "authorization_code",
    code: callback.searchParams.get("code")!,
    client_id: provider.clientId,
    redirect_uri: provider.redirectUrl,
    code_verifier: provider.codeVerifier(),
  });
  return (await response.json()) as { access_token: string };
}

describe("discovery", () => {
  it("points a client without a token to the authorization server", async () => {
    const response = await callMcp();
    expect(response.status).toBe(401);
    const challenge = response.headers.get("www-authenticate");
    const metadataUrl = challenge?.match(/resource_metadata="([^"]+)"/)?.[1];

    const metadata = await (await appFetch(metadataUrl!)).json();
    expect(metadata).toMatchObject({
      resource: MCP_URL,
      authorization_servers: [ISSUER],
      scopes_supported: ["notes:read", "notes:write", "tasks:read", "tasks:write"],
    });
  });

  it("advertises what Claude and ChatGPT need to connect", async () => {
    const response = await appFetch(
      "http://localhost:3000/.well-known/oauth-authorization-server/api/auth",
    );
    expect(await response.json()).toMatchObject({
      issuer: ISSUER,
      code_challenge_methods_supported: ["S256"],
      client_id_metadata_document_supported: true,
      registration_endpoint: `${ISSUER}/oauth2/register`,
      token_endpoint_auth_methods_supported: expect.arrayContaining(["none"]),
      authorization_response_iss_parameter_supported: true,
    });
  });
});

describe("connecting an app", () => {
  it("works with dynamic client registration", async () => {
    const { cookie } = await signInNewUser();

    const { client, provider, callback } = await connectClient(cookie);

    expect(client.getServerVersion()?.name).toBe("notebridge");
    expect(callback.searchParams.get("iss")).toBe(ISSUER);
    expect(provider.savedTokens).toMatchObject({ token_type: "Bearer", expires_in: 900 });
    expect(provider.savedTokens?.refresh_token).toBeDefined();
  });

  it.each([
    ["2025-11-25", undefined],
    ["2026-07-28", { versionNegotiation: { mode: "auto" as const } }],
  ])("lets an app on protocol %s create and find a task", async (version, options) => {
    const { cookie } = await signInNewUser();
    const { client } = await connectClient(cookie, new TestOAuthProvider(), options);
    expect(client.getNegotiatedProtocolVersion()).toBe(version);

    await client.callTool({
      name: "create_task",
      arguments: { title: "Send invoice", due: "2026-03-31" },
    });
    const result = await client.callTool({ name: "list_tasks" });

    expect(result.structuredContent).toMatchObject({
      total: 1,
      tasks: [{ title: "Send invoice", due: "2026-03-31" }],
    });
  });

  it("asks for more permission when a tool needs a scope the app doesn't have", async () => {
    const { cookie } = await signInNewUser();
    const provider = new TestOAuthProvider();
    await startAuthorization(provider);
    provider.authorizationUrl!.searchParams.set("scope", "tasks:read");
    const { access_token } = await finishAuthorization(provider, cookie);

    const response = await callMcp(access_token, "tools/call", {
      name: "create_task",
      arguments: { title: "Not allowed" },
    });

    expect(response.status).toBe(403);
    const challenge = response.headers.get("www-authenticate");
    expect(challenge).toContain('error="insufficient_scope"');
    expect(challenge).toContain("tasks:write");
    expect(challenge).toContain("/.well-known/oauth-protected-resource/mcp");
  });

  it("works with a client ID metadata document", async () => {
    const { cookie } = await signInNewUser();

    const { provider } = await connectClient(cookie, new TestOAuthProvider(CLIENT_METADATA_URL));

    expect(provider.clientId).toBe(CLIENT_METADATA_URL);
  });

  it("tells the app when the user declines", async () => {
    const { cookie } = await signInNewUser();
    const provider = new TestOAuthProvider();
    await startAuthorization(provider);

    const callback = await answerConsent(provider.authorizationUrl!, cookie, false);

    expect(callback.searchParams.get("error")).toBe("access_denied");
    expect(callback.searchParams.has("code")).toBe(false);
  });

  it("resumes the request after signing in from an emailed link", async () => {
    const provider = new TestOAuthProvider();
    await startAuthorization(provider);
    const signedOut = await appFetch(provider.authorizationUrl!, {
      headers: { accept: "text/html" },
    });
    const signInPage = new URL(signedOut.headers.get("location")!, MCP_URL);
    expect(signInPage.pathname).toBe("/sign-in");

    const { verified, cookie } = await signInNewUser(afterSignIn(signInPage.search));

    const resumed = new URL(verified.headers.get("location")!, MCP_URL);
    const callback = await answerConsent(resumed, cookie);
    expect(callback.searchParams.get("code")).toBeTruthy();
    expect(callback.searchParams.get("state")).toBe("test-state");
  });
});

describe("tokens", () => {
  it("rejects a token that isn't ours", async () => {
    expect((await callMcp("not-a-token")).status).toBe(401);
  });

  it("rejects a code without the matching PKCE verifier", async () => {
    const { cookie } = await signInNewUser();
    const provider = new TestOAuthProvider();
    await startAuthorization(provider);
    const callback = await answerConsent(provider.authorizationUrl!, cookie);

    const response = await requestToken({
      grant_type: "authorization_code",
      code: callback.searchParams.get("code")!,
      client_id: provider.clientId,
      redirect_uri: provider.redirectUrl,
      code_verifier: "x".repeat(43),
    });

    expect(response.status).toBeGreaterThanOrEqual(400);
    expect(await response.json()).not.toHaveProperty("access_token");
  });

  it("rotates the refresh token on use", async () => {
    const { cookie } = await signInNewUser();
    const { provider } = await connectClient(cookie);
    const refresh_token = provider.savedTokens!.refresh_token!;

    const response = await requestToken({
      grant_type: "refresh_token",
      refresh_token,
      client_id: provider.clientId,
    });

    const tokens = await response.json();
    expect(tokens.refresh_token).not.toBe(refresh_token);
    expect((await callMcp(tokens.access_token)).status).toBe(200);
  });

  it("stops working as soon as the user revokes the app", async () => {
    const { cookie, userId } = await signInNewUser();
    const { provider } = await connectClient(cookie);
    const { access_token, refresh_token } = provider.savedTokens!;
    expect((await callMcp(access_token)).status).toBe(200);

    expect(await listConnections(userId)).toMatchObject([
      { clientId: provider.clientId, name: "Test Client", see: ["your notes", "your tasks"] },
    ]);

    await revokeConnection(userId, provider.clientId);

    expect(await listConnections(userId)).toEqual([]);

    const response = await callMcp(access_token);
    expect(response.status).toBe(401);
    expect(response.headers.get("www-authenticate")).toContain("resource_metadata=");
    const refresh = await requestToken({
      grant_type: "refresh_token",
      refresh_token: refresh_token!,
      client_id: provider.clientId,
    });
    expect(await refresh.json()).toMatchObject({ error: "invalid_grant" });
  });
});
