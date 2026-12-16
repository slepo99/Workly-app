import { db } from "~~/server/db";
import {
  users,
  projects,
  projectMembers,
  tasks,
  taskAssignees,
} from "~~/server/db/schema";
import { ROLES } from "~~/server/constants/roles";

let counter = 0;

function nextNumber() {
  counter += 1;

  return counter;
}

export async function createTestUser(
  overrides: Partial<typeof users.$inferInsert> = {},
) {
  const n = nextNumber();

  const [user] = await db
    .insert(users)
    .values({
      name: `User ${n}`,
      email: `user${n}@test.local`,
      role: ROLES.WORKER,
      ...overrides,
    })
    .returning();

  return user!;
}

export async function createTestProject(
  overrides: Partial<typeof projects.$inferInsert> = {},
) {
  const n = nextNumber();

  const [project] = await db
    .insert(projects)
    .values({ name: `Project ${n}`, ...overrides })
    .returning();

  return project!;
}

export async function addProjectMember(
  projectId: string,
  userId: string,
  role = "developer",
) {
  const [member] = await db
    .insert(projectMembers)
    .values({ projectId, userId, role })
    .returning();

  return member!;
}

export async function createTestTask(
  projectId: string,
  overrides: Partial<typeof tasks.$inferInsert> = {},
) {
  const n = nextNumber();

  const [task] = await db
    .insert(tasks)
    .values({ projectId, title: `Task ${n}`, ...overrides })
    .returning();

  return task!;
}

export async function assignTask(taskId: string, userId: string) {
  const [assignment] = await db
    .insert(taskAssignees)
    .values({ taskId, userId })
    .returning();

  return assignment!;
}
