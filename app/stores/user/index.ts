import { defineStore } from "pinia";
import type {
  UserModel,
  UserPersonalStatsModel,
} from "~/composables/api/useUsersApi/types";
import { USER_GROUPED_TASKS_PAGINATION } from "~/constants/api";
import type { GroupedTasksProjectModel } from "~/composables/api/useTasksApi/types";

const groupedTasksControllers = new WeakMap<object, AbortController>();

interface UserStateModel {
  user: UserModel | null;
  groupedTasks: GroupedTasksProjectModel[];
  page: number;
  total: number;
  totalPages: number;
  userStats: UserPersonalStatsModel | null;
}
export const useUserStore = defineStore("user", {
  state: (): UserStateModel => {
    return {
      user: null,
      groupedTasks: [],
      page: USER_GROUPED_TASKS_PAGINATION.PAGE,
      total: 0,
      totalPages: 0,
      userStats: null,
    };
  },

  getters: {},

  actions: {
    cancelGroupedTasksLoad() {
      const controller = groupedTasksControllers.get(this.$state);

      if (!controller) {
        return;
      }

      controller.abort();
      groupedTasksControllers.delete(this.$state);
    },

    async loadUser(userId: string) {
      const { getUserById } = useUsersApi();
      const user = await getUserById(userId);
      this.user = user;
    },

    async loadUserGroupedTasks(
      userId: string,
      page = USER_GROUPED_TASKS_PAGINATION.PAGE,
    ) {
      const { getGroupedTasksByUserId } = useTasksApi();

      this.cancelGroupedTasksLoad();
      const controller = new AbortController();

      groupedTasksControllers.set(this.$state, controller);

      try {
        const response = await getGroupedTasksByUserId({
          userId,
          page,
          limit: USER_GROUPED_TASKS_PAGINATION.LIMIT,
          signal: controller.signal,
        });
        if (
          controller.signal.aborted ||
          groupedTasksControllers.get(this.$state) !== controller
        ) {
          return;
        }
        this.groupedTasks = response.projects;
        this.page = response.page;
        this.total = response.total;
        this.totalPages = response.totalPages;
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }
        throw error;
      } finally {
        if (groupedTasksControllers.get(this.$state) === controller) {
          groupedTasksControllers.delete(this.$state);
        }
      }
    },

    async loadUserPersonalStats(userId: string) {
      const { getUserPersonalStats } = useUsersApi();
      const response = await getUserPersonalStats(userId);
      this.userStats = response;
    },
  },
});
