import { defineStore } from "pinia";
import type {
  TasksModel,
  TaskLogModel,
  TaskCommentModel,
} from "~/composables/api/useTasksApi/types";
import { getTaskLogsWithComments } from "./helpers";
import type { ProjectMemberModel } from "~/composables/api/useProjectMembersApi/types";
import type { ProjectModel } from "~/composables/api/useProjectsApi/types";
import { getFormattedMembersForSelect } from "../project/helpers";

interface TaskStateModel {
  task: TasksModel | null;
  taskLogs: TaskLogModel[];
  taskComments: TaskCommentModel[];
  projectMembers: ProjectMemberModel[];
  project: ProjectModel | null;
}

export const useTaskStore = defineStore("task", {
  state: (): TaskStateModel => {
    return {
      task: null,
      taskLogs: [],
      taskComments: [],
      projectMembers: [],
      project: null,
    };
  },

  getters: {
    getTaskActivity(state) {
      return getTaskLogsWithComments(state.taskLogs, state.taskComments);
    },
    getMembersForSelect(state) {
      return getFormattedMembersForSelect(state.projectMembers);
    },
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

    async loadProjectMembers(projectId: string) {
      const { getProjectMembersById } = useProjectMembersApi();

      const projectMembers = await getProjectMembersById(projectId);

      this.projectMembers = projectMembers;
    },

    async loadProjectById(id: string) {
      const { getProjectById } = useProjectsApi();

      const project = await getProjectById(id);

      this.project = project;
    },
  },
});
