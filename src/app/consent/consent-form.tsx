"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

export function ConsentForm() {
  const [error, setError] = useState<string>();
  const [decision, setDecision] = useState<"allow" | "cancel">();

  async function decide(next: "allow" | "cancel") {
    setDecision(next);
    setError(undefined);
    // On success the auth client sends the browser back to the app.
    const result = await authClient.oauth2.consent({ accept: next === "allow" });
    if (result.error) {
      setDecision(undefined);
      setError("This request is no longer valid. Go back to the app and start again.");
    }
  }

  return (
    <div className="space-y-4" data-allowed={decision === "allow" ? "" : undefined}>
      <div className="grid grid-cols-2 gap-3">
        <Button variant="outline" size="lg" disabled={!!decision} onClick={() => decide("cancel")}>
          Cancel
        </Button>
        <Button size="lg" disabled={!!decision} onClick={() => decide("allow")}>
          {decision === "allow" ? "Connecting…" : "Allow access"}
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

export function SwitchAccount() {
  const router = useRouter();

  async function switchAccount() {
    await authClient.signOut();
    // The sign-in page picks the request up again from these parameters.
    router.push(`/sign-in${window.location.search}`);
  }

  return (
    <button
      type="button"
      onClick={switchAccount}
      className="rounded-sm font-medium text-primary underline underline-offset-4 outline-none hover:no-underline focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:py-3"
    >
      Switch account
    </button>
  );
}
