import { requireMcpAuth } from "@better-auth/mcp";
import {
  bearerAuthChallengeResponse,
  createMcpHandler,
  OAuthError,
  OAuthErrorCode,
  originValidationResponse,
} from "@modelcontextprotocol/server";
import { auth } from "@/lib/auth";
import { env, MCP_URL } from "@/lib/env";
import { buildServer } from "@/mcp/server";
import { isConnected } from "@/server/connections";

const handler = createMcpHandler(buildServer);

const authenticated = requireMcpAuth(
  auth,
  async (request, claims) => {
    const userId = String(claims.sub);
    const clientId = String(claims.azp);

    if (!(await isConnected(userId, clientId))) {
      return bearerAuthChallengeResponse(
        new OAuthError(
          OAuthErrorCode.InvalidToken,
          "The user disconnected this app from NoteBridge",
        ),
        { resourceMetadataUrl: `${env.APP_URL}/.well-known/oauth-protected-resource/mcp` },
      );
    }

    return handler.fetch(request, {
      authInfo: {
        token: request.headers.get("authorization")!.replace(/^\S+\s+/, ""),
        clientId,
        scopes: String(claims.scope).split(" "),
        expiresAt: claims.exp,
        resource: new URL(MCP_URL),
        extra: { userId },
      },
    });
  },
  { resource: MCP_URL },
);

export async function POST(request: Request) {
  return (
    originValidationResponse(request, [new URL(env.APP_URL).hostname]) ?? authenticated(request)
  );
}
