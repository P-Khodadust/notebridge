import { verifyOAuthQueryParams } from "@better-auth/oauth-provider";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { describeScopes } from "@/mcp/scopes";
import { appLogo } from "@/server/app-logo";

type SearchParams = Record<string, string | string[] | undefined>;

/** Reads the authorization request behind the consent screen, or null if it was altered or expired. */
export async function readConsentRequest(searchParams: SearchParams) {
  const params = new URLSearchParams(
    Object.entries(searchParams).flatMap(([name, value]) =>
      [value ?? []].flat().map((item): [string, string] => [name, item]),
    ),
  );
  // Only the parameters listed in ba_param are covered by the signature.
  const signed = new Set(["sig", "ba_param", ...params.getAll("ba_param")]);
  const query = new URLSearchParams([...params].filter(([name]) => signed.has(name)));

  const { secret } = await auth.$context;
  if (!(await verifyOAuthQueryParams(query.toString(), secret))) return null;

  const clientId = query.get("client_id")!;
  const { name, redirectUris } = await db.oauthClient.findUniqueOrThrow({ where: { clientId } });
  const redirect = describeRedirect(query.get("redirect_uri")!);
  const requested = query.get("scope")?.split(" ") ?? [];

  return {
    // The app chose this name itself, so the screen also shows where the user will be sent.
    clientName: name ?? "An unnamed app",
    clientHost: clientId.startsWith("https://") ? new URL(clientId).host : null,
    clientLogo: appLogo({ clientId, redirectUris }),
    ...redirect,
    otherHosts: otherHosts(redirectUris, redirect.redirectHost),
    ...describeScopes(requested),
    staysConnected: requested.includes("offline_access"),
  };
}

/** Approval covers every address the app registered, not only the one in this request. */
export function otherHosts(redirectUris: string[], shownHost: string) {
  const others = redirectUris
    .map(describeRedirect)
    .filter(({ redirectHost, isLocal }) => !isLocal && redirectHost !== shownHost);
  return [...new Set(others.map(({ redirectHost }) => redirectHost))];
}

export function describeRedirect(redirectUri: string) {
  const url = new URL(redirectUri);
  const isWeb = url.protocol === "https:" || url.protocol === "http:";
  return {
    // Native app links such as com.example.app:/callback have no host to show.
    redirectHost: isWeb ? url.host : redirectUri,
    isLocal: isWeb && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname),
  };
}
