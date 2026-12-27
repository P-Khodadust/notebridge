/** Logos in public/logos, and the addresses that only the owner of that logo controls. */
const logos = [
  ["https://claude.ai/", "claude.svg"],
  ["https://claude.com/", "claude.svg"],
  ["https://chatgpt.com/", "chatgpt.svg"],
  ["https://cursor.com/", "cursor.svg"],
  ["https://www.cursor.com/", "cursor.svg"],
  ["https://www.perplexity.ai/", "perplexity.svg"],
  ["https://callback.mistral.ai/", "mistral.svg"],
  // Not all of vscode.dev, because vscode.dev/redirect forwards users to other addresses.
  ["https://vscode.dev/oauth/client-metadata.json", "vscode.png"],
  // MCP Inspector's fixed port. Any program on the user's computer could take it, so this one isn't
  // proof, but access stays on that computer and the consent screen warns about local apps.
  ["http://127.0.0.1:6274/", "mcp.svg"],
] as const;

const logoAt = (url: string) => logos.find(([address]) => url.startsWith(address))?.[1];

/**
 * The logo of an app that proved who it is, or null. Apps choose their own names, so a name is no
 * proof. A client ID that is a URL is. Otherwise every address the app can send users to must match,
 * or a fake app could list claude.ai next to its own address and get Claude's logo.
 */
export function appLogo(app: { clientId: string; redirectUris: string[] }) {
  const [logo, ...others] = new Set(
    app.clientId.startsWith("https://") ? [logoAt(app.clientId)] : app.redirectUris.map(logoAt),
  );
  return others.length === 0 && logo ? logo : null;
}
