"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export function ConsentForm() {
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function decide(accept: boolean) {
    setPending(true);
    setError(undefined);
    // On success the auth client sends the browser back to the app.
    const result = await authClient.oauth2.consent({ accept });
    if (result.error) {
      setPending(false);
      setError("This request is no longer valid. Go back to the app and start again.");
    }
  }

  return (
    <>
      <button type="button" disabled={pending} onClick={() => decide(false)}>
        Cancel
      </button>
      <button type="button" disabled={pending} onClick={() => decide(true)}>
        Allow access
      </button>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
