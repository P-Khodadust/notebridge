"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { afterSignIn } from "./after-sign-in";

export function SignInForm({ githubEnabled }: { githubEnabled: boolean }) {
  const [sentTo, setSentTo] = useState<string>();
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function sendLink(formData: FormData) {
    const email = String(formData.get("email"));
    setPending(true);
    setError(undefined);
    const callbackURL = afterSignIn(window.location.search);
    const result = await authClient.signIn.magicLink({ email, callbackURL });
    setPending(false);
    if (result.error) setError(result.error.message ?? "We couldn't send the link. Try again.");
    else setSentTo(email);
  }

  async function continueWithGitHub() {
    setError(undefined);
    const callbackURL = afterSignIn(window.location.search);
    const result = await authClient.signIn.social({ provider: "github", callbackURL });
    if (result.error) setError(result.error.message ?? "GitHub sign-in failed. Try again.");
  }

  if (sentTo) {
    return (
      <p role="status">
        Check {sentTo} for a sign-in link. It works once and expires in 5 minutes.{" "}
        <button type="button" onClick={() => setSentTo(undefined)}>
          Use a different email
        </button>
      </p>
    );
  }

  return (
    <>
      {githubEnabled && (
        <button type="button" onClick={continueWithGitHub}>
          Continue with GitHub
        </button>
      )}
      <form action={sendLink}>
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required />
        <button type="submit" disabled={pending}>
          {pending ? "Sending…" : "Email me a sign-in link"}
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
