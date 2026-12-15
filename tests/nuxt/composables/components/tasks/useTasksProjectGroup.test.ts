
import { describe, expect, it } from "vitest";

import { useTasksProjectGroup } from "~/composables/components/tasks/useTasksProjectGroup";

import { TASK_STATUSES } from "~/constants/taskStatuses";

import type { TasksModel } from "~/composables/api/useTasksApi/types";

function createTask(
  id: string,
  status: TasksModel["status"] = TASK_STATUSES.PENDING,
): TasksModel {
  return {
    id,
    projectId: "project-1",
    title: `Task ${id}`,
    description: "Task description",
    status,
    startDate: null,
    endDate: null,
    createdAt: "2026-01-01T10:00:00",
    updatedAt: "2026-01-05T10:00:00",
    assignees: [],
  };
}

describe("useTasksProjectGroup", () => {
  describe("getTasksComletionRate", () => {
    it("returns zero values for an empty task list", () => {
      const { getTasksComletionRate } = useTasksProjectGroup();

      expect(getTasksComletionRate([])).toEqual({
        completedTasks: 0,
        percent: 0,
      });
    });

    it("returns zero completed tasks when none are completed", () => {
      const { getTasksComletionRate } = useTasksProjectGroup();

      const tasks = [
        createTask("1", TASK_STATUSES.PENDING),
        createTask("2", TASK_STATUSES.IN_PROGRESS),
        createTask("3", TASK_STATUSES.CANCELLED),
      ];

      expect(getTasksComletionRate(tasks)).toEqual({
        completedTasks: 0,
        percent: 0,
      });
    });

    it("counts only completed tasks", () => {
      const { getTasksComletionRate } = useTasksProjectGroup();

      const tasks = [
        createTask("1", TASK_STATUSES.COMPLETED),
        createTask("2", TASK_STATUSES.PENDING),
        createTask("3", TASK_STATUSES.COMPLETED),
        createTask("4", TASK_STATUSES.CANCELLED),
        createTask("5", TASK_STATUSES.IN_PROGRESS),
      ];

      expect(getTasksComletionRate(tasks)).toEqual({
        completedTasks: 2,
        percent: 40,
      });
    });

    it("calculates completion percentage for all completed tasks", () => {
      const { getTasksComletionRate } = useTasksProjectGroup();

      const tasks = [
        createTask("1", TASK_STATUSES.COMPLETED),
        createTask("2", TASK_STATUSES.COMPLETED),
        createTask("3", TASK_STATUSES.COMPLETED),
      ];

      expect(getTasksComletionRate(tasks)).toEqual({
        completedTasks: 3,
        percent: 100,
      });
    });

    it("rounds completion percentage to the nearest integer", () => {
      const { getTasksComletionRate } = useTasksProjectGroup();

      const tasks = [
        createTask("1", TASK_STATUSES.COMPLETED),
        createTask("2", TASK_STATUSES.COMPLETED),
        createTask("3", TASK_STATUSES.PENDING),
      ];

      expect(getTasksComletionRate(tasks)).toEqual({
        completedTasks: 2,
        percent: 67,
      });
    });
  });
});
