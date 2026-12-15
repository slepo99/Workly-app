
import { describe, expect, it } from "vitest";
import { ref } from "vue";

import { useDetails } from "~/composables/components/project/useDetails";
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

describe("useDetails", () => {
  describe("getComplitedTasks", () => {
    it("returns zero when there are no completed tasks", () => {
      const tasks = ref([
        createTask("1", TASK_STATUSES.PENDING),
        createTask("2", TASK_STATUSES.IN_PROGRESS),
        createTask("3", TASK_STATUSES.CANCELLED),
      ]);

      const { getComplitedTasks } = useDetails(tasks);

      expect(getComplitedTasks.value).toBe(0);
    });

    it("counts only completed tasks", () => {
      const tasks = ref([
        createTask("1", TASK_STATUSES.COMPLETED),
        createTask("2", TASK_STATUSES.PENDING),
        createTask("3", TASK_STATUSES.COMPLETED),
        createTask("4", TASK_STATUSES.CANCELLED),
      ]);

      const { getComplitedTasks } = useDetails(tasks);

      expect(getComplitedTasks.value).toBe(2);
    });

    it("updates the count when tasks change", () => {
      const tasks = ref([
        createTask("1", TASK_STATUSES.COMPLETED),
        createTask("2", TASK_STATUSES.PENDING),
      ]);

      const { getComplitedTasks } = useDetails(tasks);

      expect(getComplitedTasks.value).toBe(1);

      tasks.value[1].status = TASK_STATUSES.COMPLETED;

      expect(getComplitedTasks.value).toBe(2);
    });
  });

  describe("getTaskCompletionRate", () => {
    it("returns zero when there are no tasks", () => {
      const tasks = ref<TasksModel[]>([]);

      const { getTaskCompletionRate } = useDetails(tasks);

      expect(getTaskCompletionRate.value).toBe(0);
    });

    it("calculates completion percentage", () => {
      const tasks = ref([
        createTask("1", TASK_STATUSES.COMPLETED),
        createTask("2", TASK_STATUSES.COMPLETED),
        createTask("3", TASK_STATUSES.PENDING),
        createTask("4", TASK_STATUSES.IN_PROGRESS),
      ]);

      const { getTaskCompletionRate } = useDetails(tasks);

      expect(getTaskCompletionRate.value).toBe(50);
    });

    it("rounds the completion percentage to the nearest integer", () => {
      const tasks = ref([
        createTask("1", TASK_STATUSES.COMPLETED),
        createTask("2", TASK_STATUSES.PENDING),
        createTask("3", TASK_STATUSES.PENDING),
      ]);

      const { getTaskCompletionRate } = useDetails(tasks);

      expect(getTaskCompletionRate.value).toBe(33);
    });

    it("updates percentage when tasks change", () => {
      const tasks = ref([
        createTask("1", TASK_STATUSES.COMPLETED),
        createTask("2", TASK_STATUSES.PENDING),
        createTask("3", TASK_STATUSES.PENDING),
      ]);

      const { getTaskCompletionRate } = useDetails(tasks);

      expect(getTaskCompletionRate.value).toBe(33);

      tasks.value[1].status = TASK_STATUSES.COMPLETED;

      expect(getTaskCompletionRate.value).toBe(67);
    });
  });
});
