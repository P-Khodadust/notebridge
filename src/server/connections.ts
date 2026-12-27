import { db } from "@/lib/db";
import { describeScopes } from "@/mcp/scopes";
import { appLogo } from "@/server/app-logo";

/** Whether the user still allows this app. Access tokens are JWTs, so only this can end them early. */
export async function isConnected(userId: string, clientId: string) {
  return (await db.oauthConsent.count({ where: { userId, clientId } })) > 0;
}

export async function listConnections(userId: string) {
  const [consents, activity] = await Promise.all([
    db.oauthConsent.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: { oauthclient: { select: { clientId: true, name: true, redirectUris: true } } },
    }),
    db.auditLog.groupBy({
      by: ["clientId"],
      where: { userId },
      _max: { createdAt: true },
    }),
  ]);
  const lastUsed = new Map(activity.map((row) => [row.clientId, row._max.createdAt]));

  return consents.map(({ clientId, oauthclient, scopes, createdAt }) => ({
    clientId,
    name: oauthclient.name ?? "Unnamed app",
    logo: appLogo(oauthclient),
    connectedAt: createdAt,
    lastUsedAt: lastUsed.get(clientId) ?? null,
    ...describeScopes(scopes),
  }));
}

/** Cuts an app off right away: no refresh, and its current access token stops working. */
export async function revokeConnection(userId: string, clientId: string) {
  const where = { userId, clientId };
  await db.$transaction([
    db.oauthAccessToken.deleteMany({ where }),
    db.oauthRefreshToken.deleteMany({ where }),
    db.oauthConsent.deleteMany({ where }),
  ]);
}
