
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";

import { useProjectStore } from "~/stores/project";
import { ROLES } from "~/constants/roles";
import { TASK_STATUSES } from "~/constants/taskStatuses";

import type { ProjectModel } from "~/composables/api/useProjectsApi/types";
import type { ProjectMemberModel } from "~/composables/api/useProjectMembersApi/types";
import type { TasksModel, TasksResponseModel } from "~/composables/api/useTasksApi/types";
import type { UserModel } from "~/composables/api/useUsersApi/types";

const mocks = vi.hoisted(() => ({
  useProjectsApi: vi.fn(),
  useProjectMembersApi: vi.fn(),
  useTasksApi: vi.fn(),
}));

mockNuxtImport("useProjectsApi", () => mocks.useProjectsApi);
mockNuxtImport("useProjectMembersApi", () => mocks.useProjectMembersApi);
mockNuxtImport("useTasksApi", () => mocks.useTasksApi);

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

function createProjectMember(): ProjectMemberModel {
  return {
    id: "member-1",
    projectId: "project-1",
    role: "worker",
    createdAt: "2026-01-05T10:00:00",
    user: createUser(),
  };
}

describe("useProjectStore", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  describe("initial state", () => {
    it("initializes with default values", () => {
      const store = useProjectStore();

      expect(store.project).toBeNull();
      expect(store.projectMembers).toEqual([]);
      expect(store.projectTasks).toEqual([]);
      expect(store.availableUsers).toEqual([]);
      expect(store.beingEditedTaskId).toBeNull();
    });
  });

  describe("getters", () => {
    it("returns null when there is no selected task", () => {
      const store = useProjectStore();

      store.projectTasks = [createTask()];

      expect(store.getTaskByTaskId).toBeNull();
    });

    it("returns the task matching the selected task ID", () => {
      const store = useProjectStore();

      const firstTask = createTask("task-1");
      const secondTask = createTask("task-2");

      store.projectTasks = [firstTask, secondTask];
      store.setTaskId("task-2");

      expect(store.getTaskByTaskId).toEqual(secondTask);
    });

    it("returns formatted project members for select", () => {
      const store = useProjectStore();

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

  describe("setTaskId", () => {
    it("sets the selected task ID", () => {
      const store = useProjectStore();

      store.setTaskId("task-1");

      expect(store.beingEditedTaskId).toBe("task-1");
    });

    it("resets the selected task ID when undefined is provided", () => {
      const store = useProjectStore();

      store.setTaskId("task-1");
      store.setTaskId();

      expect(store.beingEditedTaskId).toBeNull();
    });

    it("resets the selected task ID when an empty string is provided", () => {
      const store = useProjectStore();

      store.setTaskId("");

      expect(store.beingEditedTaskId).toBeNull();
    });
  });

  describe("loadProjectById", () => {
    it("loads a project and updates the store", async () => {
      const store = useProjectStore();
      const project = createProject();

      const getProjectById = vi.fn().mockResolvedValue(project);

      mocks.useProjectsApi.mockReturnValue({
        getProjectById,
      });

      await store.loadProjectById("project-1");

      expect(getProjectById).toHaveBeenCalledWith("project-1");
      expect(store.project).toEqual(project);
    });
  });

  describe("loadProjectMembers", () => {
    it("loads project members and updates the store", async () => {
      const store = useProjectStore();
      const members = [createProjectMember()];

      const getProjectMembersById = vi.fn().mockResolvedValue(members);

      mocks.useProjectMembersApi.mockReturnValue({
        getProjectMembersById,
      });

      await store.loadProjectMembers("project-1");

      expect(getProjectMembersById).toHaveBeenCalledWith("project-1");
      expect(store.projectMembers).toEqual(members);
    });
  });

  describe("loadProjectTasks", () => {
    it("loads project tasks and updates the store", async () => {
      const store = useProjectStore();
      const tasks = [createTask()];

      const response: TasksResponseModel = {
        page: 1,
        limit: 12,
        total: 1,
        totalPages: 1,
        tasks,
      };

      const getProjectTasks = vi.fn().mockResolvedValue(response);

      mocks.useTasksApi.mockReturnValue({
        getProjectTasks,
      });

      await store.loadProjectTasks("project-1");

      expect(getProjectTasks).toHaveBeenCalledWith("project-1");
      expect(store.projectTasks).toEqual(tasks);
    });
  });

  describe("loadAvailableUsersForProject", () => {
    it("loads available users and updates the store", async () => {
      const store = useProjectStore();
      const users = [createUser()];

      const getAvailableUsersForProject = vi
        .fn()
        .mockResolvedValue(users);

      mocks.useProjectsApi.mockReturnValue({
        getAvailableUsersForProject,
      });

      await store.loadAvailableUsersForProject("project-1");

      expect(getAvailableUsersForProject).toHaveBeenCalledWith(
        "project-1",
      );

      expect(store.availableUsers).toEqual(users);
    });
  });
});
