
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";

import { useUsersApi } from "~/composables/api/useUsersApi";
import { USERS_PAGINATION } from "~/constants/api";
import { ROLES } from "~/constants/roles";

import type {
  UserModel,
  UsersModelResponse,
  UsersStatsModel,
  UserPersonalStatsModel,
  UserUpdateModel,
} from "~/composables/api/useUsersApi/types";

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

function createUser(): UserModel {
  return {
    id: "user-1",
    name: "Anna",
    email: "anna@example.com",
    role: ROLES.WORKER,
    position: "Developer",
    avatar: "https://example.com/avatar.png",
    createdAt: "2026-01-01T10:00:00",
  };
}

function createUsersStats(): UsersStatsModel {
  return {
    totalUsers: 20,
    totalAdmins: 2,
    totalManagers: 3,
    totalWorkers: 15,
  };
}

function createUserPersonalStats(): UserPersonalStatsModel {
  return {
    proejctsCount: 5,
    activeTasks: 3,
    completedTasks: 10,
    pendingTasks: 2,
    totalTasks: 15,
    tasksCompletitionRate: 67,
  };
}

describe("useUsersApi", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("getUsers", () => {
    it("sends request with default pagination and filters", async () => {
      const response: UsersModelResponse = {
        page: USERS_PAGINATION.PAGE,
        limit: USERS_PAGINATION.LIMIT,
        total: 1,
        totalPages: 1,
        users: [createUser()],
      };

      mocks.$api.mockResolvedValue(response);

      const { getUsers } = useUsersApi();

      const result = await getUsers({});

      expect(mocks.$api).toHaveBeenCalledWith("/users", {
        signal: undefined,
        query: {
          page: USERS_PAGINATION.PAGE,
          limit: USERS_PAGINATION.LIMIT,
          search: "",
        },
      });

      expect(result).toEqual(response);
    });

    it("sends request with custom pagination, search and signal", async () => {
      const response: UsersModelResponse = {
        page: 2,
        limit: 10,
        total: 15,
        totalPages: 2,
        users: [createUser()],
      };

      const controller = new AbortController();

      mocks.$api.mockResolvedValue(response);

      const { getUsers } = useUsersApi();

      const result = await getUsers({
        page: 2,
        limit: 10,
        search: "Anna",
        signal: controller.signal,
      });

      expect(mocks.$api).toHaveBeenCalledWith("/users", {
        signal: controller.signal,
        query: {
          page: 2,
          limit: 10,
          search: "Anna",
        },
      });

      expect(result).toEqual(response);
    });
  });

  describe("deleteUser", () => {
    it("sends DELETE request with user ID", async () => {
      mocks.$api.mockResolvedValue(undefined);

      const { deleteUser } = useUsersApi();

      await deleteUser("user-1");

      expect(mocks.$api).toHaveBeenCalledWith("/users/user-1", {
        method: "DELETE",
      });
    });
  });

  describe("getUsersStats", () => {
    it("sends GET request to retrieve users statistics", async () => {
      const stats = createUsersStats();

      mocks.$api.mockResolvedValue(stats);

      const { getUsersStats } = useUsersApi();

      const result = await getUsersStats();

      expect(mocks.$api).toHaveBeenCalledWith("/users/stats");
      expect(result).toEqual(stats);
    });
  });

  describe("getUserById", () => {
    it("sends GET request for a specific user", async () => {
      const user = createUser();

      mocks.$api.mockResolvedValue(user);

      const { getUserById } = useUsersApi();

      const result = await getUserById("user-1");

      expect(mocks.$api).toHaveBeenCalledWith("/users/user-1");
      expect(result).toEqual(user);
    });
  });

  describe("getUserPersonalStats", () => {
    it("sends GET request for personal user statistics", async () => {
      const stats = createUserPersonalStats();

      mocks.$api.mockResolvedValue(stats);

      const { getUserPersonalStats } = useUsersApi();

      const result = await getUserPersonalStats("user-1");

      expect(mocks.$api).toHaveBeenCalledWith(
        "/users/user-1/personal-stats",
      );

      expect(result).toEqual(stats);
    });
  });

  describe("updateUser", () => {
    it("sends PATCH request with user update data", async () => {
      const data: UserUpdateModel = {
        name: "Anna Updated",
        email: "anna.updated@example.com",
        position: "Senior Developer",
        avatar: "https://example.com/new-avatar.png",
      };

      const updatedUser = {
        ...createUser(),
        ...data,
      };

      mocks.$api.mockResolvedValue(updatedUser);

      const { updateUser } = useUsersApi();

      const result = await updateUser("user-1", data);

      expect(mocks.$api).toHaveBeenCalledWith("/users/user-1", {
        method: "PATCH",
        body: data,
      });

      expect(result).toEqual(updatedUser);
    });
  });

  describe("updateUserRole", () => {
    it("sends PATCH request with user ID and new role", async () => {
      const updatedUser = {
        ...createUser(),
        role: ROLES.MANAGER,
      };

      mocks.$api.mockResolvedValue(updatedUser);

      const { updateUserRole } = useUsersApi();

      const result = await updateUserRole("user-1", ROLES.MANAGER);

      expect(mocks.$api).toHaveBeenCalledWith(
        "/users/user-1/role",
        {
          method: "PATCH",
          body: {
            role: ROLES.MANAGER,
          },
        },
      );

      expect(result).toEqual(updatedUser);
    });
  });
});
