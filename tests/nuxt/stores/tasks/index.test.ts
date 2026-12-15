
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";

import { useTasksStore } from "~/stores/tasks";

import type {
  TasksModel,
  GroupedTasksProjectModel,
  GroupedTasksResponseModel,
} from "~/composables/api/useTasksApi/types";

import { GROUPED_TASKS_PAGINATION } from "~/constants/api";
import { TASK_SORT_FIELDS, TASK_SORT_ORDERS } from "~/constants/taskSort";
import { TASK_STATUSES } from "~/constants/taskStatuses";

const mocks = vi.hoisted(() => ({
  useTasksApi: vi.fn(),
}));

mockNuxtImport("useTasksApi", () => mocks.useTasksApi);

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

function createGroupedResponse(
  overrides: Partial<GroupedTasksResponseModel> = {},
): GroupedTasksResponseModel {
  return {
    page: 1,
    limit: GROUPED_TASKS_PAGINATION.LIMIT,
    total: 1,
    totalPages: 1,
    projects: [createGroupedProject()],
    ...overrides,
  };
}

describe("useTasksStore", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  describe("initial state", () => {
    it("initializes with default values", () => {
      const store = useTasksStore();

      expect(store.tasks).toEqual([]);
      expect(store.isLoading).toBe(false);
      expect(store.page).toBe(GROUPED_TASKS_PAGINATION.PAGE);
      expect(store.total).toBe(0);
      expect(store.totalPages).toBe(0);
      expect(store.search).toBe("");
      expect(store.statuses).toEqual([]);
      expect(store.sortBy).toBe(TASK_SORT_FIELDS.END_DATE);
      expect(store.groupedTasks).toEqual([]);
    });
  });

  describe("resetSearch", () => {
    it("resets search to an empty string", () => {
      const store = useTasksStore();

      store.search = "authentication";

      store.resetSearch();

      expect(store.search).toBe("");
    });
  });

  describe("loadAllTasks", () => {
    it("loads tasks and updates loading state", async () => {
      const store = useTasksStore();
      const tasks = [createTask()];

      let resolveRequest!: (value: { tasks: TasksModel[] }) => void;

      const getTasks = vi.fn(
        () =>
          new Promise<{ tasks: TasksModel[] }>((resolve) => {
            resolveRequest = resolve;
          }),
      );

      mocks.useTasksApi.mockReturnValue({ getTasks });

      const request = store.loadAllTasks();

      expect(store.isLoading).toBe(true);

      resolveRequest({ tasks });

      await request;

      expect(getTasks).toHaveBeenCalledOnce();
      expect(store.tasks).toEqual(tasks);
      expect(store.isLoading).toBe(false);
    });

    it("resets loading state when the request fails", async () => {
      const store = useTasksStore();
      const error = new Error("Failed to load tasks");

      const getTasks = vi.fn().mockRejectedValue(error);

      mocks.useTasksApi.mockReturnValue({ getTasks });

      await expect(store.loadAllTasks()).rejects.toBe(error);

      expect(store.isLoading).toBe(false);
    });
  });

  describe("loadGroupedTasks", () => {
    it("loads grouped tasks using current filters and pagination", async () => {
      const store = useTasksStore();

      store.search = "authentication";
      store.statuses = [
        TASK_STATUSES.PENDING,
        TASK_STATUSES.IN_PROGRESS,
      ];
      store.sortBy = TASK_SORT_FIELDS.TITLE;

      const response = createGroupedResponse({
        page: 2,
        total: 15,
        totalPages: 3,
        projects: [createGroupedProject()],
      });

      const getGroupedTasks = vi.fn().mockResolvedValue(response);

      mocks.useTasksApi.mockReturnValue({ getGroupedTasks });

      await store.loadGroupedTasks(2);

      expect(getGroupedTasks).toHaveBeenCalledOnce();

      const params = getGroupedTasks.mock.calls[0][0];

      expect(params).toMatchObject({
        page: 2,
        limit: GROUPED_TASKS_PAGINATION.LIMIT,
        search: "authentication",
        statuses: [
          TASK_STATUSES.PENDING,
          TASK_STATUSES.IN_PROGRESS,
        ],
        sort: TASK_SORT_FIELDS.TITLE,
        order: TASK_SORT_ORDERS.ASC,
      });

      expect(params.signal).toBeInstanceOf(AbortSignal);

      expect(store.groupedTasks).toEqual(response.projects);
      expect(store.page).toBe(response.page);
      expect(store.total).toBe(response.total);
      expect(store.totalPages).toBe(response.totalPages);
    });

    it("uses the default page when no page is provided", async () => {
      const store = useTasksStore();

      const getGroupedTasks = vi.fn().mockResolvedValue(
        createGroupedResponse(),
      );

      mocks.useTasksApi.mockReturnValue({ getGroupedTasks });

      await store.loadGroupedTasks();

      expect(getGroupedTasks.mock.calls[0][0].page).toBe(
        GROUPED_TASKS_PAGINATION.PAGE,
      );
    });

    it("propagates errors when the request fails", async () => {
      const store = useTasksStore();
      const error = new Error("Failed to load grouped tasks");

      const getGroupedTasks = vi.fn().mockRejectedValue(error);

      mocks.useTasksApi.mockReturnValue({ getGroupedTasks });

      await expect(store.loadGroupedTasks()).rejects.toBe(error);
    });

    it("ignores the response of a cancelled request", async () => {
      const store = useTasksStore();

      let resolveRequest!: (
        value: GroupedTasksResponseModel,
      ) => void;

      const getGroupedTasks = vi.fn(
        (_params: { signal?: AbortSignal }) =>
          new Promise<GroupedTasksResponseModel>((resolve) => {
            resolveRequest = resolve;
          }),
      );

      mocks.useTasksApi.mockReturnValue({ getGroupedTasks });

      const request = store.loadGroupedTasks(2);


      const signal = getGroupedTasks.mock.calls[0]?.[0]?.signal;

      expect(signal?.aborted).toBe(false);

      store.cancelTasksLoad();

      expect(signal?.aborted).toBe(true);

      resolveRequest(
        createGroupedResponse({
          page: 2,
          projects: [createGroupedProject()],
        }),
      );

      await request;

      expect(store.groupedTasks).toEqual([]);
      expect(store.page).toBe(GROUPED_TASKS_PAGINATION.PAGE);
      expect(store.total).toBe(0);
      expect(store.totalPages).toBe(0);
    });

    it("cancels the previous request when loading grouped tasks again", async () => {
      const store = useTasksStore();

      let resolveFirstRequest!: (
        value: GroupedTasksResponseModel,
      ) => void;

      const firstResponse = new Promise<GroupedTasksResponseModel>(
        (resolve) => {
          resolveFirstRequest = resolve;
        },
      );

      const secondResponse = createGroupedResponse({
        page: 2,
        total: 2,
        totalPages: 1,
        projects: [createGroupedProject("project-2")],
      });

      const getGroupedTasks = vi
        .fn()
        .mockReturnValueOnce(firstResponse)
        .mockResolvedValueOnce(secondResponse);

      mocks.useTasksApi.mockReturnValue({ getGroupedTasks });

      const firstRequest = store.loadGroupedTasks(1);

      const firstSignal = getGroupedTasks.mock.calls[0][0].signal;

      const secondRequest = store.loadGroupedTasks(2);

      expect(firstSignal?.aborted).toBe(true);

      await secondRequest;

      resolveFirstRequest(
        createGroupedResponse({
          page: 1,
          projects: [createGroupedProject("outdated-project")],
        }),
      );

      await firstRequest;

      expect(store.groupedTasks).toEqual(secondResponse.projects);
      expect(store.page).toBe(2);
      expect(store.total).toBe(2);
    });
  });

  describe("cancelTasksLoad", () => {
    it("does nothing when there is no active request", () => {
      const store = useTasksStore();

      expect(() => store.cancelTasksLoad()).not.toThrow();
    });
  });
});
