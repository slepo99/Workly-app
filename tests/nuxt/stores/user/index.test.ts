
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";

import { useUserStore } from "~/stores/user";
import { USER_GROUPED_TASKS_PAGINATION } from "~/constants/api";
import { ROLES } from "~/constants/roles";
import { TASK_STATUSES } from "~/constants/taskStatuses";

import type {
  UserModel,
  UserPersonalStatsModel,
} from "~/composables/api/useUsersApi/types";

import type {
  GroupedTasksProjectModel,
  TasksModel,
  GroupedTasksResponseModel,
} from "~/composables/api/useTasksApi/types";

const mocks = vi.hoisted(() => ({
  useUsersApi: vi.fn(),
  useTasksApi: vi.fn(),
}));

mockNuxtImport("useUsersApi", () => mocks.useUsersApi);
mockNuxtImport("useTasksApi", () => mocks.useTasksApi);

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

function createTask(id = "task-1"): TasksModel {
  return {
    id,
    projectId: "project-1",
    title: "Implement authentication",
    description: "Authentication feature",
    status: TASK_STATUSES.PENDING,
    startDate: null,
    endDate: null,
    createdAt: "2026-01-05T10:00:00",
    updatedAt: "2026-01-05T10:00:00",
    assignees: [],
  };
}

function createGroupedProject(
  id = "project-1",
): GroupedTasksProjectModel {
  return {
    id,
    name: "Workly",
    description: "Project management platform",
    status: "active",
    image: "https://example.com/project.png",
    createdAt: "2026-01-01T10:00:00",
    updatedAt: "2026-01-05T10:00:00",
    tasks: [createTask()],
  };
}

function createPersonalStats(): UserPersonalStatsModel {
  return {
    proejctsCount: 5,
    activeTasks: 3,
    completedTasks: 10,
    pendingTasks: 2,
    totalTasks: 15,
    tasksCompletitionRate: 67,
  };
}

function createGroupedTasksResponse(
  overrides: Partial<GroupedTasksResponseModel> = {},
): GroupedTasksResponseModel {
  return {
    page: 1,
    limit: USER_GROUPED_TASKS_PAGINATION.LIMIT,
    total: 1,
    totalPages: 1,
    projects: [createGroupedProject()],
    ...overrides,
  };
}

describe("useUserStore", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  describe("initial state", () => {
    it("initializes with default values", () => {
      const store = useUserStore();

      expect(store.user).toBeNull();
      expect(store.groupedTasks).toEqual([]);
      expect(store.page).toBe(USER_GROUPED_TASKS_PAGINATION.PAGE);
      expect(store.total).toBe(0);
      expect(store.totalPages).toBe(0);
      expect(store.userStats).toBeNull();
    });
  });

  describe("loadUser", () => {
    it("loads a user and updates the store", async () => {
      const store = useUserStore();
      const user = createUser();

      const getUserById = vi.fn().mockResolvedValue(user);

      mocks.useUsersApi.mockReturnValue({
        getUserById,
      });

      await store.loadUser("user-1");

      expect(getUserById).toHaveBeenCalledWith("user-1");
      expect(store.user).toEqual(user);
    });

    it("propagates errors when loading a user fails", async () => {
      const store = useUserStore();
      const error = new Error("Failed to load user");

      const getUserById = vi.fn().mockRejectedValue(error);

      mocks.useUsersApi.mockReturnValue({
        getUserById,
      });

      await expect(store.loadUser("user-1")).rejects.toBe(error);
    });
  });

  describe("loadUserGroupedTasks", () => {
    it("loads grouped tasks and updates pagination state", async () => {
      const store = useUserStore();

      const response = createGroupedTasksResponse({
        page: 2,
        total: 15,
        totalPages: 3,
      });

      const getGroupedTasksByUserId = vi.fn().mockResolvedValue(response);

      mocks.useTasksApi.mockReturnValue({
        getGroupedTasksByUserId,
      });

      await store.loadUserGroupedTasks("user-1", 2);

      expect(getGroupedTasksByUserId).toHaveBeenCalledOnce();

      expect(getGroupedTasksByUserId).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: "user-1",
          page: 2,
          limit: USER_GROUPED_TASKS_PAGINATION.LIMIT,
          signal: expect.any(AbortSignal),
        }),
      );

      expect(store.groupedTasks).toEqual(response.projects);
      expect(store.page).toBe(2);
      expect(store.total).toBe(15);
      expect(store.totalPages).toBe(3);
    });

    it("uses the default page when no page is provided", async () => {
      const store = useUserStore();

      const getGroupedTasksByUserId = vi.fn().mockResolvedValue(
        createGroupedTasksResponse(),
      );

      mocks.useTasksApi.mockReturnValue({
        getGroupedTasksByUserId,
      });

      await store.loadUserGroupedTasks("user-1");

      expect(getGroupedTasksByUserId).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: "user-1",
          page: USER_GROUPED_TASKS_PAGINATION.PAGE,
          limit: USER_GROUPED_TASKS_PAGINATION.LIMIT,
        }),
      );
    });

    it("propagates errors when the request fails", async () => {
      const store = useUserStore();
      const error = new Error("Failed to load grouped tasks");

      const getGroupedTasksByUserId = vi.fn().mockRejectedValue(error);

      mocks.useTasksApi.mockReturnValue({
        getGroupedTasksByUserId,
      });

      await expect(
        store.loadUserGroupedTasks("user-1"),
      ).rejects.toBe(error);
    });

    it("does not update the store after cancelling a request", async () => {
      const store = useUserStore();

      const existingProjects = [createGroupedProject("existing-project")];

      store.groupedTasks = existingProjects;
      store.page = 3;
      store.total = 20;
      store.totalPages = 4;

      let resolveRequest!: (value: GroupedTasksResponseModel) => void;

      const getGroupedTasksByUserId = vi.fn(
        () =>
          new Promise<GroupedTasksResponseModel>((resolve) => {
            resolveRequest = resolve;
          }),
      );

      mocks.useTasksApi.mockReturnValue({
        getGroupedTasksByUserId,
      });

      const request = store.loadUserGroupedTasks("user-1", 2);

      const signal = getGroupedTasksByUserId.mock.calls[0][0].signal;

      store.cancelGroupedTasksLoad();

      expect(signal.aborted).toBe(true);

      resolveRequest(
        createGroupedTasksResponse({
          page: 2,
          total: 10,
          totalPages: 2,
          projects: [createGroupedProject("outdated-project")],
        }),
      );

      await request;

      expect(store.groupedTasks).toEqual(existingProjects);
      expect(store.page).toBe(3);
      expect(store.total).toBe(20);
      expect(store.totalPages).toBe(4);
    });

    it("ignores errors from cancelled requests", async () => {
      const store = useUserStore();
      const error = new Error("Request aborted");

      let rejectRequest!: (reason: Error) => void;

      const getGroupedTasksByUserId = vi.fn(
        () =>
          new Promise<GroupedTasksResponseModel>((_, reject) => {
            rejectRequest = reject;
          }),
      );

      mocks.useTasksApi.mockReturnValue({
        getGroupedTasksByUserId,
      });

      const request = store.loadUserGroupedTasks("user-1");

      store.cancelGroupedTasksLoad();

      rejectRequest(error);

      await expect(request).resolves.toBeUndefined();
    });

    it("cancels the previous request and ignores its outdated response", async () => {
      const store = useUserStore();

      let resolveFirstRequest!: (
        value: GroupedTasksResponseModel,
      ) => void;

      const firstResponse = new Promise<GroupedTasksResponseModel>(
        (resolve) => {
          resolveFirstRequest = resolve;
        },
      );

      const secondResponse = createGroupedTasksResponse({
        page: 2,
        total: 10,
        totalPages: 2,
        projects: [createGroupedProject("project-2")],
      });

      const getGroupedTasksByUserId = vi
        .fn()
        .mockReturnValueOnce(firstResponse)
        .mockResolvedValueOnce(secondResponse);

      mocks.useTasksApi.mockReturnValue({
        getGroupedTasksByUserId,
      });

      const firstRequest = store.loadUserGroupedTasks("user-1", 1);

      const firstSignal = getGroupedTasksByUserId.mock.calls[0][0].signal;

      const secondRequest = store.loadUserGroupedTasks("user-1", 2);

      expect(firstSignal.aborted).toBe(true);

      await secondRequest;

      resolveFirstRequest(
        createGroupedTasksResponse({
          projects: [createGroupedProject("outdated-project")],
        }),
      );

      await firstRequest;

      expect(store.groupedTasks).toEqual(secondResponse.projects);
      expect(store.page).toBe(2);
      expect(store.total).toBe(10);
      expect(store.totalPages).toBe(2);
    });
  });

  describe("loadUserPersonalStats", () => {
    it("loads personal stats and updates the store", async () => {
      const store = useUserStore();
      const stats = createPersonalStats();

      const getUserPersonalStats = vi.fn().mockResolvedValue(stats);

      mocks.useUsersApi.mockReturnValue({
        getUserPersonalStats,
      });

      await store.loadUserPersonalStats("user-1");

      expect(getUserPersonalStats).toHaveBeenCalledWith("user-1");
      expect(store.userStats).toEqual(stats);
    });

    it("propagates errors when loading personal stats fails", async () => {
      const store = useUserStore();
      const error = new Error("Failed to load personal stats");

      const getUserPersonalStats = vi.fn().mockRejectedValue(error);

      mocks.useUsersApi.mockReturnValue({
        getUserPersonalStats,
      });

      await expect(
        store.loadUserPersonalStats("user-1"),
      ).rejects.toBe(error);
    });
  });

  describe("cancelGroupedTasksLoad", () => {
    it("does nothing when there is no active request", () => {
      const store = useUserStore();

      expect(() => store.cancelGroupedTasksLoad()).not.toThrow();
    });
  });
});
