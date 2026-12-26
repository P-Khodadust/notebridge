import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { readConsentRequest } from "@/server/consent-request";
import { ConsentForm } from "./consent-form";

export const metadata: Metadata = { title: "Connect an app" };

export default async function ConsentPage({ searchParams }: PageProps<"/consent">) {
  const session = await getSession();
  if (!session) redirect("/sign-in");

  const request = await readConsentRequest(await searchParams);
  if (!request) {
    return (
      <main>
        <h1>This request has expired</h1>
        <p>Go back to the app you were connecting and start again.</p>
      </main>
    );
  }

  return (
    <main>
      <h1>{request.clientName} wants to access your NoteBridge account</h1>
      {request.clientHost && <p>Identified by {request.clientHost}</p>}
      <p>Signed in as {session.user.email}</p>
      <h2>It will be able to</h2>
      <ul>
        {request.permissions.map((permission) => (
          <li key={permission}>{permission}</li>
        ))}
        {request.staysConnected && <li>Stay connected until you revoke access</li>}
      </ul>
      {request.isLocal && (
        <p role="note">
          This app runs on your own computer, so we can&apos;t verify who made it. Only continue if
          you just started connecting it yourself.
        </p>
      )}
      <p>You will be sent to {request.redirectHost}</p>
      <ConsentForm />
    </main>
  );
}
