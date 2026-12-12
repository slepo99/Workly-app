import { and, asc, eq } from "drizzle-orm";
import { db } from "~~/server/db";
import { taskComments, tasks, users } from "~~/server/db/schema";
import { getTaskAccessCondition } from "../policies/task.policy";
import type { Role } from "~~/server/constants/roles";

export async function getTaskComments(
  taskId: string,
  userId: string,
  role: Role,
) {
  const accessCondition = getTaskAccessCondition(userId, role);

  const [availableTask] = await db
    .select({ id: tasks.id })
    .from(tasks)
    .where(and(eq(tasks.id, taskId), accessCondition))
    .limit(1);

  if (!availableTask) {
    return null;
  }

  return await db
    .select({
      id: taskComments.id,
      content: taskComments.content,
      createdAt: taskComments.createdAt,
      user: {
        id: users.id,
        name: users.name,
        avatar: users.avatar,
      },
    })
    .from(taskComments)
    .innerJoin(users, eq(taskComments.userId, users.id))
    .where(eq(taskComments.taskId, taskId))
    .orderBy(asc(taskComments.createdAt));
}

export async function createTaskComment(
  taskId: string,
  userId: string,
  role: Role,
  content: string,
) {
  const accessCondition = getTaskAccessCondition(userId, role);

  const [availableTask] = await db
    .select({ id: tasks.id })
    .from(tasks)
    .where(and(eq(tasks.id, taskId), accessCondition))
    .limit(1);

  if (!availableTask) {
    return null;
  }

  const [comment] = await db
    .insert(taskComments)
    .values({
      taskId,
      userId,
      content,
    })
    .returning({
      id: taskComments.id,
    });

  if (!comment) {
    throw createError({
      statusCode: 500,
      statusMessage: "Failed to create comment",
    });
  }
  const [createdComment] = await db
    .select({
      id: taskComments.id,
      content: taskComments.content,
      createdAt: taskComments.createdAt,
      user: {
        id: users.id,
        name: users.name,
        avatar: users.avatar,
      },
    })
    .from(taskComments)
    .innerJoin(users, eq(taskComments.userId, users.id))
    .where(eq(taskComments.id, comment.id))
    .limit(1);

  return createdComment;
}

export async function updateTaskComment(
  taskId: string,
  commentId: string,
  userId: string,
  role: Role,
  content: string,
) {
  const accessCondition = getTaskAccessCondition(userId, role);

  const [availableTask] = await db
    .select({ id: tasks.id })
    .from(tasks)
    .where(and(eq(tasks.id, taskId), accessCondition))
    .limit(1);

  if (!availableTask) return null;

  const [comment] = await db
    .update(taskComments)
    .set({ content })
    .where(
      and(
        eq(taskComments.id, commentId),
        eq(taskComments.taskId, taskId),
        eq(taskComments.userId, userId),
      ),
    )
    .returning({ id: taskComments.id });

  if (!comment) return null;

  const [updatedComment] = await db
    .select({
      id: taskComments.id,
      content: taskComments.content,
      createdAt: taskComments.createdAt,
      user: {
        id: users.id,
        name: users.name,
        avatar: users.avatar,
      },
    })
    .from(taskComments)
    .innerJoin(users, eq(taskComments.userId, users.id))
    .where(eq(taskComments.id, comment.id))
    .limit(1);

  return updatedComment;
}

export async function deleteTaskComment(
  taskId: string,
  commentId: string,
  userId: string,
  role: Role,
) {
  const accessCondition = getTaskAccessCondition(userId, role);

  const [availableTask] = await db
    .select({ id: tasks.id })
    .from(tasks)
    .where(and(eq(tasks.id, taskId), accessCondition))
    .limit(1);

  if (!availableTask) return null;

  const [deletedComment] = await db
    .delete(taskComments)
    .where(
      and(
        eq(taskComments.id, commentId),
        eq(taskComments.taskId, taskId),
        eq(taskComments.userId, userId),
      ),
    )
    .returning({ id: taskComments.id });

  return deletedComment ?? null;
}
