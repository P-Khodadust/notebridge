import { cimd } from "@better-auth/cimd";
import { fetchClientMetadataResource } from "@better-auth/cimd/node";
import { mcp } from "@better-auth/mcp";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { jwt, magicLink } from "better-auth/plugins";
import { db } from "@/lib/db";
import { sendMagicLinkEmail } from "@/lib/email";
import { env, MCP_URL } from "@/lib/env";
import { SCOPES } from "@/mcp/scopes";

export const githubEnabled = Boolean(env.GITHUB_CLIENT_ID);
/** Outside production, sign-in links are printed in the terminal instead of emailed. */
export const emailEnabled = env.NODE_ENV !== "production" || Boolean(env.RESEND_API_KEY);

const scopes = [...Object.keys(SCOPES), "offline_access"];

export const auth = betterAuth({
  appName: "NoteBridge",
  baseURL: env.APP_URL,
  secret: env.BETTER_AUTH_SECRET,
  database: prismaAdapter(db, { provider: "postgresql", transaction: true }),
  // Serverless instances don't share memory, so limits are counted in Postgres.
  rateLimit: { storage: "database" },
  // /token would hand browsers a JWT signed with the same key as access tokens.
  disabledPaths: ["/token", ...(emailEnabled ? [] : ["/sign-in/magic-link"])],
  socialProviders: githubEnabled
    ? { github: { clientId: env.GITHUB_CLIENT_ID!, clientSecret: env.GITHUB_CLIENT_SECRET! } }
    : {},
  plugins: [
    magicLink({ sendMagicLink: ({ email, url }) => sendMagicLinkEmail(email, url) }),
    jwt({ disableSettingJwtHeader: true }),
    mcp({
      loginPage: "/sign-in",
      consentPage: "/consent",
      resource: MCP_URL,
      scopes,
      // Prisma can't store a null list, so the resource has to spell out its scopes.
      resources: [{ identifier: MCP_URL, name: "NoteBridge", allowedScopes: scopes }],
      grantTypes: ["authorization_code", "refresh_token"],
      accessTokenExpiresIn: 15 * 60,
      refreshTokenExpiresIn: 30 * 24 * 60 * 60,
      // Fallback for clients without Client ID Metadata Documents, which cimd() below handles.
      allowDynamicClientRegistration: true,
      allowUnauthenticatedClientRegistration: true,
      clientRegistrationDefaultApplicationType: "infer",
      // Hosted clients call these for all their users from a few shared IPs.
      rateLimit: { token: { window: 60, max: 300 }, register: { window: 60, max: 30 } },
    }),
    cimd({ fetchClientMetadataResource, metadataProfile: "mcp-2026-07-28" }),
  ],
});
