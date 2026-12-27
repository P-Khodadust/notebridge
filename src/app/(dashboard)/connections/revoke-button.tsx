"use client";

import { ConfirmButton } from "@/components/confirm-button";
import { Button } from "@/components/ui/button";
import { revoke } from "./actions";

export function RevokeButton({ clientId, name }: { clientId: string; name: string }) {
  return (
    <ConfirmButton
      trigger={
        <Button variant="outline" aria-label={`Revoke access for ${name}`}>
          Revoke access
        </Button>
      }
      title={`Revoke access for ${name}?`}
      description="It can't read or change anything from now on. What it already created stays, and you can connect it again later."
      confirmLabel="Revoke access"
      onConfirm={() => revoke(clientId)}
    />
  );
}
