import { db } from "@/lib/db";

/** Whether the user still allows this app. Access tokens are JWTs, so only this can end them early. */
export async function isConnected(userId: string, clientId: string) {
  return (await db.oauthConsent.count({ where: { userId, clientId } })) > 0;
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
