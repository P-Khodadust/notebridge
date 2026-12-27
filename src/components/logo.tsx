/** A note with a folded corner, cut into a bridge that also reads as an "n". */
export function LogoMark({ className }: { className: string }) {
  return (
    <svg viewBox="3 3 26 26" className={className} aria-hidden="true">
      <path
        className="fill-primary"
        d="M3.5 6.5a3 3 0 0 1 3-3h12.25V10A3.25 3.25 0 0 0 22 13.25h6.5V27a1.5 1.5 0 0 1-1.5 1.5h-3.5A1.5 1.5 0 0 1 22 27v-5.7a6 6 0 0 0-12 0V27a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 27z"
      />
      <path className="fill-app" d="M20 3.5l8.5 8.5H22a2 2 0 0 1-2-2z" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2 text-lg font-semibold tracking-tight">
      <LogoMark className="size-6" />
      NoteBridge
    </span>
  );
}
