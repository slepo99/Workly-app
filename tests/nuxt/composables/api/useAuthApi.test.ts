import { beforeEach, describe, expect, it, vi } from "vitest";

import { useAuthApi } from "~/composables/api/useAuthApi";

import type {
  AuthUser,
  Login,
  Register,
} from "~/composables/api/useAuthApi/types";

const mocks = vi.hoisted(() => {
  const $api = vi.fn();

  const $fetch = Object.assign(vi.fn(), {
    create: vi.fn(() => $api),
  });

  return {
    $api,
    $fetch,
  };
});

mockNuxtImport("$fetch", () => mocks.$fetch);

function createUser(): AuthUser {
  return {
    id: "user-1",
    name: "Anna",
    email: "anna@example.com",
    role: "worker",
    position: "Developer",
    avatar: "https://example.com/avatar.png",
    createdAt: "2026-01-01T10:00:00",
  };
}

describe("useAuthApi", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("login", () => {
    it("sends POST request with credentials", async () => {
      const credentials: Login = {
        email: "anna@example.com",
        password: "password123",
      };

      const user = createUser();

      mocks.$api.mockResolvedValue(user);

      const { login } = useAuthApi();

      const result = await login(credentials);

      expect(mocks.$api).toHaveBeenCalledWith("/auth/login", {
        method: "POST",
        body: credentials,
      });

      expect(result).toEqual(user);
    });
  });

  describe("getMe", () => {
    it("sends request to get the current user", async () => {
      const user = createUser();

      mocks.$api.mockResolvedValue(user);

      const { getMe } = useAuthApi();

      const result = await getMe();

      expect(mocks.$api).toHaveBeenCalledWith("/auth/me");

      expect(result).toEqual(user);
    });
  });

  describe("logout", () => {
    it("sends POST request to logout", async () => {
      mocks.$api.mockResolvedValue(undefined);

      const { logout } = useAuthApi();

      await logout();

      expect(mocks.$api).toHaveBeenCalledWith("/auth/logout", {
        method: "POST",
      });
    });
  });

  describe("register", () => {
    it("sends POST request with registration data", async () => {
      const data: Register = {
        name: "Anna",
        email: "anna@example.com",
        password: "password123",
      };

      const user = createUser();

      mocks.$api.mockResolvedValue(user);

      const { register } = useAuthApi();

      const result = await register(data);

      expect(mocks.$api).toHaveBeenCalledWith("/auth/register", {
        method: "POST",
        body: data,
      });

      expect(result).toEqual(user);
    });
  });
});
function mockNuxtImport(arg0: string, arg1: unknown) {
  throw new Error("Function not implemented.");
}
