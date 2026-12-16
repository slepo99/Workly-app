import { describe, it, expect } from "vitest";
import {
  createUserSchema,
  updateUserSchema,
  updateUserRoleSchema,
} from "~~/server/validation/users.schema";

const validUser = { name: "Anna Smith", email: "anna@example.com" };

describe("createUserSchema", () => {
  it("accepts a user with only name and email", () => {
    const result = createUserSchema.safeParse(validUser);

    expect(result.success).toBe(true);
  });

  it("accepts a user with all fields", () => {
    const result = createUserSchema.safeParse({
      ...validUser,
      position: "Designer",
      avatar: "https://example.com/avatar.png",
    });

    expect(result.success).toBe(true);
  });

  it("rejects an empty name", () => {
    const result = createUserSchema.safeParse({ ...validUser, name: "" });

    expect(result.success).toBe(false);
  });

  it("rejects a name longer than 100 characters", () => {
    const result = createUserSchema.safeParse({
      ...validUser,
      name: "a".repeat(101),
    });

    expect(result.success).toBe(false);
  });

  it("rejects an invalid email", () => {
    const result = createUserSchema.safeParse({
      ...validUser,
      email: "not-an-email",
    });

    expect(result.success).toBe(false);
  });

  it("rejects a missing email", () => {
    const result = createUserSchema.safeParse({ name: "Anna Smith" });

    expect(result.success).toBe(false);
  });

  it("accepts null as position and avatar", () => {
    const result = createUserSchema.safeParse({
      ...validUser,
      position: null,
      avatar: null,
    });

    expect(result.success).toBe(true);
  });

  it("rejects a position longer than 100 characters", () => {
    const result = createUserSchema.safeParse({
      ...validUser,
      position: "a".repeat(101),
    });

    expect(result.success).toBe(false);
  });

  it("rejects an avatar that is not a URL", () => {
    const result = createUserSchema.safeParse({
      ...validUser,
      avatar: "not-a-url",
    });

    expect(result.success).toBe(false);
  });

  it("accepts an avatar URL of exactly 500 characters", () => {
    const prefix = "https://example.com/";
    const result = createUserSchema.safeParse({
      ...validUser,
      avatar: prefix + "a".repeat(500 - prefix.length),
    });

    expect(result.success).toBe(true);
  });

  it("rejects an avatar URL longer than 500 characters", () => {
    const prefix = "https://example.com/";
    const result = createUserSchema.safeParse({
      ...validUser,
      avatar: prefix + "a".repeat(501 - prefix.length),
    });

    expect(result.success).toBe(false);
  });

  it("does not let a role be set through the user fields", () => {
    const result = createUserSchema.safeParse({ ...validUser, role: "admin" });

    expect(result.success).toBe(true);

    if (result.success) {
      expect(result.data).not.toHaveProperty("role");
    }
  });
});

describe("updateUserSchema", () => {
  it("accepts a partial update", () => {
    const result = updateUserSchema.safeParse({ position: "Lead" });

    expect(result.success).toBe(true);
  });

  it("accepts an empty object", () => {
    const result = updateUserSchema.safeParse({});

    expect(result.success).toBe(true);
  });

  it("still validates the fields that were provided", () => {
    const result = updateUserSchema.safeParse({ email: "broken" });

    expect(result.success).toBe(false);
  });

  it("does not let a role be changed through the profile update", () => {
    const result = updateUserSchema.safeParse({ role: "superadmin" });

    expect(result.success).toBe(true);

    if (result.success) {
      expect(result.data).not.toHaveProperty("role");
    }
  });
});

describe("updateUserRoleSchema", () => {
  it.each(["admin", "manager", "worker"])("accepts the role %s", (role) => {
    const result = updateUserRoleSchema.safeParse({ role });

    expect(result.success).toBe(true);
  });

  it("rejects the superadmin role", () => {
    const result = updateUserRoleSchema.safeParse({ role: "superadmin" });

    expect(result.success).toBe(false);
  });

  it("rejects an unknown role", () => {
    const result = updateUserRoleSchema.safeParse({ role: "boss" });

    expect(result.success).toBe(false);
  });

  it("rejects a missing role", () => {
    const result = updateUserRoleSchema.safeParse({});

    expect(result.success).toBe(false);
  });
});
