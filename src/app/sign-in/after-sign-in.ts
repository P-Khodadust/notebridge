/**
 * Where to go after signing in. When an app is being connected, the sign-in page carries its
 * authorization request, and an emailed link has to restart that request itself.
 */
export function afterSignIn(search: string) {
  const request = new URLSearchParams(search);
  if (!request.has("client_id")) return "/notes";

  for (const name of [...request.keys()]) {
    if (name === "sig" || name === "exp" || name.startsWith("ba_")) request.delete(name);
  }
  // The user is about to sign in, so asking for it again would loop.
  const prompt =
    request
      .get("prompt")
      ?.split(" ")
      .filter((value) => value !== "login") ?? [];
  if (prompt.length > 0) request.set("prompt", prompt.join(" "));
  else request.delete("prompt");

  return `/api/auth/oauth2/authorize?${request}`;
}
