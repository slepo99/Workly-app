import { describe, it, expect } from "vitest";
import { count, eq } from "drizzle-orm";
import { db } from "~~/server/db";
import { users, projects, projectMembers, tasks } from "~~/server/db/schema";
import { resetDatabase } from "./helpers/db";
import {
  createTestUser,
  createTestProject,
  addProjectMember,
  createTestTask,
} from "./helpers/factories";

async function countRows(table: typeof users | typeof projects | typeof tasks) {
  const [row] = await db.select({ value: count() }).from(table);

  return row!.value;
}

describe("test database", () => {
  it("has the tables from the migrations and starts empty", async () => {
    expect(await countRows(users)).toBe(0);
    expect(await countRows(projects)).toBe(0);
    expect(await countRows(tasks)).toBe(0);
  });

  it("saves and reads back a user created by the factory", async () => {
    const created = await createTestUser({ name: "Anna", role: "manager" });

    const [found] = await db
      .select()
      .from(users)
      .where(eq(users.id, created.id));

    expect(found?.name).toBe("Anna");
    expect(found?.role).toBe("manager");
  });

  it("gives every factory user a different email", async () => {
    const first = await createTestUser();
    const second = await createTestUser();

    expect(first.email).not.toBe(second.email);
  });

  it("resetDatabase removes rows from every table", async () => {
    const user = await createTestUser();
    const project = await createTestProject();
    await addProjectMember(project.id, user.id);
    await createTestTask(project.id);

    await resetDatabase();

    expect(await countRows(users)).toBe(0);
    expect(await countRows(projects)).toBe(0);
    expect(await countRows(tasks)).toBe(0);

    const [members] = await db.select({ value: count() }).from(projectMembers);

    expect(members?.value).toBe(0);
  });
});

// These are things a mocked database could never check:
// the real database enforces them.
describe("rules enforced by the database itself", () => {
  it("rejects two users with the same email", async () => {
    await createTestUser({ email: "same@test.local" });

    await expect(
      createTestUser({ email: "same@test.local" }),
    ).rejects.toThrow();
  });

  it("rejects the same user added twice to one project", async () => {
    const user = await createTestUser();
    const project = await createTestProject();
    await addProjectMember(project.id, user.id);

    await expect(addProjectMember(project.id, user.id)).rejects.toThrow();
  });

  it("deletes the tasks of a project together with the project", async () => {
    const project = await createTestProject();
    await createTestTask(project.id);
    await createTestTask(project.id);

    await db.delete(projects).where(eq(projects.id, project.id));

    expect(await countRows(tasks)).toBe(0);
  });
});
