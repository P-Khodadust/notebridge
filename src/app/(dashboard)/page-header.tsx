export function PageHeader({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-6 space-y-1">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="max-w-prose text-muted-foreground">{children}</p>
    </div>
  );
}
