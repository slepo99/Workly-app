
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";

import { useDashboardApi } from "~/composables/api/useDashboardApi";
import { TASK_STATUSES } from "~/constants/taskStatuses";

import type {
  DashboardStatsModel,
  DashboardTasksModel,
} from "~/composables/api/useDashboardApi/types";

import type { TasksModel } from "~/composables/api/useTasksApi/types";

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

function createStats(): DashboardStatsModel {
  return {
    totalTasks: 100,
    completedTasks: 65,
    totalProjects: 12,
    totalUsers: 25,
  };
}

function createTask(id = "task-1"): TasksModel {
  return {
    id,
    projectId: "project-1",
    title: "Implement authentication",
    description: "Authentication feature",
    status: TASK_STATUSES.IN_PROGRESS,
    startDate: null,
    endDate: "2026-12-20T10:00:00",
    createdAt: "2026-12-10T10:00:00",
    updatedAt: "2026-12-15T10:00:00",
    assignees: [],
  };
}

function createDashboardTasks(): DashboardTasksModel {
  return {
    recentTasks: [
      createTask("task-1"),
      createTask("task-2"),
    ],
    upcomingDeadlines: [
      createTask("task-3"),
    ],
  };
}

describe("useDashboardApi", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("getDashboardStats", () => {
    it("sends GET request to retrieve dashboard statistics", async () => {
      const stats = createStats();

      mocks.$api.mockResolvedValue(stats);

      const { getDashboardStats } = useDashboardApi();

      const result = await getDashboardStats();

      expect(mocks.$api).toHaveBeenCalledOnce();
      expect(mocks.$api).toHaveBeenCalledWith("/dashboard/stats");
      expect(result).toEqual(stats);
    });

    it("propagates errors when the request fails", async () => {
      const error = new Error("Failed to load dashboard statistics");

      mocks.$api.mockRejectedValue(error);

      const { getDashboardStats } = useDashboardApi();

      await expect(getDashboardStats()).rejects.toBe(error);
    });
  });

  describe("getDashboardTasks", () => {
    it("sends GET request to retrieve dashboard tasks", async () => {
      const tasks = createDashboardTasks();

      mocks.$api.mockResolvedValue(tasks);

      const { getDashboardTasks } = useDashboardApi();

      const result = await getDashboardTasks();

      expect(mocks.$api).toHaveBeenCalledOnce();
      expect(mocks.$api).toHaveBeenCalledWith("/dashboard/tasks");
      expect(result).toEqual(tasks);
    });

    it("propagates errors when the request fails", async () => {
      const error = new Error("Failed to load dashboard tasks");

      mocks.$api.mockRejectedValue(error);

      const { getDashboardTasks } = useDashboardApi();

      await expect(getDashboardTasks()).rejects.toBe(error);
    });
  });
});
