import Link from "next/link";
import { Logo } from "@/components/logo";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col items-start justify-center gap-6 px-4">
      <Logo />
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">There&apos;s no page here</h1>
        <p className="text-base text-muted-foreground">The address may be wrong or out of date.</p>
      </div>
      <Link href="/notes" className={buttonVariants()}>
        Go to your notes
      </Link>
    </main>
  );
}
