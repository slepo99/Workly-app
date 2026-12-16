import { describe, it, expect } from "vitest";
import {
  createProjectMemberSchema,
  updateProjectMemberRoleSchema,
} from "~~/server/validation/project-members.schema";

const projectId = crypto.randomUUID();

describe("createProjectMemberSchema", () => {
  it("accepts one member", () => {
    const result = createProjectMemberSchema.safeParse({
      projectId,
      members: [{ userId: crypto.randomUUID(), role: "developer" }],
    });

    expect(result.success).toBe(true);
  });

  it("accepts several different members", () => {
    const result = createProjectMemberSchema.safeParse({
      projectId,
      members: [
        { userId: crypto.randomUUID(), role: "developer" },
        { userId: crypto.randomUUID(), role: "tester" },
      ],
    });

    expect(result.success).toBe(true);
  });

  it("rejects an empty members list", () => {
    const result = createProjectMemberSchema.safeParse({
      projectId,
      members: [],
    });

    expect(result.success).toBe(false);
  });

  it("rejects the same user listed twice", () => {
    const userId = crypto.randomUUID();

    const result = createProjectMemberSchema.safeParse({
      projectId,
      members: [
        { userId, role: "developer" },
        { userId, role: "tester" },
      ],
    });

    expect(result.success).toBe(false);
  });

  it("explains that duplicates are not allowed", () => {
    const userId = crypto.randomUUID();

    const result = createProjectMemberSchema.safeParse({
      projectId,
      members: [
        { userId, role: "developer" },
        { userId, role: "tester" },
      ],
    });

    expect(result.success).toBe(false);

    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe(
        "Duplicate users are not allowed",
      );
    }
  });

  it("rejects a projectId that is not a UUID", () => {
    const result = createProjectMemberSchema.safeParse({
      projectId: "123",
      members: [{ userId: crypto.randomUUID(), role: "developer" }],
    });

    expect(result.success).toBe(false);
  });

  it("rejects a member userId that is not a UUID", () => {
    const result = createProjectMemberSchema.safeParse({
      projectId,
      members: [{ userId: "123", role: "developer" }],
    });

    expect(result.success).toBe(false);
  });

  it("rejects an empty role", () => {
    const result = createProjectMemberSchema.safeParse({
      projectId,
      members: [{ userId: crypto.randomUUID(), role: "" }],
    });

    expect(result.success).toBe(false);
  });

  it("rejects a role longer than 50 characters", () => {
    const result = createProjectMemberSchema.safeParse({
      projectId,
      members: [{ userId: crypto.randomUUID(), role: "a".repeat(51) }],
    });

    expect(result.success).toBe(false);
  });

  it("rejects a missing members field", () => {
    const result = createProjectMemberSchema.safeParse({ projectId });

    expect(result.success).toBe(false);
  });
});

describe("updateProjectMemberRoleSchema", () => {
  const validUpdate = {
    projectId,
    userId: crypto.randomUUID(),
    role: "designer",
  };

  it("accepts a valid update", () => {
    const result = updateProjectMemberRoleSchema.safeParse(validUpdate);

    expect(result.success).toBe(true);
  });

  it.each(["projectId", "userId", "role"])("rejects a missing %s", (field) => {
    const { [field]: _removed, ...rest } = validUpdate as Record<
      string,
      string
    >;

    const result = updateProjectMemberRoleSchema.safeParse(rest);

    expect(result.success).toBe(false);
  });

  it("rejects an empty role", () => {
    const result = updateProjectMemberRoleSchema.safeParse({
      ...validUpdate,
      role: "",
    });

    expect(result.success).toBe(false);
  });
});
