import { db } from "~~/server/db";
import {
  tasks,
  projects,
  users,
  projectMembers,
  taskAssignees,
} from "~~/server/db/schema";
import { eq, and, count, desc, inArray } from "drizzle-orm";
import {
  getTaskAssignees,
  getTaskAssigneesByTaskIds,
} from "./task-assignees.service";
import { ROLES, type Role } from "~~/server/constants/roles";
import type { TaskSort } from "../constants/taskSort";
import { getTaskAccessCondition } from "../policies/task.policy";
import {
  getProjectAccessCondition,
  hasProjectAccess,
} from "../policies/project.policy";
import {
  createTaskLogs,
  type DbTransaction,
  type TaskLogChange,
} from "~~/server/services/taskLogs.service";

const TASK_FIELDS = [
  "projectId",
  "title",
  "description",
  "status",
  "startDate",
  "endDate",
] as const;

type TaskField = (typeof TASK_FIELDS)[number];

type UpdateTaskInput = {
  projectId?: string;
  assigneeIds?: string[];
  title?: string;
  description?: string;
  status?: string;
  startDate?: Date;
  endDate?: Date;
};

export async function createTask(
  data: {
    projectId: string;
    assigneeIds?: string[];
    title: string;
    description?: string;
    status?: string;
    startDate?: Date;
    endDate?: Date;
  },
  userId: string,
  role: Role,
) {
  if (
    data.startDate &&
    data.endDate &&
    data.startDate.getTime() > data.endDate.getTime()
  ) {
    throw createError({
      statusCode: 400,
      statusMessage: "End date must be on or after start date",
    });
  }

  return db.transaction(async (tx) => {
    const [project] = await tx
      .select({ id: projects.id })
      .from(projects)
      .where(
        and(
          eq(projects.id, data.projectId),
          getProjectAccessCondition(userId, role),
        ),
      );

    if (!project) {
      throw createError({
        statusCode: 404,
        statusMessage: "Project not found",
      });
    }

    const assigneeIds = data.assigneeIds ?? [];
    const uniqueAssigneeIds = [...new Set(assigneeIds)];

    if (uniqueAssigneeIds.length) {
      const assigneeRows = await tx
        .select({
          id: users.id,
          projectMemberId: projectMembers.userId,
        })
        .from(users)
        .leftJoin(
          projectMembers,
          and(
            eq(projectMembers.userId, users.id),
            eq(projectMembers.projectId, data.projectId),
          ),
        )
        .where(inArray(users.id, uniqueAssigneeIds));

      const assigneeById = new Map(
        assigneeRows.map((row) => [row.id, row.projectMemberId]),
      );

      for (const assigneeId of assigneeIds) {
        if (!assigneeById.has(assigneeId)) {
          throw createError({
            statusCode: 404,
            statusMessage: "User not found",
          });
        }

        if (!assigneeById.get(assigneeId)) {
          throw createError({
            statusCode: 400,
            statusMessage: "User is not a member of this project",
          });
        }
      }
    }

    const [task] = await tx
      .insert(tasks)
      .values({
        projectId: data.projectId,
        title: data.title,
        description: data.description,
        status: data.status,
        startDate: data.startDate,
        endDate: data.endDate,
      })
      .returning();

    if (!task) {
      throw createError({
        statusCode: 500,
        statusMessage: "Failed to create task",
      });
    }

    if (assigneeIds.length) {
      await tx.insert(taskAssignees).values(
        assigneeIds.map((assigneeId) => ({
          taskId: task.id,
          userId: assigneeId,
        })),
      );
    }

    const assignees = await tx
      .select({
        id: users.id,
        name: users.name,
        avatar: users.avatar,
      })
      .from(taskAssignees)
      .innerJoin(users, eq(taskAssignees.userId, users.id))
      .where(eq(taskAssignees.taskId, task.id));

    return {
      ...task,
      assignees,
    };
  });
}
export async function getTasks(
  userId: string,
  role: Role,
  page: number,
  limit: number,
  sort: TaskSort,
) {
  const offset = (page - 1) * limit;
  const sortColumn = tasks[sort];

  const accessCondition = getTaskAccessCondition(userId, role);

  const [totalResult, taskList] = await Promise.all([
    db
      .select({
        count: count(),
      })
      .from(tasks)
      .where(accessCondition),

    db
      .select({
        id: tasks.id,
        projectId: tasks.projectId,
        title: tasks.title,
        description: tasks.description,
        status: tasks.status,
        startDate: tasks.startDate,
        endDate: tasks.endDate,
        createdAt: tasks.createdAt,
        updatedAt: tasks.updatedAt,
      })
      .from(tasks)
      .where(accessCondition)
      .orderBy(desc(sortColumn))
      .limit(limit)
      .offset(offset),
  ]);

  const total = totalResult[0]?.count ?? 0;

  const assigneesByTaskId = await getTaskAssigneesByTaskIds(
    taskList.map((task) => task.id),
  );

  const tasksWithAssignees = taskList.map((task) => ({
    ...task,
    assignees: assigneesByTaskId.get(task.id) ?? [],
  }));

  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
    tasks: tasksWithAssignees,
  };
}

export async function getTaskById(id: string, userId: string, role: Role) {
  const accessCondition = getTaskAccessCondition(userId, role);

  const [task] = await db
    .select({
      id: tasks.id,
      projectId: tasks.projectId,
      title: tasks.title,
      description: tasks.description,
      status: tasks.status,
      startDate: tasks.startDate,
      endDate: tasks.endDate,
      createdAt: tasks.createdAt,
      updatedAt: tasks.updatedAt,
    })
    .from(tasks)
    .where(and(eq(tasks.id, id), accessCondition));

  if (!task) {
    return undefined;
  }

  const assignees = await getTaskAssignees(task.id);

  return {
    ...task,
    assignees,
  };
}

function sameValue(left: unknown, right: unknown) {
  if (left instanceof Date && right instanceof Date) {
    return left.getTime() === right.getTime();
  }

  return left === right;
}

function toLogValue(value: unknown) {
  if (value == null) return null;

  if (value instanceof Date) return value.toISOString();

  return String(value);
}

function diffTaskFields(
  current: typeof tasks.$inferSelect,
  data: UpdateTaskInput,
) {
  const patch: Pick<UpdateTaskInput, TaskField> = {};
  const changes: TaskLogChange[] = [];

  for (const field of TASK_FIELDS) {
    const nextValue = data[field];

    if (nextValue === undefined || sameValue(current[field], nextValue)) {
      continue;
    }

    Object.assign(patch, { [field]: nextValue });
    changes.push({
      action: field,
      oldValue: toLogValue(current[field]),
      newValue: toLogValue(nextValue),
    });
  }

  return { patch, changes };
}

async function selectAssignees(tx: DbTransaction, taskId: string) {
  return tx
    .select({
      id: users.id,
      name: users.name,
      avatar: users.avatar,
    })
    .from(taskAssignees)
    .innerJoin(users, eq(taskAssignees.userId, users.id))
    .where(eq(taskAssignees.taskId, taskId));
}

async function assertUsersAreProjectMembers(
  tx: DbTransaction,
  projectId: string,
  userIds: string[],
) {
  if (!userIds.length) return;

  const memberRows = await tx
    .select({
      userId: projectMembers.userId,
    })
    .from(projectMembers)
    .where(
      and(
        eq(projectMembers.projectId, projectId),
        inArray(projectMembers.userId, userIds),
      ),
    );

  if (memberRows.length === userIds.length) return;

  const members = new Set(memberRows.map((row) => row.userId));
  const missing = userIds.filter((userId) => !members.has(userId));

  const existingUsers = await tx
    .select({ id: users.id })
    .from(users)
    .where(inArray(users.id, missing));

  const existingIds = new Set(existingUsers.map((user) => user.id));

  if (missing.some((userId) => !existingIds.has(userId))) {
    throw createError({
      statusCode: 404,
      statusMessage: "User not found",
    });
  }

  throw createError({
    statusCode: 400,
    statusMessage: "User is not a member of this project",
  });
}

async function diffAssignees(
  tx: DbTransaction,
  taskId: string,
  projectId: string,
  assigneeIds: string[] | undefined,
  projectChanged: boolean,
) {
  if (assigneeIds === undefined && !projectChanged) {
    return {
      changes: [] as TaskLogChange[],
      nextIds: undefined,
      currentIds: [] as string[],
    };
  }

  const currentAssignees = await selectAssignees(tx, taskId);
  const currentIds = currentAssignees.map((assignee) => assignee.id);

  const nextIds =
    assigneeIds === undefined ? currentIds : [...new Set(assigneeIds)];

  await assertUsersAreProjectMembers(tx, projectId, nextIds);

  if (assigneeIds === undefined) {
    return { changes: [] as TaskLogChange[], nextIds: undefined, currentIds };
  }

  const currentById = new Map(
    currentAssignees.map((assignee) => [assignee.id, assignee.name]),
  );

  const nextIdSet = new Set(nextIds);
  const addedIds = nextIds.filter((assigneeId) => !currentById.has(assigneeId));

  const addedNames = addedIds.length
    ? await tx
        .select({
          id: users.id,
          name: users.name,
        })
        .from(users)
        .where(inArray(users.id, addedIds))
    : [];

  const addedNameById = new Map(addedNames.map((user) => [user.id, user.name]));
  const changes: TaskLogChange[] = [];

  for (const assigneeId of addedIds) {
    changes.push({
      action: "assignee_added",
      oldValue: null,
      newValue: addedNameById.get(assigneeId) ?? assigneeId,
    });
  }

  for (const [assigneeId, name] of currentById) {
    if (!nextIdSet.has(assigneeId)) {
      changes.push({
        action: "assignee_removed",
        oldValue: name,
        newValue: null,
      });
    }
  }

  return { changes, nextIds, currentIds };
}

async function replaceAssignees(
  tx: DbTransaction,
  taskId: string,
  currentIds: string[],
  nextIds: string[],
) {
  const nextIdSet = new Set(nextIds);
  const currentIdSet = new Set(currentIds);

  const toRemove = currentIds.filter(
    (assigneeId) => !nextIdSet.has(assigneeId),
  );

  const toAdd = nextIds.filter((assigneeId) => !currentIdSet.has(assigneeId));

  if (toRemove.length) {
    await tx
      .delete(taskAssignees)
      .where(
        and(
          eq(taskAssignees.taskId, taskId),
          inArray(taskAssignees.userId, toRemove),
        ),
      );
  }

  if (toAdd.length) {
    await tx.insert(taskAssignees).values(
      toAdd.map((userId) => ({
        taskId,
        userId,
      })),
    );
  }
}

export async function updateTaskById(
  id: string,
  data: UpdateTaskInput,
  actorId: string,
  role: Role,
) {
  return db.transaction(async (tx) => {
    if (
      role === ROLES.WORKER &&
      Object.keys(data).some((key) => key !== "status")
    ) {
      throw createError({
        statusCode: 403,
        statusMessage: "Workers can only update task status",
      });
    }

    const [currentTask] = await tx
      .select()
      .from(tasks)
      .where(and(eq(tasks.id, id), getTaskAccessCondition(actorId, role)))
      .limit(1);

    if (!currentTask) {
      return undefined;
    }

    const projectId = data.projectId ?? currentTask.projectId;
    const projectChanged = projectId !== currentTask.projectId;

    if (projectChanged) {
      if (role === ROLES.MANAGER) {
        if (!(await hasProjectAccess(projectId, actorId, role))) {
          throw createError({
            statusCode: 404,
            statusMessage: "Project not found",
          });
        }
      } else {
        const [project] = await tx
          .select({ id: projects.id })
          .from(projects)
          .where(eq(projects.id, projectId))
          .limit(1);

        if (!project) {
          throw createError({
            statusCode: 404,
            statusMessage: "Project not found",
          });
        }
      }
    }

    const startDate = data.startDate ?? currentTask.startDate;
    const endDate = data.endDate ?? currentTask.endDate;

    if (startDate && endDate && startDate.getTime() > endDate.getTime()) {
      throw createError({
        statusCode: 400,
        statusMessage: "End date must be on or after start date",
      });
    }

    const { patch, changes: fieldChanges } = diffTaskFields(currentTask, data);

    const {
      changes: assigneeChanges,
      nextIds,
      currentIds,
    } = await diffAssignees(
      tx,
      id,
      projectId,
      data.assigneeIds,
      projectChanged,
    );

    const changes = [...fieldChanges, ...assigneeChanges];

    if (!changes.length) {
      const assignees = await selectAssignees(tx, id);

      return { ...currentTask, assignees };
    }

    const [updatedTask] = await tx
      .update(tasks)
      .set({
        ...patch,
        updatedAt: new Date(),
      })
      .where(eq(tasks.id, id))
      .returning();

    if (!updatedTask) {
      return undefined;
    }

    if (nextIds) {
      await replaceAssignees(tx, id, currentIds, nextIds);
    }

    await createTaskLogs(id, actorId, changes, tx);

    const assignees = await selectAssignees(tx, updatedTask.id);

    return {
      ...updatedTask,
      assignees,
    };
  });
}

export async function deleteTaskById(id: string, userId: string, role: Role) {
  const accessCondition = getTaskAccessCondition(userId, role);

  const result = await db
    .delete(tasks)
    .where(and(eq(tasks.id, id), accessCondition))
    .returning();

  return result[0];
}
