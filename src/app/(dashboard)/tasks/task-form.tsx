"use client";

import { useId, useState } from "react";
import { parseTags } from "@/components/tags";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { saveTask } from "./actions";
import type { TaskItem } from "./task-list";

/** Adds a task, or edits the given one. */
export function TaskForm({ task, onDone }: { task?: TaskItem; onDone?: () => void }) {
  const [error, setError] = useState<string>();
  const id = useId();

  async function submit(formData: FormData) {
    const text = (name: string) => String(formData.get(name));
    const result = await saveTask(task?.id ?? null, {
      title: text("title"),
      due: text("due") || null,
      tags: parseTags(text("tags")),
    });
    setError(result.error);
    if (!result.error) onDone?.();
  }

  return (
    <form
      action={submit}
      className="grid grid-cols-[10.5rem_minmax(0,1fr)] items-end gap-3 rounded-xl border bg-card p-4 xl:grid-cols-[minmax(0,1fr)_10rem_10rem_auto]"
    >
      <div className="col-span-2 space-y-2 xl:col-span-1">
        <Label htmlFor={`${id}-title`}>Task</Label>
        <Input
          id={`${id}-title`}
          name="title"
          dir="auto"
          required
          maxLength={200}
          defaultValue={task?.title}
          autoFocus={!!task}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${id}-due`}>Due date</Label>
        <Input id={`${id}-due`} name="due" type="date" defaultValue={task?.due ?? ""} />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${id}-tags`}>Tags</Label>
        <Input
          id={`${id}-tags`}
          name="tags"
          dir="auto"
          placeholder="work, home"
          defaultValue={task?.tags.join(", ")}
        />
      </div>
      <div className="col-span-2 flex gap-2 xl:col-span-1">
        <Button type="submit">{task ? "Save task" : "Add task"}</Button>
        {onDone && (
          <Button variant="outline" onClick={onDone}>
            Cancel
          </Button>
        )}
      </div>
      {error && (
        <p role="alert" className="col-span-full text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}
