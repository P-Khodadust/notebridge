"use server";

import { refresh } from "next/cache";
import * as z from "zod";
import { requireUser } from "@/lib/session";
import { id as idField } from "@/server/fields";
import {
  completeTask,
  createTask,
  deleteTask,
  reopenTask,
  taskInput,
  updateTask,
} from "@/server/tasks";

/** Creates a task, or updates the one with this id. */
export async function saveTask(id: string | null, input: z.input<typeof taskInput>) {
  const user = await requireUser();
  const task = taskInput.safeParse(input);
  if (!task.success) return { error: task.error.issues[0]!.message };

  if (id) await updateTask(user.id, idField.parse(id), task.data);
  else await createTask(user.id, task.data);
  refresh();
  return {};
}

export async function setTaskCompleted(id: string, completed: boolean) {
  const user = await requireUser();
  await (completed ? completeTask : reopenTask)(user.id, idField.parse(id));
  refresh();
}

export async function removeTask(id: string) {
  const user = await requireUser();
  await deleteTask(user.id, idField.parse(id));
  refresh();
}
