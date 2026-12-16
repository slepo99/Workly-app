import { useAuthStore } from "~/stores/auth";
import { useDashboardStore } from "~/stores/dashboard";
import { useProjectStore } from "~/stores/project";
import { useProjectsStore } from "~/stores/projects";
import { useTasksStore } from "~/stores/tasks";
import { useTaskStore } from "~/stores/task";
import { useUserStore } from "~/stores/user";
import { useUsersStore } from "~/stores/users";
import { useMeetingsStore } from "~/stores/meetings";

export function useResetStores() {
  const authStore = useAuthStore();
  const dashboardStore = useDashboardStore();
  const projectStore = useProjectStore();
  const projectsStore = useProjectsStore();
  const tasksStore = useTasksStore();
  const taskStore = useTaskStore();
  const userStore = useUserStore();
  const usersStore = useUsersStore();
  const meetingsStore = useMeetingsStore();

  function resetAllStores() {
    dashboardStore.$reset();
    projectStore.$reset();
    projectsStore.$reset();
    tasksStore.$reset();
    taskStore.$reset();
    userStore.$reset();
    usersStore.$reset();
    authStore.$reset();
    meetingsStore.$reset();
  }

  return {
    resetAllStores,
  };
}
