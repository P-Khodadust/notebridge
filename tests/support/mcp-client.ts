import {
  Client,
  type ClientOptions,
  type OAuthClientInformationMixed,
  type OAuthClientMetadata,
  type OAuthClientProvider,
  type OAuthDiscoveryState,
  type OAuthTokens,
  StreamableHTTPClientTransport,
  UnauthorizedError,
} from "@modelcontextprotocol/client";
import { expect } from "vitest";
import { GET as wellKnown } from "@/app/.well-known/[...path]/route";
import { POST as mcp } from "@/app/mcp/route";
import { auth } from "@/lib/auth";
import { MCP_URL } from "@/lib/env";

/** Sends requests to the app's own route handlers instead of over the network. */
export async function appFetch(input: string | URL | Request, init?: RequestInit) {
  const request = new Request(input, init);
  const { pathname } = new URL(request.url);
  if (pathname.startsWith("/.well-known/")) return wellKnown(request);
  if (pathname.startsWith("/api/auth/")) return auth.handler(request);
  if (pathname === "/mcp") {
    return request.method === "POST" ? mcp(request) : new Response(null, { status: 405 });
  }
  return new Response(null, { status: 404 });
}

/** An MCP client's side of OAuth, with storage in memory. */
export class TestOAuthProvider implements OAuthClientProvider {
  readonly redirectUrl = "https://client.example/callback";
  readonly clientMetadata: OAuthClientMetadata = {
    client_name: "Test Client",
    redirect_uris: [this.redirectUrl],
    grant_types: ["authorization_code", "refresh_token"],
    token_endpoint_auth_method: "none",
  };
  authorizationUrl?: URL;
  savedTokens?: OAuthTokens;
  private client?: OAuthClientInformationMixed;
  private verifier = "";
  private discovery?: OAuthDiscoveryState;

  constructor(readonly clientMetadataUrl?: string) {}

  get clientId() {
    return this.client!.client_id;
  }
  state = () => "test-state";
  clientInformation = () => this.client;
  saveClientInformation = (client: OAuthClientInformationMixed) => void (this.client = client);
  tokens = () => this.savedTokens;
  saveTokens = (tokens: OAuthTokens) => void (this.savedTokens = tokens);
  codeVerifier = () => this.verifier;
  saveCodeVerifier = (verifier: string) => void (this.verifier = verifier);
  discoveryState = () => this.discovery;
  saveDiscoveryState = (state: OAuthDiscoveryState) => void (this.discovery = state);
  redirectToAuthorization = (url: URL) => void (this.authorizationUrl = url);
}

const createClient = (options?: ClientOptions) =>
  new Client({ name: "test-client", version: "1.0.0" }, options);

const createTransport = (provider: OAuthClientProvider) =>
  new StreamableHTTPClientTransport(new URL(MCP_URL), { authProvider: provider, fetch: appFetch });

/** Plays the user in the browser: opens the authorization URL and answers the consent screen. */
export async function answerConsent(authorizationUrl: URL, cookie: string, accept = true) {
  const authorize = await appFetch(authorizationUrl, { headers: { cookie, accept: "text/html" } });
  const consentUrl = new URL(authorize.headers.get("location")!, MCP_URL);
  if (consentUrl.pathname !== "/consent") throw new Error(`Expected consent, got ${consentUrl}`);

  const decision = await appFetch(new URL("/api/auth/oauth2/consent", MCP_URL), {
    method: "POST",
    headers: { cookie, "Content-Type": "application/json", Origin: new URL(MCP_URL).origin },
    body: JSON.stringify({ accept, oauth_query: consentUrl.search.slice(1) }),
  });
  const { url } = (await decision.json()) as { url: string };
  return new URL(url);
}

/** Connects without a token, up to the point where a real client would open the browser. */
export async function startAuthorization(provider: TestOAuthProvider) {
  const transport = createTransport(provider);
  const attempt = createClient().connect(transport);
  await expect(attempt).rejects.toThrow(UnauthorizedError);
  return transport;
}

/** Runs the whole flow a real client runs: 401, discovery, registration, consent, token, connect. */
export async function connectClient(
  cookie: string,
  provider = new TestOAuthProvider(),
  options?: ClientOptions,
) {
  const client = createClient(options);
  const transport = await startAuthorization(provider);

  const callback = await answerConsent(provider.authorizationUrl!, cookie);
  await transport.finishAuth(callback.searchParams);
  await client.connect(createTransport(provider));
  return { client, provider, callback };
}
