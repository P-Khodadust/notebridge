import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { githubEnabled } from "@/lib/auth";
import { getSession } from "@/lib/session";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage() {
  if (await getSession()) redirect("/notes");

  return (
    <main>
      <h1>Sign in to NoteBridge</h1>
      <SignInForm githubEnabled={githubEnabled} />
    </main>
  );
}
