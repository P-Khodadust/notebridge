import { cn } from "cn";
import Image from "next/image";

/** Stands for a connected app: its logo if we know the app is genuine, or else two letters. */
export function AppTile({
  name,
  logo,
  className,
}: {
  name: string;
  logo?: string | null;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid size-8 shrink-0 place-items-center rounded-lg font-semibold",
        // Brand logos are drawn for a white background, so the tile stays white in dark mode.
        logo ? "border bg-white" : "bg-app text-app-foreground",
        className,
      )}
    >
      {logo ? (
        <Image src={`/logos/${logo}`} alt="" width={56} height={56} className="size-[62%]" />
      ) : (
        [...name.trim()].slice(0, 2).join("")
      )}
    </span>
  );
}
