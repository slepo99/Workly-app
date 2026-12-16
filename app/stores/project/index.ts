import { defineStore } from "pinia";
import type { ProjectModel } from "~/composables/api/useProjectsApi/types";
import type { ProjectMemberModel } from "~/composables/api/useProjectMembersApi/types";
import type { UserModel } from "~/composables/api/useUsersApi/types";
import type { TasksModel } from "~/composables/api/useTasksApi/types";
import { getFormattedMembersForSelect } from "./helpers";

interface ProjectStateModel {
  project: ProjectModel | null;
  projectMembers: ProjectMemberModel[];
  projectTasks: TasksModel[];
  availableUsers: UserModel[];
  beingEditedTaskId: string | null;
}

export const useProjectStore = defineStore("project", {
  state: (): ProjectStateModel => {
    return {
      project: null,
      projectMembers: [],
      projectTasks: [],
      availableUsers: [],
      beingEditedTaskId: null,
    };
  },

  getters: {
    getTaskByTaskId(state) {
      return (
        state.projectTasks.find(
          (task) => task.id === state.beingEditedTaskId,
        ) || null
      );
    },
    getMembersForSelect(state) {
      return getFormattedMembersForSelect(state.projectMembers);
    },
  },

  actions: {
    // setProjectMemberNewRole(member: AllProjectMembersResponseModel) {
    //   const index = this.projectMembers.findIndex(
    //     (m) => m.user.id === member.userId,
    //   );
    //   if (index !== -1 && this.projectMembers[index]) {
    //     this.projectMembers[index].role = member.role;
    //   }
    // },
    setTaskId(taskId?: string) {
      this.beingEditedTaskId = taskId?.length && taskId.length ? taskId : null;
    },

    async loadProjectById(id: string) {
      const { getProjectById } = useProjectsApi();

      const project = await getProjectById(id);

      this.project = project;
    },

    async loadProjectMembers(projectId: string) {
      const { getProjectMembersById } = useProjectMembersApi();

      const projectMembers = await getProjectMembersById(projectId);

      this.projectMembers = projectMembers;
    },

    async loadProjectTasks(projectId: string) {
      const { getProjectTasks } = useTasksApi();

      const tasks = await getProjectTasks(projectId);

      this.projectTasks = tasks.tasks;
    },

    async loadAvailableUsersForProject(projectId: string) {
      const { getAvailableUsersForProject } = useProjectsApi();

      const users = await getAvailableUsersForProject(projectId);

      this.availableUsers = users;
    },
  },
});
