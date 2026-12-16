import { describe, it, expect, beforeEach, vi } from "vitest";
import { createError } from "h3";
import { requireRole } from "~~/server/utils/requireRole";
import { getUserById } from "~~/server/services/users.service";
import { verifyJwt } from "~~/server/utils/jwt";
import { ROLE_GROUPS, ROLES } from "~~/server/constants/roles";

// Replace the real modules with fakes: no database and no real tokens needed.
// vi.mock calls are moved to the top of the file automatically by Vitest.
vi.mock("~~/server/services/users.service", () => ({
  getUserById: vi.fn(),
}));

vi.mock("~~/server/utils/jwt", () => ({
  verifyJwt: vi.fn(),
}));

const getUserByIdMock = vi.mocked(getUserById);
const verifyJwtMock = vi.mocked(verifyJwt);

function createFakeEvent(cookie?: string) {
  return {
    node: { req: { headers: cookie ? { cookie } : {} } },
  } as any;
}

function createUser(role: string) {
  return {
    id: "user-1",
    name: "Test User",
    email: "test@example.com",
    role,
  } as any;
}

beforeEach(() => {
  vi.resetAllMocks();
  // requireRole uses the Nitro auto-import createError, which does not exist in plain Node
  vi.stubGlobal("createError", createError);
});

describe("requireRole", () => {
  describe("authentication", () => {
    it("rejects with 401 when the auth_token cookie is missing", async () => {
      const event = createFakeEvent();

      await expect(requireRole(event, ROLE_GROUPS.ALL)).rejects.toMatchObject({
        statusCode: 401,
        statusMessage: "Unauthorized",
      });
    });

    it("does not touch the token or the database when the cookie is missing", async () => {
      const event = createFakeEvent();

      await expect(requireRole(event, ROLE_GROUPS.ALL)).rejects.toThrow();

      expect(verifyJwtMock).not.toHaveBeenCalled();
      expect(getUserByIdMock).not.toHaveBeenCalled();
    });

    it("reads the token from the auth_token cookie among other cookies", async () => {
      const event = createFakeEvent("theme=dark; auth_token=abc123; lang=en");
      verifyJwtMock.mockResolvedValue({ userId: "user-1" });
      getUserByIdMock.mockResolvedValue(createUser(ROLES.WORKER));

      await requireRole(event, ROLE_GROUPS.ALL);

      expect(verifyJwtMock).toHaveBeenCalledWith("abc123");
    });

    it("passes through the 401 error when the token is invalid", async () => {
      const event = createFakeEvent("auth_token=broken");
      verifyJwtMock.mockRejectedValue(
        createError({
          statusCode: 401,
          statusMessage: "Invalid or expired token",
        }),
      );

      await expect(requireRole(event, ROLE_GROUPS.ALL)).rejects.toMatchObject({
        statusCode: 401,
        statusMessage: "Invalid or expired token",
      });
    });

    it("rejects with 401 when the token payload has no string userId", async () => {
      const event = createFakeEvent("auth_token=abc");
      verifyJwtMock.mockResolvedValue({ userId: 123 });

      await expect(requireRole(event, ROLE_GROUPS.ALL)).rejects.toMatchObject({
        statusCode: 401,
        statusMessage: "Invalid token",
      });

      expect(getUserByIdMock).not.toHaveBeenCalled();
    });

    it("rejects with 401 when the user no longer exists", async () => {
      const event = createFakeEvent("auth_token=abc");
      verifyJwtMock.mockResolvedValue({ userId: "user-1" });
      getUserByIdMock.mockResolvedValue(undefined as any);

      await expect(requireRole(event, ROLE_GROUPS.ALL)).rejects.toMatchObject({
        statusCode: 401,
        statusMessage: "User not found",
      });
    });

    it("looks up the user by the userId from the token", async () => {
      const event = createFakeEvent("auth_token=abc");
      verifyJwtMock.mockResolvedValue({ userId: "user-42" });
      getUserByIdMock.mockResolvedValue(createUser(ROLES.WORKER));

      await requireRole(event, ROLE_GROUPS.ALL);

      expect(getUserByIdMock).toHaveBeenCalledWith("user-42");
    });
  });

  describe("authorization", () => {
    it("returns the user when the role is allowed", async () => {
      const event = createFakeEvent("auth_token=abc");
      const user = createUser(ROLES.ADMIN);
      verifyJwtMock.mockResolvedValue({ userId: "user-1" });
      getUserByIdMock.mockResolvedValue(user);

      const result = await requireRole(event, ROLE_GROUPS.ADMINS);

      expect(result).toBe(user);
    });

    it("rejects with 403 when the role is not allowed", async () => {
      const event = createFakeEvent("auth_token=abc");
      verifyJwtMock.mockResolvedValue({ userId: "user-1" });
      getUserByIdMock.mockResolvedValue(createUser(ROLES.WORKER));

      await expect(
        requireRole(event, ROLE_GROUPS.ADMINS),
      ).rejects.toMatchObject({
        statusCode: 403,
        statusMessage: "Forbidden",
      });
    });

    it("allows a manager where management roles are required", async () => {
      const event = createFakeEvent("auth_token=abc");
      verifyJwtMock.mockResolvedValue({ userId: "user-1" });
      getUserByIdMock.mockResolvedValue(createUser(ROLES.MANAGER));

      await expect(
        requireRole(event, ROLE_GROUPS.MANAGEMENT),
      ).resolves.toBeDefined();
    });

    it("rejects a worker where management roles are required", async () => {
      const event = createFakeEvent("auth_token=abc");
      verifyJwtMock.mockResolvedValue({ userId: "user-1" });
      getUserByIdMock.mockResolvedValue(createUser(ROLES.WORKER));

      await expect(
        requireRole(event, ROLE_GROUPS.MANAGEMENT),
      ).rejects.toMatchObject({ statusCode: 403 });
    });
  });

  describe("role source", () => {
    it("uses the role from the database, not the one stored in the token", async () => {
      const event = createFakeEvent("auth_token=abc");
      // The token still says admin, but the user was demoted to worker in the database
      verifyJwtMock.mockResolvedValue({ userId: "user-1", role: ROLES.ADMIN });
      getUserByIdMock.mockResolvedValue(createUser(ROLES.WORKER));

      await expect(
        requireRole(event, ROLE_GROUPS.ADMINS),
      ).rejects.toMatchObject({ statusCode: 403 });
    });

    it("grants access after a promotion even if the token has the old role", async () => {
      const event = createFakeEvent("auth_token=abc");
      verifyJwtMock.mockResolvedValue({ userId: "user-1", role: ROLES.WORKER });
      getUserByIdMock.mockResolvedValue(createUser(ROLES.ADMIN));

      await expect(
        requireRole(event, ROLE_GROUPS.ADMINS),
      ).resolves.toBeDefined();
    });
  });
});
