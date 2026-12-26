import * as z from "zod";

const schema = z
  .object({
    NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
    DATABASE_URL: z.url(),
    APP_URL: z.url().transform((url) => new URL(url).origin),
    BETTER_AUTH_SECRET: z.string().min(32, "Generate one with: openssl rand -base64 32"),
    GITHUB_CLIENT_ID: z.string().optional(),
    GITHUB_CLIENT_SECRET: z.string().optional(),
    RESEND_API_KEY: z.string().optional(),
    EMAIL_FROM: z.string().optional(),
  })
  .refine((env) => !env.GITHUB_CLIENT_ID === !env.GITHUB_CLIENT_SECRET, {
    path: ["GITHUB_CLIENT_SECRET"],
    message: "Set both GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET, or neither",
  })
  .refine((env) => !env.RESEND_API_KEY || env.EMAIL_FROM, {
    path: ["EMAIL_FROM"],
    message: "Required when RESEND_API_KEY is set",
  });

export function parseEnv(source: Record<string, string | undefined>) {
  // A copied .env.example leaves optional values as "", which means "not set".
  const present = Object.fromEntries(Object.entries(source).filter(([, value]) => value !== ""));
  const result = schema.safeParse(present);
  if (!result.success) {
    throw new Error(`Invalid environment variables:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}

export const env = parseEnv(process.env);

/** Identifies the MCP server. Access tokens are issued for exactly this URL. */
export const MCP_URL = `${env.APP_URL}/mcp`;
