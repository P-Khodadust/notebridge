import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { magicLink } from "better-auth/plugins";
import { db } from "@/lib/db";
import { sendMagicLinkEmail } from "@/lib/email";
import { env } from "@/lib/env";

export const githubEnabled = Boolean(env.GITHUB_CLIENT_ID);

export const auth = betterAuth({
  appName: "NoteBridge",
  baseURL: env.APP_URL,
  secret: env.BETTER_AUTH_SECRET,
  database: prismaAdapter(db, { provider: "postgresql", transaction: true }),
  // Serverless instances don't share memory, so limits are counted in Postgres.
  rateLimit: { storage: "database" },
  socialProviders: githubEnabled
    ? { github: { clientId: env.GITHUB_CLIENT_ID!, clientSecret: env.GITHUB_CLIENT_SECRET! } }
    : {},
  plugins: [magicLink({ sendMagicLink: ({ email, url }) => sendMagicLinkEmail(email, url) })],
});
