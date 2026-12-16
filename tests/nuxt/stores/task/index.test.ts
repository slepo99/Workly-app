import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";

import { useTaskStore } from "~/stores/task";
import { ROLES } from "~/constants/roles";
import { TASK_STATUSES } from "~/constants/taskStatuses";

import type {
  TasksModel,
  TaskLogModel,
  TaskCommentModel,
} from "~/composables/api/useTasksApi/types";
import type { ProjectModel } from "~/composables/api/useProjectsApi/types";
import type { ProjectMemberModel } from "~/composables/api/useProjectMembersApi/types";

const mocks = vi.hoisted(() => ({
  useTasksApi: vi.fn(),
  useProjectMembersApi: vi.fn(),
  useProjectsApi: vi.fn(),
}));

mockNuxtImport("useTasksApi", () => mocks.useTasksApi);
mockNuxtImport("useProjectMembersApi", () => mocks.useProjectMembersApi);
mockNuxtImport("useProjectsApi", () => mocks.useProjectsApi);

function createTask(): TasksModel {
  return {
    id: "task-1",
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

function createLog(): TaskLogModel {
  return {
    id: "log-1",
    action: "status",
    oldValue: "pending",
    newValue: "in_progress",
    createdAt: "2026-01-05T10:00:00",
    user: {
      id: "user-1",
      name: "Anna",
      avatar: null,
    },
  };
}

function createComment(): TaskCommentModel {
  return {
    id: "comment-1",
    content: "Looks good!",
    createdAt: "2026-01-05T11:00:00",
    user: {
      id: "user-2",
      name: "Max",
      avatar: null,
    },
  };
}

function createProjectMember(): ProjectMemberModel {
  return {
    id: "member-1",
    projectId: "project-1",
    role: "worker",
    createdAt: "2026-01-05T10:00:00",
    user: {
      id: "user-1",
      name: "Anna",
      email: "anna@example.com",
      role: ROLES.WORKER,
      position: "Developer",
      avatar: "https://example.com/avatar.png",
      createdAt: "2026-01-01T10:00:00",
    },
  };
}

function createProject(): ProjectModel {
  return {
    id: "project-1",
    name: "Workly",
    description: "Project management platform",
    status: "active",
    createdAt: "2026-01-01T10:00:00",
    updatedAt: "2026-01-05T10:00:00",
    completionPercent: 50,
    tasksCount: 10,
    image: "https://example.com/project.png",
  };
}

describe("useTaskStore", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  describe("initial state", () => {
    it("initializes with default values", () => {
      const store = useTaskStore();

      expect(store.task).toBeNull();
      expect(store.taskLogs).toEqual([]);
      expect(store.taskComments).toEqual([]);
      expect(store.projectMembers).toEqual([]);
      expect(store.project).toBeNull();
    });
  });

  describe("getters", () => {
    it("returns merged task activity", () => {
      const store = useTaskStore();

      store.taskLogs = [createLog()];
      store.taskComments = [createComment()];

      expect(store.getTaskActivity).toHaveLength(2);

      expect(store.getTaskActivity.map((item) => item.id)).toEqual([
        "log-1",
        "comment-1",
      ]);
    });

    it("returns formatted project members for select", () => {
      const store = useTaskStore();

      store.projectMembers = [createProjectMember()];

      expect(store.getMembersForSelect).toEqual([
        {
          label: "Anna",
          value: "user-1",
          avatar: {
            src: "https://example.com/avatar.png",
            alt: "Anna",
          },
        },
      ]);
    });
  });

  describe("actions", () => {
    it("loads a task by ID", async () => {
      const store = useTaskStore();
      const task = createTask();
      const getTaskById = vi.fn().mockResolvedValue(task);

      mocks.useTasksApi.mockReturnValue({ getTaskById });

      await store.loadTaskById("task-1");

      expect(getTaskById).toHaveBeenCalledWith("task-1");
      expect(store.task).toEqual(task);
    });

    it("loads task logs", async () => {
      const store = useTaskStore();
      const logs = [createLog()];
      const getTaskLogs = vi.fn().mockResolvedValue(logs);

      mocks.useTasksApi.mockReturnValue({ getTaskLogs });

      await store.loadTaskLogs("task-1");

      expect(getTaskLogs).toHaveBeenCalledWith("task-1");
      expect(store.taskLogs).toEqual(logs);
    });

    it("loads task comments", async () => {
      const store = useTaskStore();
      const comments = [createComment()];
      const getTaskComments = vi.fn().mockResolvedValue(comments);

      mocks.useTasksApi.mockReturnValue({ getTaskComments });

      await store.loadTaskComments("task-1");

      expect(getTaskComments).toHaveBeenCalledWith("task-1");
      expect(store.taskComments).toEqual(comments);
    });

    it("loads project members", async () => {
      const store = useTaskStore();
      const members = [createProjectMember()];
      const getProjectMembersById = vi.fn().mockResolvedValue(members);

      mocks.useProjectMembersApi.mockReturnValue({
        getProjectMembersById,
      });

      await store.loadProjectMembers("project-1");

      expect(getProjectMembersById).toHaveBeenCalledWith("project-1");
      expect(store.projectMembers).toEqual(members);
    });

    it("loads a project by ID", async () => {
      const store = useTaskStore();
      const project = createProject();
      const getProjectById = vi.fn().mockResolvedValue(project);

      mocks.useProjectsApi.mockReturnValue({ getProjectById });

      await store.loadProjectById("project-1");

      expect(getProjectById).toHaveBeenCalledWith("project-1");
      expect(store.project).toEqual(project);
    });
  });
});
