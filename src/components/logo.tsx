/** Two sides and the link between them, the same shape the consent screen draws. */
export function Logo() {
  return (
    <span className="inline-flex items-center gap-2 text-base font-semibold">
      <svg viewBox="0 0 32 14" className="w-8" aria-hidden="true">
        <rect x="1" y="1" width="12" height="12" rx="3" className="fill-app" />
        <rect x="19" y="1" width="12" height="12" rx="3" className="fill-primary" />
        <path d="M13 7h6" strokeWidth="2" className="stroke-input" />
      </svg>
      NoteBridge
    </span>
  );
}
