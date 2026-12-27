"use client";

import { Pencil, Trash2 } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";
import { ConfirmButton } from "@/components/confirm-button";
import { useToday } from "@/components/local-time";
import { Tags } from "@/components/tags";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { removeTask, setTaskCompleted } from "./actions";
import { groupByDue } from "./group-by-due";
import { TaskForm } from "./task-form";

export type TaskItem = {
  id: string;
  title: string;
  due: string | null;
  tags: string[];
  completed: boolean;
};

export function OpenTasks({ tasks }: { tasks: TaskItem[] }) {
  const today = useToday();
  return (
    <div className="space-y-6">
      {groupByDue(tasks, today).map(({ name, tasks }) => (
        <section key={name} aria-label={name}>
          <h2
            className={`mb-2 font-semibold ${name === "Overdue" ? "text-destructive" : "text-muted-foreground"}`}
          >
            {name}
          </h2>
          <TaskList tasks={tasks} />
        </section>
      ))}
    </div>
  );
}

export function TaskList({ tasks }: { tasks: TaskItem[] }) {
  return (
    <ul className="divide-y rounded-xl border bg-card px-4">
      {tasks.map((task) => (
        <TaskRow key={task.id} task={task} />
      ))}
    </ul>
  );
}

function TaskRow({ task }: { task: TaskItem }) {
  const [editing, setEditing] = useState(false);
  const [completed, setCompleted] = useOptimistic(task.completed);
  const [, startTransition] = useTransition();

  if (editing) {
    return (
      <li className="py-2">
        <TaskForm task={task} onDone={() => setEditing(false)} />
      </li>
    );
  }

  return (
    <li className="flex min-h-10 items-center gap-3 py-1 pointer-coarse:min-h-11">
      <Checkbox
        checked={completed}
        aria-label={`Completed: ${task.title}`}
        onCheckedChange={(checked) =>
          startTransition(async () => {
            setCompleted(checked);
            await setTaskCompleted(task.id, checked);
          })
        }
      />
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
        <span
          dir="auto"
          className={`wrap-anywhere ${completed ? "text-muted-foreground line-through" : ""}`}
        >
          {task.title}
        </span>
        <Tags tags={task.tags} />
      </div>
      {task.due && (
        <time dateTime={task.due} className="shrink-0 text-xs text-muted-foreground">
          {formatDue(task.due)}
        </time>
      )}
      <div className="flex shrink-0">
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Edit ${task.title}`}
          title="Edit"
          onClick={() => setEditing(true)}
        >
          <Pencil aria-hidden="true" />
        </Button>
        <ConfirmButton
          trigger={
            <Button variant="ghost" size="icon" aria-label={`Delete ${task.title}`} title="Delete">
              <Trash2 aria-hidden="true" />
            </Button>
          }
          title="Delete this task?"
          description="You can't undo this. To keep a record of it, complete it instead."
          confirmLabel="Delete task"
          onConfirm={() => removeTask(task.id)}
        />
      </div>
    </li>
  );
}

/** A due date is a calendar day, so it must not shift with the timezone. */
const formatDue = (due: string) =>
  new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" }).format(
    new Date(due),
  );
