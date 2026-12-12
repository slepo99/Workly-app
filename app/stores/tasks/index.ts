import { defineStore } from "pinia";
import type {
  TasksModel,
  TaskSort,
  GroupedTasksProjectModel,
} from "~/composables/api/useTasksApi/types";
import { type TaskStatus } from "~/constants/taskStatuses";
import { GROUPED_TASKS_PAGINATION } from "~/constants/api";
import { TASK_SORT_FIELDS, TASK_SORT_ORDERS } from "~/constants/taskSort";

const tasksControllers = new WeakMap<object, AbortController>();

interface TasksStateModel {
  tasks: TasksModel[];
  isLoading: boolean;
  page: number;
  total: number;
  totalPages: number;
  search: string;
  statuses: TaskStatus[];
  sortBy: TaskSort;
  groupedTasks: GroupedTasksProjectModel[];
}

export const useTasksStore = defineStore("tasks", {
  state: (): TasksStateModel => {
    return {
      tasks: [],
      isLoading: false,
      page: GROUPED_TASKS_PAGINATION.PAGE,
      total: 0,
      totalPages: 0,
      search: "",
      statuses: [],
      sortBy: TASK_SORT_FIELDS.END_DATE,
      groupedTasks: [],
    };
  },

  getters: {},

  actions: {
    resetSearch() {
      this.search = "";
    },
    cancelTasksLoad() {
      const controller = tasksControllers.get(this.$state);

      if (!controller) {
        return;
      }

      controller.abort();
      tasksControllers.delete(this.$state);
    },
    async loadAllTasks() {
      const { getTasks } = useTasksApi();

      this.isLoading = true;

      try {
        const tasks = await getTasks();

        this.tasks = tasks.tasks;
      } finally {
        this.isLoading = false;
      }
    },
    async loadGroupedTasks(page = GROUPED_TASKS_PAGINATION.PAGE) {
      const { getGroupedTasks } = useTasksApi();

      this.cancelTasksLoad();

      const controller = new AbortController();

      tasksControllers.set(this.$state, controller);

      try {
        const response = await getGroupedTasks({
          page,
          limit: GROUPED_TASKS_PAGINATION.LIMIT,
          search: this.search,
          statuses: this.statuses,
          sort: this.sortBy,
          order: TASK_SORT_ORDERS.ASC,
          signal: controller.signal,
        });

        if (
          controller.signal.aborted ||
          tasksControllers.get(this.$state) !== controller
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
        if (tasksControllers.get(this.$state) === controller) {
          tasksControllers.delete(this.$state);
        }
      }
    },
  },
});
