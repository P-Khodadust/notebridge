import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { githubEnabled } from "@/lib/auth";
import { getSession } from "@/lib/session";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  // An app can ask a signed-in user to sign in again, so don't skip the form for it.
  const connectingApp = "client_id" in (await searchParams);
  if (!connectingApp && (await getSession())) redirect("/notes");

  return (
    <main>
      <h1>Sign in to NoteBridge</h1>
      <SignInForm githubEnabled={githubEnabled} />
    </main>
  );
}
