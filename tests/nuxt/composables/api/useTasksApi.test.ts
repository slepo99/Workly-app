
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";

import { useTasksApi } from "~/composables/api/useTasksApi";
import { GROUPED_TASKS_PAGINATION } from "~/constants/api";
import { TASK_STATUSES } from "~/constants/taskStatuses";

import type {
  TasksModel,
  TaskCreateModel,
  TaskUpdateModel,
  TaskLogModel,
  TaskCommentModel,
  GroupedTasksResponseModel,
} from "~/composables/api/useTasksApi/types";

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

function createTask(id = "task-1"): TasksModel {
  return {
    id,
    projectId: "project-1",
    title: "Implement authentication",
    description: "Authentication feature",
    status: TASK_STATUSES.PENDING,
    startDate: "2026-01-05T10:00:00",
    endDate: "2026-01-10T10:00:00",
    createdAt: "2026-01-01T10:00:00",
    updatedAt: "2026-01-05T10:00:00",
    assignees: [
      {
        id: "user-1",
        name: "Anna",
        avatar: "https://example.com/avatar.png",
      },
    ],
  };
}

function createTaskLog(): TaskLogModel {
  return {
    id: "log-1",
    action: "status",
    oldValue: TASK_STATUSES.PENDING,
    newValue: TASK_STATUSES.IN_PROGRESS,
    createdAt: "2026-01-05T10:00:00",
    user: {
      id: "user-1",
      name: "Anna",
      avatar: null,
    },
  };
}

function createTaskComment(): TaskCommentModel {
  return {
    id: "comment-1",
    content: "Looks good!",
    createdAt: "2026-01-05T11:00:00",
    user: {
      id: "user-1",
      name: "Anna",
      avatar: null,
    },
  };
}

describe("useTasksApi", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("getTasks", () => {
    it("sends GET request to retrieve tasks", async () => {
      const response = {
        page: 1,
        limit: 12,
        total: 1,
        totalPages: 1,
        tasks: [createTask()],
      };

      mocks.$api.mockResolvedValue(response);

      const { getTasks } = useTasksApi();

      const result = await getTasks();

      expect(mocks.$api).toHaveBeenCalledWith("/tasks");
      expect(result).toEqual(response);
    });
  });

  describe("getProjectTasks", () => {
    it("sends GET request to retrieve project tasks", async () => {
      const response = {
        page: 1,
        limit: 12,
        total: 1,
        totalPages: 1,
        tasks: [createTask()],
      };

      mocks.$api.mockResolvedValue(response);

      const { getProjectTasks } = useTasksApi();

      const result = await getProjectTasks("project-1");

      expect(mocks.$api).toHaveBeenCalledWith(
        "/projects/project-1/tasks",
      );

      expect(result).toEqual(response);
    });
  });

  describe("updateTask", () => {
    it("sends PATCH request with task ID and update data", async () => {
      const data: TaskUpdateModel = {
        title: "Updated task",
        status: TASK_STATUSES.IN_PROGRESS,
      };

      const updatedTask = {
        ...createTask(),
        ...data,
      };

      mocks.$api.mockResolvedValue(updatedTask);

      const { updateTask } = useTasksApi();

      const result = await updateTask("task-1", data);

      expect(mocks.$api).toHaveBeenCalledWith("/tasks/task-1", {
        method: "PATCH",
        body: data,
      });

      expect(result).toEqual(updatedTask);
    });
  });

  describe("postTask", () => {
    it("sends POST request with task data", async () => {
      const data: TaskCreateModel = {
        title: "New task",
        description: "Task description",
        status: TASK_STATUSES.PENDING,
        startDate: "2026-01-05T10:00:00",
        endDate: "2026-01-10T10:00:00",
        projectId: "project-1",
        assigneeIds: ["user-1"],
      };

      const task = createTask();

      mocks.$api.mockResolvedValue(task);

      const { postTask } = useTasksApi();

      const result = await postTask(data);

      expect(mocks.$api).toHaveBeenCalledWith("/tasks", {
        method: "POST",
        body: data,
      });

      expect(result).toEqual(task);
    });
  });

  describe("deleteTask", () => {
    it("sends DELETE request with task ID", async () => {
      mocks.$api.mockResolvedValue(undefined);

      const { deleteTask } = useTasksApi();

      await deleteTask("task-1");

      expect(mocks.$api).toHaveBeenCalledWith("/tasks/task-1", {
        method: "DELETE",
      });
    });
  });

  describe("getGroupedTasks", () => {
    it("uses default pagination and filters", async () => {
      const response: GroupedTasksResponseModel = {
        page: 1,
        limit: GROUPED_TASKS_PAGINATION.LIMIT,
        total: 1,
        totalPages: 1,
        projects: [],
      };

      mocks.$api.mockResolvedValue(response);

      const { getGroupedTasks } = useTasksApi();

      const result = await getGroupedTasks();

      expect(mocks.$api).toHaveBeenCalledWith("/tasks/grouped", {
        signal: undefined,
        query: {
          page: GROUPED_TASKS_PAGINATION.PAGE,
          limit: GROUPED_TASKS_PAGINATION.LIMIT,
          search: "",
          status: [],
          sort: "updatedAt",
          order: "desc",
        },
      });

      expect(result).toEqual(response);
    });

    it("sends request with custom filters, sorting and pagination", async () => {
      const response: GroupedTasksResponseModel = {
        page: 2,
        limit: 10,
        total: 15,
        totalPages: 2,
        projects: [],
      };

      const controller = new AbortController();

      mocks.$api.mockResolvedValue(response);

      const { getGroupedTasks } = useTasksApi();

      const result = await getGroupedTasks({
        page: 2,
        limit: 10,
        search: "authentication",
        statuses: [
          TASK_STATUSES.PENDING,
          TASK_STATUSES.IN_PROGRESS,
        ],
        sort: "title",
        order: "asc",
        signal: controller.signal,
      });

      expect(mocks.$api).toHaveBeenCalledWith(
        "/tasks/grouped",
        {
          signal: controller.signal,
          query: {
            page: 2,
            limit: 10,
            search: "authentication",
            status: [
              TASK_STATUSES.PENDING,
              TASK_STATUSES.IN_PROGRESS,
            ],
            sort: "title",
            order: "asc",
          },
        },
      );

      expect(result).toEqual(response);
    });
  });

  describe("getGroupedTasksByUserId", () => {
    it("sends request with user ID and pagination", async () => {
      const response: GroupedTasksResponseModel = {
        page: 2,
        limit: 10,
        total: 15,
        totalPages: 2,
        projects: [],
      };

      const controller = new AbortController();

      mocks.$api.mockResolvedValue(response);

      const { getGroupedTasksByUserId } = useTasksApi();

      const result = await getGroupedTasksByUserId({
        userId: "user-1",
        page: 2,
        limit: 10,
        signal: controller.signal,
      });

      expect(mocks.$api).toHaveBeenCalledWith(
        "/users/user-1/grouped-tasks",
        {
          signal: controller.signal,
          query: {
            page: 2,
            limit: 10,
          },
        },
      );

      expect(result).toEqual(response);
    });

    it("uses default pagination values", async () => {
      mocks.$api.mockResolvedValue({
        page: 1,
        limit: GROUPED_TASKS_PAGINATION.LIMIT,
        total: 0,
        totalPages: 0,
        projects: [],
      });

      const { getGroupedTasksByUserId } = useTasksApi();

      await getGroupedTasksByUserId({
        userId: "user-1",
      });

      expect(mocks.$api).toHaveBeenCalledWith(
        "/users/user-1/grouped-tasks",
        {
          signal: undefined,
          query: {
            page: GROUPED_TASKS_PAGINATION.PAGE,
            limit: GROUPED_TASKS_PAGINATION.LIMIT,
          },
        },
      );
    });
  });

  describe("getTaskById", () => {
    it("sends GET request for a specific task", async () => {
      const task = createTask();

      mocks.$api.mockResolvedValue(task);

      const { getTaskById } = useTasksApi();

      const result = await getTaskById("task-1");

      expect(mocks.$api).toHaveBeenCalledWith("/tasks/task-1");
      expect(result).toEqual(task);
    });
  });

  describe("getTaskLogs", () => {
    it("sends GET request to retrieve task logs", async () => {
      const logs = [createTaskLog()];

      mocks.$api.mockResolvedValue(logs);

      const { getTaskLogs } = useTasksApi();

      const result = await getTaskLogs("task-1");

      expect(mocks.$api).toHaveBeenCalledWith(
        "/tasks/task-1/logs",
      );

      expect(result).toEqual(logs);
    });
  });

  describe("getTaskComments", () => {
    it("sends GET request to retrieve task comments", async () => {
      const comments = [createTaskComment()];

      mocks.$api.mockResolvedValue(comments);

      const { getTaskComments } = useTasksApi();

      const result = await getTaskComments("task-1");

      expect(mocks.$api).toHaveBeenCalledWith(
        "/tasks/task-1/comments",
      );

      expect(result).toEqual(comments);
    });
  });

  describe("postTaskComment", () => {
    it("sends POST request with comment content", async () => {
      const comment = createTaskComment();

      mocks.$api.mockResolvedValue(comment);

      const { postTaskComment } = useTasksApi();

      const result = await postTaskComment(
        "task-1",
        "Looks good!",
      );

      expect(mocks.$api).toHaveBeenCalledWith(
        "/tasks/task-1/comments",
        {
          method: "POST",
          body: {
            content: "Looks good!",
          },
        },
      );

      expect(result).toEqual(comment);
    });
  });

  describe("updateTaskComment", () => {
    it("sends PATCH request with updated comment content", async () => {
      const comment = {
        ...createTaskComment(),
        content: "Updated comment",
      };

      mocks.$api.mockResolvedValue(comment);

      const { updateTaskComment } = useTasksApi();

      const result = await updateTaskComment(
        "task-1",
        "comment-1",
        "Updated comment",
      );

      expect(mocks.$api).toHaveBeenCalledWith(
        "/tasks/task-1/comments/comment-1",
        {
          method: "PATCH",
          body: {
            content: "Updated comment",
          },
        },
      );

      expect(result).toEqual(comment);
    });
  });
});
