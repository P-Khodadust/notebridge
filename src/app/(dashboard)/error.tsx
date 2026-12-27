"use client";

import { Button } from "@/components/ui/button";

export default function DashboardError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div role="alert" className="max-w-prose space-y-4 px-4 py-6 md:px-8 md:py-8">
      <h1 className="text-xl font-semibold">This page didn&apos;t load</h1>
      <p className="text-base text-muted-foreground">
        Your notes and tasks are safe. Check your connection, then try again.
      </p>
      <Button onClick={() => retry()}>Try again</Button>
    </div>
  );
}
