"use client";

import { MailCheck } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";
import { afterSignIn } from "./after-sign-in";

export function SignInForm({
  emailEnabled,
  githubEnabled,
}: {
  emailEnabled: boolean;
  githubEnabled: boolean;
}) {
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
      <div role="status" className="space-y-4 rounded-xl border bg-card p-6">
        <MailCheck className="size-6 text-primary" aria-hidden="true" />
        <div className="space-y-1">
          <p className="text-base font-semibold">Check your email</p>
          <p className="wrap-anywhere text-muted-foreground">
            We sent a sign-in link to {sentTo}. It works once and expires in 5 minutes.
          </p>
        </div>
        <Button variant="outline" onClick={() => setSentTo(undefined)}>
          Use a different email
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {emailEnabled && (
        <form action={sendLink} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              className="h-11"
            />
          </div>
          <Button type="submit" size="lg" className="w-full" disabled={pending}>
            {pending ? "Sending…" : "Email me a sign-in link"}
          </Button>
        </form>
      )}
      {githubEnabled && (
        <Button variant="outline" size="lg" className="w-full" onClick={continueWithGitHub}>
          <Image src="/logos/github.svg" alt="" width={18} height={18} className="dark:invert" />
          Continue with GitHub
        </Button>
      )}
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
