import { defineStore } from "pinia";
import { ta } from "zod/v4/locales";
import type { DashboardStatsModel } from "~/composables/api/useDashboardApi/types";
import type { MeetingModel } from "~/composables/api/useMeetingsApi/types";
import type { TasksModel } from "~/composables/api/useTasksApi/types";
interface DashboardStateModel {
  stats: DashboardStatsModel;
  isLoading: boolean;
  recentTasks: TasksModel[];
  upcomingDeadlines: TasksModel[];
  tasksList: TasksModel[];
  upcomingMeeting: MeetingModel | null
}

export const useDashboardStore = defineStore("dashboard", {
  state: (): DashboardStateModel => {
    return {
      stats: {
        totalTasks: 0,
        completedTasks: 0,
        totalProjects: 0,
        totalUsers: 0,
      },
      isLoading: false,
      recentTasks: [],
      upcomingDeadlines: [],
      tasksList: [],
      upcomingMeeting: null
    };
  },

  getters: {},

  actions: {
    async loadStats() {
      const { getDashboardStats } = useDashboardApi();
      const stats = await getDashboardStats();
      this.stats = stats;
    },
    async loadDashboardTasks() {
      const { getDashboardTasks } = useDashboardApi();
      const tasks = await getDashboardTasks();
      this.recentTasks = tasks.recentTasks;
      this.upcomingDeadlines = tasks.upcomingDeadlines;
    },
    async loadTasks() {
      const { getTasks } = useTasksApi();
      const tasks = await getTasks();
      this.tasksList = tasks.tasks;
    },
    async loadUpcomingMeeting() {
      const { getMeetings } = useMeetingsApi()
      const meeting = await getMeetings({page: 1, limit: 1})
      this.upcomingMeeting = meeting.meetings[0] ? meeting.meetings[0] : null
    }
  },
});
