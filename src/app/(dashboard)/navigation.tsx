"use client";

import { Blocks, History, ListChecks, NotebookText } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const pages = [
  { href: "/notes", label: "Notes", icon: NotebookText },
  { href: "/tasks", label: "Tasks", icon: ListChecks },
  { href: "/connections", label: "Connected apps", shortLabel: "Apps", icon: Blocks },
  { href: "/activity", label: "Activity", icon: History },
] as const;

/** A sidebar list, or a bar at the bottom of the screen on phones. */
export function Navigation() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main"
      className="max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-10 max-md:border-t max-md:bg-card max-md:pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="grid grid-cols-4 md:flex md:flex-col md:gap-1">
        {pages.map(({ href, label, icon: Icon, ...page }) => (
          <li key={href}>
            <Link
              href={href}
              aria-label={label}
              aria-current={pathname === href ? "page" : undefined}
              className="flex items-center gap-3 rounded-lg font-medium text-muted-foreground transition-colors hover:text-foreground aria-[current=page]:text-foreground max-md:h-14 max-md:flex-col max-md:justify-center max-md:gap-1 max-md:text-xs max-md:focus-visible:ring-inset max-md:aria-[current=page]:text-primary md:h-9 md:px-2 md:hover:bg-muted md:aria-[current=page]:bg-muted pointer-coarse:md:h-11"
            >
              <Icon className="size-4.5 in-aria-[current=page]:text-primary" aria-hidden="true" />
              <span className="max-md:hidden">{label}</span>
              <span className="md:hidden">{"shortLabel" in page ? page.shortLabel : label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
