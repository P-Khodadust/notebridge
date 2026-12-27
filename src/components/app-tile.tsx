import { cn } from "cn";

/** Stands for a connected app. Apps name themselves, so this shows letters and not a brand logo. */
export function AppTile({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid size-8 shrink-0 place-items-center rounded-lg bg-app font-semibold text-app-foreground",
        className,
      )}
    >
      {[...name.trim()].slice(0, 2).join("")}
    </span>
  );
}
