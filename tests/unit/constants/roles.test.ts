import { describe, it, expect } from "vitest";
import {
  ROLES,
  ROLE_GROUPS,
  ROLE_ASSIGNMENTS,
} from "~~/server/constants/roles";

describe("ROLE_GROUPS", () => {
  it("ADMINS contains only superadmin and admin", () => {
    expect([...ROLE_GROUPS.ADMINS]).toEqual([ROLES.SUPERADMIN, ROLES.ADMIN]);
  });

  it("MANAGEMENT adds the manager to the admins", () => {
    expect([...ROLE_GROUPS.MANAGEMENT]).toEqual([
      ROLES.SUPERADMIN,
      ROLES.ADMIN,
      ROLES.MANAGER,
    ]);
  });

  it("MANAGEMENT does not contain the worker", () => {
    expect(ROLE_GROUPS.MANAGEMENT).not.toContain(ROLES.WORKER);
  });

  it("ALL contains every role", () => {
    expect([...ROLE_GROUPS.ALL].sort()).toEqual(Object.values(ROLES).sort());
  });
});

describe("ROLE_ASSIGNMENTS (who can assign which role)", () => {
  it("superadmin can assign admin, manager and worker", () => {
    expect([...ROLE_ASSIGNMENTS[ROLES.SUPERADMIN]]).toEqual([
      ROLES.ADMIN,
      ROLES.MANAGER,
      ROLES.WORKER,
    ]);
  });

  it("admin can assign only manager and worker", () => {
    expect([...ROLE_ASSIGNMENTS[ROLES.ADMIN]]).toEqual([
      ROLES.MANAGER,
      ROLES.WORKER,
    ]);
  });

  it("manager cannot assign any role", () => {
    expect(ROLE_ASSIGNMENTS[ROLES.MANAGER]).toHaveLength(0);
  });

  it("worker cannot assign any role", () => {
    expect(ROLE_ASSIGNMENTS[ROLES.WORKER]).toHaveLength(0);
  });

  it("nobody can assign the superadmin role", () => {
    for (const assignable of Object.values(ROLE_ASSIGNMENTS)) {
      expect(assignable).not.toContain(ROLES.SUPERADMIN);
    }
  });

  it("only superadmin can assign the admin role", () => {
    const rolesThatCanAssignAdmin = Object.entries(ROLE_ASSIGNMENTS)
      .filter(([, assignable]) => assignable.includes(ROLES.ADMIN))
      .map(([role]) => role);

    expect(rolesThatCanAssignAdmin).toEqual([ROLES.SUPERADMIN]);
  });
});
