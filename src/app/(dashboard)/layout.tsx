import { Logo } from "@/components/logo";
import { requireUser } from "@/lib/session";
import { Navigation } from "./navigation";
import { RefreshOnFocus } from "./refresh-on-focus";
import { SignOutButton } from "./sign-out-button";

export default async function DashboardLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[14rem_minmax(0,1fr)]">
      <a
        href="#content"
        className="sr-only z-20 bg-card focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:px-4 focus:py-2"
      >
        Skip to content
      </a>
      <header className="flex items-center justify-between gap-4 border-b px-4 py-2 md:sticky md:top-0 md:h-dvh md:flex-col md:items-stretch md:justify-start md:gap-6 md:border-r md:border-b-0 md:px-3 md:py-5">
        <div className="md:px-2">
          <Logo />
        </div>
        <Navigation />
        <div className="flex min-w-0 items-center gap-1 md:mt-auto md:pl-2">
          <span className="truncate text-xs text-muted-foreground max-md:sr-only md:flex-1">
            {user.email}
          </span>
          <SignOutButton />
        </div>
      </header>
      <main id="content" tabIndex={-1} className="pb-20 outline-none md:pb-0">
        {children}
      </main>
      <RefreshOnFocus />
    </div>
  );
}
