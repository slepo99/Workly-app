import { defineStore } from "pinia";
import type {
  TasksModel,
  TaskLogModel,
  TaskCommentModel,
} from "~/composables/api/useTasksApi/types";
import { getTaskLogsWithComments } from "./helpers";

interface TaskStateModel {
  task: TasksModel | null;
  taskLogs: TaskLogModel[];
  taskComments: TaskCommentModel[];
}

export const useTaskStore = defineStore("task", {
  state: (): TaskStateModel => {
    return {
      task: null,
      taskLogs: [],
      taskComments: [],
    };
  },

  getters: {
    getTaskActivity(state) {
      return getTaskLogsWithComments(state.taskLogs, state.taskComments)
    }
  },
  
  actions: {
    async loadTaskById(taskId: string) {
      const { getTaskById } = useTasksApi();
      const task = await getTaskById(taskId);
      this.task = task;
    },

    async loadTaskLogs(taskId: string) {
      const { getTaskLogs } = useTasksApi();
      const logs = await getTaskLogs(taskId);
      this.taskLogs = logs;
    },

    async loadTaskComments(taskId: string) {
      const { getTaskComments } = useTasksApi();
      const comments = await getTaskComments(taskId);
      this.taskComments = comments;
    },
  },
});
