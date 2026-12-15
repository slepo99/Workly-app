
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";

import { useDashboardStore } from "~/stores/dashboard";
import { TASK_STATUSES } from "~/constants/taskStatuses";
import { MEETING_STATUSES } from "~/constants/meetingStatuses";

import type {
  DashboardStatsModel,
  DashboardTasksModel,
} from "~/composables/api/useDashboardApi/types";
import type { TasksModel, TasksResponseModel } from "~/composables/api/useTasksApi/types";
import type {
  MeetingModel,
  MeetingsResponse,
} from "~/composables/api/useMeetingsApi/types";

const mocks = vi.hoisted(() => ({
  useDashboardApi: vi.fn(),
  useTasksApi: vi.fn(),
  useMeetingsApi: vi.fn(),
}));

mockNuxtImport("useDashboardApi", () => mocks.useDashboardApi);
mockNuxtImport("useTasksApi", () => mocks.useTasksApi);
mockNuxtImport("useMeetingsApi", () => mocks.useMeetingsApi);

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

function createMeeting(id = "meeting-1"): MeetingModel {
  return {
    id,
    projectId: "project-1",
    projectName: "Workly",
    createdBy: "user-1",
    title: "Sprint planning",
    description: "Discuss current sprint",
    meetingUrl: "https://meet.example.com/room",
    startAt: "2026-12-16T10:00:00",
    endAt: "2026-12-16T11:00:00",
    status: MEETING_STATUSES.SCHEDULED,
    createdAt: "2026-12-15T10:00:00",
    updatedAt: "2026-12-15T10:00:00",
    assignees: [],
    projectImage: "https://example.com/project.png",
  };
}

function createDashboardTasks(): DashboardTasksModel {
  return {
    recentTasks: [
      createTask("recent-1"),
      createTask("recent-2"),
    ],
    upcomingDeadlines: [
      createTask("deadline-1"),
    ],
  };
}

function createTasksResponse(
  tasks: TasksModel[],
): TasksResponseModel {
  return {
    page: 1,
    limit: 12,
    total: tasks.length,
    totalPages: 1,
    tasks,
  };
}

function createMeetingsResponse(
  meetings: MeetingModel[],
): MeetingsResponse {
  return {
    page: 1,
    limit: 1,
    total: meetings.length,
    totalPages: meetings.length > 0 ? 1 : 0,
    meetings,
  };
}

describe("useDashboardStore", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  describe("initial state", () => {
    it("initializes with default values", () => {
      const store = useDashboardStore();

      expect(store.stats).toEqual({
        totalTasks: 0,
        completedTasks: 0,
        totalProjects: 0,
        totalUsers: 0,
      });

      expect(store.recentTasks).toEqual([]);
      expect(store.upcomingDeadlines).toEqual([]);
      expect(store.tasksList).toEqual([]);
      expect(store.upcomingMeeting).toBeNull();
    });
  });

  describe("loadStats", () => {
    it("loads dashboard statistics and updates the store", async () => {
      const store = useDashboardStore();
      const stats = createStats();

      const getDashboardStats = vi.fn().mockResolvedValue(stats);

      mocks.useDashboardApi.mockReturnValue({
        getDashboardStats,
      });

      await store.loadStats();

      expect(getDashboardStats).toHaveBeenCalledOnce();
      expect(store.stats).toEqual(stats);
    });
  });

  describe("loadDashboardTasks", () => {
    it("loads recent tasks and upcoming deadlines", async () => {
      const store = useDashboardStore();
      const dashboardTasks = createDashboardTasks();

      const getDashboardTasks = vi
        .fn()
        .mockResolvedValue(dashboardTasks);

      mocks.useDashboardApi.mockReturnValue({
        getDashboardTasks,
      });

      await store.loadDashboardTasks();

      expect(getDashboardTasks).toHaveBeenCalledOnce();

      expect(store.recentTasks).toEqual(
        dashboardTasks.recentTasks,
      );

      expect(store.upcomingDeadlines).toEqual(
        dashboardTasks.upcomingDeadlines,
      );
    });

    it("updates both task lists when they are empty", async () => {
      const store = useDashboardStore();

      store.recentTasks = [createTask("old-task")];
      store.upcomingDeadlines = [createTask("old-deadline")];

      const getDashboardTasks = vi.fn().mockResolvedValue({
        recentTasks: [],
        upcomingDeadlines: [],
      });

      mocks.useDashboardApi.mockReturnValue({
        getDashboardTasks,
      });

      await store.loadDashboardTasks();

      expect(store.recentTasks).toEqual([]);
      expect(store.upcomingDeadlines).toEqual([]);
    });
  });

  describe("loadTasks", () => {
    it("loads all tasks and updates the task list", async () => {
      const store = useDashboardStore();
      const tasks = [
        createTask("task-1"),
        createTask("task-2"),
      ];

      const getTasks = vi
        .fn()
        .mockResolvedValue(createTasksResponse(tasks));

      mocks.useTasksApi.mockReturnValue({
        getTasks,
      });

      await store.loadTasks();

      expect(getTasks).toHaveBeenCalledOnce();
      expect(store.tasksList).toEqual(tasks);
    });

    it("replaces the task list with an empty array", async () => {
      const store = useDashboardStore();

      store.tasksList = [createTask("old-task")];

      const getTasks = vi
        .fn()
        .mockResolvedValue(createTasksResponse([]));

      mocks.useTasksApi.mockReturnValue({
        getTasks,
      });

      await store.loadTasks();

      expect(store.tasksList).toEqual([]);
    });
  });

  describe("loadUpcomingMeeting", () => {
    it("loads the first upcoming meeting", async () => {
      const store = useDashboardStore();

      const firstMeeting = createMeeting("meeting-1");
      const secondMeeting = createMeeting("meeting-2");

      const getMeetings = vi
        .fn()
        .mockResolvedValue(
          createMeetingsResponse([
            firstMeeting,
            secondMeeting,
          ]),
        );

      mocks.useMeetingsApi.mockReturnValue({
        getMeetings,
      });

      await store.loadUpcomingMeeting();

      expect(getMeetings).toHaveBeenCalledWith({
        page: 1,
        limit: 1,
      });

      expect(store.upcomingMeeting).toEqual(firstMeeting);
    });

    it("sets upcomingMeeting to null when there are no meetings", async () => {
      const store = useDashboardStore();

      store.upcomingMeeting = createMeeting();

      const getMeetings = vi
        .fn()
        .mockResolvedValue(createMeetingsResponse([]));

      mocks.useMeetingsApi.mockReturnValue({
        getMeetings,
      });

      await store.loadUpcomingMeeting();

      expect(store.upcomingMeeting).toBeNull();
    });
  });
});
