import * as z from "zod";
import type { Task } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { NotFoundError } from "@/server/errors";
import { day, tags, title, uniqueTags } from "@/server/fields";

export const taskInput = z.object({ title, due: day.nullable(), tags });
export type TaskInput = z.infer<typeof taskInput>;

export const taskStatus = z.enum(["open", "completed", "all"]);

export async function listTasks(
  userId: string,
  filter: { status: z.infer<typeof taskStatus>; dueBefore?: string; limit: number },
) {
  const where = {
    userId,
    ...(filter.status === "open" && { completedAt: null }),
    ...(filter.status === "completed" && { completedAt: { not: null } }),
    ...(filter.dueBefore && { due: { lt: new Date(filter.dueBefore) } }),
  };
  const [total, tasks] = await Promise.all([
    db.task.count({ where }),
    db.task.findMany({
      where,
      orderBy:
        filter.status === "completed"
          ? { completedAt: "desc" }
          : [{ due: { sort: "asc", nulls: "last" } }, { createdAt: "desc" }],
      take: filter.limit,
    }),
  ]);
  return { total, tasks };
}

export async function listCompletedSince(userId: string, since: Date) {
  return db.task.findMany({
    where: { userId, completedAt: { gte: since } },
    orderBy: { completedAt: "asc" },
  });
}

export async function createTask(userId: string, { title, due, tags }: TaskInput) {
  return db.task.create({
    data: { title, due: due && new Date(due), tags: uniqueTags(tags), userId },
  });
}

export async function updateTask(userId: string, id: string, { title, due, tags }: TaskInput) {
  await db.task.updateMany({
    where: { id, userId },
    data: { title, due: due && new Date(due), tags: uniqueTags(tags) },
  });
}

export async function reopenTask(userId: string, id: string) {
  await db.task.updateMany({ where: { id, userId }, data: { completedAt: null } });
}

export async function deleteTask(userId: string, id: string) {
  await db.task.deleteMany({ where: { id, userId } });
}

/** Completing a task twice keeps the first completion time. */
export async function completeTask(userId: string, id: string): Promise<Task> {
  await db.task.updateMany({
    where: { id, userId, completedAt: null },
    data: { completedAt: new Date() },
  });
  const task = await db.task.findFirst({ where: { id, userId } });
  if (!task) {
    throw new NotFoundError(`There is no task with id "${id}". Use list_tasks to find it.`);
  }
  return task;
}

export const formatDay = (date: Date | null) => date?.toISOString().slice(0, 10) ?? null;
