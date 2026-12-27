import { NotebookText } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppTile } from "@/components/app-tile";
import { Logo } from "@/components/logo";
import { emailEnabled, githubEnabled } from "@/lib/auth";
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
      <Bridge />
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Sign in to NoteBridge</h1>
        <p className="mt-2 text-base text-pretty text-muted-foreground">
          {connectingApp
            ? "Then you can choose whether to connect the app."
            : "Your notes and tasks, open to the AI apps you choose. New here? Signing in creates your account."}
        </p>
      </div>
      <SignInForm emailEnabled={emailEnabled} githubEnabled={githubEnabled} />
    </main>
  );
}

/** The apps on one side and the user's notes on the other. */
function Bridge() {
  return (
    <div aria-hidden="true" className="flex items-center">
      <span className="flex gap-2">
        <AppTile name="Claude" logo="claude.svg" className="size-11 rounded-xl" />
        <AppTile name="ChatGPT" logo="chatgpt.svg" className="size-11 rounded-xl" />
        <AppTile name="Cursor" logo="cursor.svg" className="size-11 rounded-xl" />
      </span>
      <span className="flex-1 border-t-2 border-dashed border-input" />
      <span className="grid size-11 place-items-center rounded-xl bg-primary text-primary-foreground">
        <NotebookText className="size-5" />
      </span>
    </div>
  );
}
