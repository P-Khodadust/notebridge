import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Logo } from "@/components/logo";
import { githubEnabled } from "@/lib/auth";
import { getSession } from "@/lib/session";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  // An app can ask a signed-in user to sign in again, so don't skip the form for it.
  const connectingApp = "client_id" in (await searchParams);
  if (!connectingApp && (await getSession())) redirect("/notes");

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-8 px-4 py-12">
      <Logo />
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Sign in to NoteBridge</h1>
        <p className="mt-2 text-base text-pretty text-muted-foreground">
          {connectingApp
            ? "Then you can choose whether to connect the app."
            : "Your notes and tasks, open to the AI apps you choose. New here? The same link creates your account."}
        </p>
      </div>
      <SignInForm githubEnabled={githubEnabled} />
    </main>
  );
}
