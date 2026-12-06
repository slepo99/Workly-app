//     import { asc, eq, and } from "drizzle-orm";
// import { db } from "~~/server/db";
// import { taskLogs, tasks, users } from "~~/server/db/schema";
// import { getTaskAccessCondition } from "~~/server/policies/task.policy";
// import type { Role } from "~~/server/constants/roles";

// export async function getTaskLogs(
//   taskId: string,
//   userId: string,
//   role: Role,
// ) {
//   const accessCondition = getTaskAccessCondition(userId, role);

//   const [availableTask] = await db
//     .select({ id: tasks.id })
//     .from(tasks)
//     .where(and(eq(tasks.id, taskId), accessCondition))
//     .limit(1);

//   if (!availableTask) {
//     return null;
//   }

//   return await db
//     .select({
//       id: taskLogs.id,
//       action: taskLogs.action,
//       oldValue: taskLogs.oldValue,
//       newValue: taskLogs.newValue,
//       createdAt: taskLogs.createdAt,
//       user: {
//         id: users.id,
//         name: users.name,
//         avatar: users.avatar,
//       },
//     })
//     .from(taskLogs)
//     .innerJoin(users, eq(taskLogs.userId, users.id))
//     .where(eq(taskLogs.taskId, taskId))
//     .orderBy(asc(taskLogs.createdAt));
// }
// export async function createTaskLogs(
//   taskId: string,
//   userId: string,
//   changes: {
//     action: string;
//     oldValue: string | null;
//     newValue: string | null;
//   }[],
// ) {
//   if (!changes.length) return;

//   await db.insert(taskLogs).values(
//     changes.map((change) => ({
//       taskId,
//       userId,
//       ...change,
//     })),
//   );
// }

import { asc, eq, and } from "drizzle-orm";
import { db } from "~~/server/db";
import { taskLogs, tasks, users } from "~~/server/db/schema";
import { getTaskAccessCondition } from "~~/server/policies/task.policy";
import type { Role } from "~~/server/constants/roles";

export type TaskLogChange = {
  action: string;
  oldValue: string | null;
  newValue: string | null;
};

export type DbTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

export async function getTaskLogs(taskId: string, userId: string, role: Role) {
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
      id: taskLogs.id,
      action: taskLogs.action,
      oldValue: taskLogs.oldValue,
      newValue: taskLogs.newValue,
      createdAt: taskLogs.createdAt,
      user: {
        id: users.id,
        name: users.name,
        avatar: users.avatar,
      },
    })
    .from(taskLogs)
    .innerJoin(users, eq(taskLogs.userId, users.id))
    .where(eq(taskLogs.taskId, taskId))
    .orderBy(asc(taskLogs.createdAt));
}

export async function createTaskLogs(
  taskId: string,
  userId: string,
  changes: TaskLogChange[],
  writer: typeof db | DbTransaction = db,
) {
  if (!changes.length) return;

  // tx и db оба умеют insert, но их типы в drizzle не совпадают один в один
  const client = writer as typeof db;

  await client.insert(taskLogs).values(
    changes.map((change) => ({
      taskId,
      userId,
      action: change.action,
      oldValue: change.oldValue,
      newValue: change.newValue,
    })),
  );
}
