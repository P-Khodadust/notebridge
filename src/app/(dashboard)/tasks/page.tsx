import type { Metadata } from "next";
import Link from "next/link";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { requireUser } from "@/lib/session";
import { formatDay, listTasks } from "@/server/tasks";
import { PageHeader } from "../page-header";
import { TaskForm } from "./task-form";
import { OpenTasks, TaskList } from "./task-list";

export const metadata: Metadata = { title: "Tasks" };

const LIST_LIMIT = 200;

const views = [
  { status: "open", label: "Open", href: "/tasks" },
  { status: "completed", label: "Completed", href: "/tasks?show=completed" },
] as const;

export default async function TasksPage({ searchParams }: PageProps<"/tasks">) {
  const user = await requireUser();
  const status = (await searchParams).show === "completed" ? "completed" : "open";
  const { total, tasks } = await listTasks(user.id, { status, limit: LIST_LIMIT });
  const items = tasks.map(({ id, title, due, tags, completedAt }) => ({
    id,
    title,
    due: formatDay(due),
    tags,
    completed: completedAt !== null,
  }));

  return (
    <div className="max-w-4xl px-4 py-6 md:px-8 md:py-8">
      <PageHeader title="Tasks">
        Apps with access can add tasks and complete them, and only you can delete them.
      </PageHeader>
      <TaskForm />

      <nav aria-label="Show tasks" className="mt-6 mb-4 flex gap-1">
        {views.map((view) => (
          <Link
            key={view.status}
            href={view.href}
            aria-current={view.status === status ? "page" : undefined}
            className="flex h-9 items-center rounded-lg px-3 font-medium text-muted-foreground transition-colors hover:text-foreground aria-[current=page]:bg-muted aria-[current=page]:text-foreground pointer-coarse:h-11"
          >
            {view.label}
          </Link>
        ))}
      </nav>

      {items.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>{status === "open" ? "Nothing to do" : "Nothing completed yet"}</EmptyTitle>
            <EmptyDescription>
              {status === "open"
                ? "Add a task above, or ask a connected app to add one."
                : "Tasks you or your apps complete show up here."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : status === "open" ? (
        <OpenTasks tasks={items} />
      ) : (
        <TaskList tasks={items} />
      )}
      {total > items.length && (
        <p className="mt-4 text-xs text-muted-foreground">
          Showing {items.length} of {total} tasks.
        </p>
      )}
    </div>
  );
}
