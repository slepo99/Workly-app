
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";

import { useUsersStore } from "~/stores/users";
import { USERS_PAGINATION } from "~/constants/api";
import { ROLES } from "~/constants/roles";

import type {
  UserModel,
  UsersModelResponse,
  UsersStatsModel,
} from "~/composables/api/useUsersApi/types";

const mocks = vi.hoisted(() => ({
  useUsersApi: vi.fn(),
}));

mockNuxtImport("useUsersApi", () => mocks.useUsersApi);

function createUser(id = "user-1"): UserModel {
  return {
    id,
    name: "Anna",
    email: "anna@example.com",
    role: ROLES.WORKER,
    position: "Developer",
    avatar: "https://example.com/avatar.png",
    createdAt: "2026-01-01T10:00:00",
  };
}

function createUsersResponse(
  overrides: Partial<UsersModelResponse> = {},
): UsersModelResponse {
  return {
    page: 1,
    limit: USERS_PAGINATION.LIMIT,
    total: 1,
    totalPages: 1,
    users: [createUser()],
    ...overrides,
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

describe("useUsersStore", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  describe("initial state", () => {
    it("initializes with default values", () => {
      const store = useUsersStore();

      expect(store.users).toEqual([]);
      expect(store.isLoading).toBe(false);
      expect(store.page).toBe(USERS_PAGINATION.PAGE);
      expect(store.total).toBe(0);
      expect(store.totalPages).toBe(0);
      expect(store.search).toBe("");
      expect(store.stats).toBeNull();
    });
  });

  describe("resetSearch", () => {
    it("resets search to an empty string", () => {
      const store = useUsersStore();

      store.search = "Anna";

      store.resetSearch();

      expect(store.search).toBe("");
    });
  });

  describe("loadAllUsers", () => {
    it("loads users using default pagination", async () => {
      const store = useUsersStore();
      const response = createUsersResponse();

      const getUsers = vi.fn().mockResolvedValue(response);

      mocks.useUsersApi.mockReturnValue({ getUsers });

      await store.loadAllUsers();

      expect(getUsers).toHaveBeenCalledWith({
        page: USERS_PAGINATION.PAGE,
        limit: USERS_PAGINATION.LIMIT,
        search: "",
        signal: expect.any(AbortSignal),
      });

      expect(store.users).toEqual(response.users);
      expect(store.page).toBe(response.page);
      expect(store.total).toBe(response.total);
      expect(store.totalPages).toBe(response.totalPages);
    });

    it("loads users using the provided page and search", async () => {
      const store = useUsersStore();

      store.search = "Anna";

      const response = createUsersResponse({
        page: 2,
        total: 15,
        totalPages: 2,
        users: [createUser("user-2")],
      });

      const getUsers = vi.fn().mockResolvedValue(response);

      mocks.useUsersApi.mockReturnValue({ getUsers });

      await store.loadAllUsers(2);

      expect(getUsers).toHaveBeenCalledWith(
        expect.objectContaining({
          page: 2,
          limit: USERS_PAGINATION.LIMIT,
          search: "Anna",
          signal: expect.any(AbortSignal),
        }),
      );

      expect(store.users).toEqual(response.users);
      expect(store.page).toBe(2);
      expect(store.total).toBe(15);
      expect(store.totalPages).toBe(2);
    });

    it("propagates errors when the request fails", async () => {
      const store = useUsersStore();
      const error = new Error("Failed to load users");

      const getUsers = vi.fn().mockRejectedValue(error);

      mocks.useUsersApi.mockReturnValue({ getUsers });

      await expect(store.loadAllUsers()).rejects.toBe(error);
    });

    it("does not update the store after cancelling a request", async () => {
      const store = useUsersStore();

      const existingUsers = [createUser("existing-user")];

      store.users = existingUsers;
      store.page = 3;
      store.total = 20;
      store.totalPages = 4;

      let resolveRequest!: (value: UsersModelResponse) => void;

      const getUsers = vi.fn(
        () =>
          new Promise<UsersModelResponse>((resolve) => {
            resolveRequest = resolve;
          }),
      );

      mocks.useUsersApi.mockReturnValue({ getUsers });

      const request = store.loadAllUsers();

      const signal = getUsers.mock.calls[0][0].signal;

      expect(signal.aborted).toBe(false);

      store.cancelUsersLoad();

      expect(signal.aborted).toBe(true);

      resolveRequest(createUsersResponse());

      await request;

      expect(store.users).toEqual(existingUsers);
      expect(store.page).toBe(3);
      expect(store.total).toBe(20);
      expect(store.totalPages).toBe(4);
    });

    it("ignores errors from cancelled requests", async () => {
      const store = useUsersStore();
      const error = new Error("Request aborted");

      let rejectRequest!: (reason: Error) => void;

      const getUsers = vi.fn(
        () =>
          new Promise<UsersModelResponse>((_, reject) => {
            rejectRequest = reject;
          }),
      );

      mocks.useUsersApi.mockReturnValue({ getUsers });

      const request = store.loadAllUsers();

      store.cancelUsersLoad();

      rejectRequest(error);

      await expect(request).resolves.toBeUndefined();
    });

    it("cancels the previous request and ignores its outdated response", async () => {
      const store = useUsersStore();

      let resolveFirstRequest!: (
        value: UsersModelResponse,
      ) => void;

      const firstResponse = new Promise<UsersModelResponse>(
        (resolve) => {
          resolveFirstRequest = resolve;
        },
      );

      const secondResponse = createUsersResponse({
        page: 2,
        total: 15,
        totalPages: 2,
        users: [createUser("user-2")],
      });

      const getUsers = vi
        .fn()
        .mockReturnValueOnce(firstResponse)
        .mockResolvedValueOnce(secondResponse);

      mocks.useUsersApi.mockReturnValue({ getUsers });

      const firstRequest = store.loadAllUsers(1);

      const firstSignal = getUsers.mock.calls[0][0].signal;

      const secondRequest = store.loadAllUsers(2);

      expect(firstSignal.aborted).toBe(true);

      await secondRequest;

      resolveFirstRequest(
        createUsersResponse({
          users: [createUser("outdated-user")],
        }),
      );

      await firstRequest;

      expect(store.users).toEqual(secondResponse.users);
      expect(store.page).toBe(2);
      expect(store.total).toBe(15);
      expect(store.totalPages).toBe(2);
    });
  });

  describe("loadUsersStats", () => {
    it("loads users statistics and updates the store", async () => {
      const store = useUsersStore();
      const stats = createUsersStats();

      const getUsersStats = vi.fn().mockResolvedValue(stats);

      mocks.useUsersApi.mockReturnValue({ getUsersStats });

      await store.loadUsersStats();

      expect(getUsersStats).toHaveBeenCalledOnce();
      expect(store.stats).toEqual(stats);
    });

    it("propagates errors when loading statistics fails", async () => {
      const store = useUsersStore();
      const error = new Error("Failed to load users statistics");

      const getUsersStats = vi.fn().mockRejectedValue(error);

      mocks.useUsersApi.mockReturnValue({ getUsersStats });

      await expect(store.loadUsersStats()).rejects.toBe(error);
    });
  });

  describe("cancelUsersLoad", () => {
    it("does nothing when there is no active request", () => {
      const store = useUsersStore();

      expect(() => store.cancelUsersLoad()).not.toThrow();
    });
  });
});
