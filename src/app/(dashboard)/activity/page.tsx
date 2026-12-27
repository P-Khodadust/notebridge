import type { Metadata } from "next";
import Link from "next/link";
import { AppTile } from "@/components/app-tile";
import { LocalTime } from "@/components/local-time";
import { buttonVariants } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { requireUser } from "@/lib/session";
import { appLogo } from "@/server/app-logo";
import { listActivity } from "@/server/audit";
import { PageHeader } from "../page-header";

export const metadata: Metadata = { title: "Activity" };

const PAGE_SIZE = 50;

const actions: Record<string, string> = {
  search_notes: "searched your notes",
  get_note: "read a note",
  create_note: "created a note",
  update_note: "edited a note",
  list_tasks: "looked at your tasks",
  create_task: "created a task",
  complete_task: "completed a task",
  weekly_review: "started a weekly review",
  "list notes": "listed your notes",
  "read note": "read a note",
};

export default async function ActivityPage({ searchParams }: PageProps<"/activity">) {
  const user = await requireUser();
  const { before } = await searchParams;
  const { entries, older } = await listActivity(
    user.id,
    PAGE_SIZE,
    typeof before === "string" ? before : undefined,
  );

  return (
    <div className="max-w-4xl px-4 py-6 md:px-8 md:py-8">
      <PageHeader title="Activity">
        Every time an app reads or changes something, it&apos;s recorded here.
      </PageHeader>

      {entries.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>No activity yet</EmptyTitle>
            <EmptyDescription>
              <Link href="/connections">Connect an app</Link> and ask it about your notes.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ol className="divide-y rounded-xl border bg-card px-4">
          {entries.map(({ id, client, action, succeeded, createdAt }) => (
            <li key={id} className="flex min-h-12 items-center gap-3 py-2">
              <AppTile
                name={client.name ?? "Unnamed app"}
                logo={appLogo(client)}
                className="size-7 text-xs"
              />
              <p className="min-w-0 flex-1 wrap-anywhere">
                <span className="font-medium text-app">{client.name ?? "Unnamed app"}</span>{" "}
                {actions[action] ?? action}
                {!succeeded && <span className="text-destructive"> but it failed</span>}
              </p>
              <span className="shrink-0 text-xs text-muted-foreground">
                <LocalTime date={createdAt} timeStyle="short" />
              </span>
            </li>
          ))}
        </ol>
      )}

      {(before || older) && (
        <nav aria-label="Pages" className="mt-6 flex gap-2">
          {before && (
            <Link href="/activity" className={buttonVariants({ variant: "outline" })}>
              Latest
            </Link>
          )}
          {older && (
            <Link
              href={`/activity?before=${older}`}
              className={buttonVariants({ variant: "outline" })}
            >
              Older
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}
