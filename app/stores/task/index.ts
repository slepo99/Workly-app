import { defineStore } from "pinia";
import type { TasksModel } from "~/composables/api/useTasksApi/types";

interface TaskStateModel {
  task: TasksModel | null;
}

export const useTaskStore = defineStore("task", {
  state: (): TaskStateModel => {
    return {
      task: null,
    };
  },

  getters: {},

  actions: {
    async loadTaskById(taskId: string) {
      const { getTaskById } = useTasksApi();
      const task = await getTaskById(taskId);
      this.task = task;
    },
  },
});
