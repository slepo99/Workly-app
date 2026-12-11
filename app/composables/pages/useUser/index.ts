import { useUserStore } from "~/stores/user";

export function useUser(userId: Ref<string>) {
  const userStore = useUserStore();
  const toast = useToast();

  const { isLoading: isTasksLoading, run } = useLatestLoading();

  async function onFirstLoadUser() {
    try {
      await callOnce(
        `user-${userId.value}`,
        async () => {
          await Promise.all([
            userStore.loadUser(userId.value),
            userStore.loadUserGroupedTasks(userId.value),
            userStore.loadUserPersonalStats(userId.value),
          ]);
        },
        { mode: "navigation" },
      );
    } catch {
      toast.add({
        title: "Error loading user",
        description: "Failed to load user data",
        color: "error",
      });
    }
  }

  async function updateUserTasks(page: number, userId: string) {
    try {
      await run(() => userStore.loadUserGroupedTasks(userId, page));
    } catch {
      toast.add({
        title: "Error loading user tasks",
        description: "Failed to load tasks",
        color: "error",
      });
    }
  }

  async function updateUser() {
    try {
      await userStore.loadUser(userId.value);
    } catch {
      toast.add({
        title: "Error updating user",
        description: "Failed to refresh user data",
        color: "error",
      });
    }
  }

  function navigateToUsers() {
    navigateTo("/users");
  }

  return {
    onFirstLoadUser,
    updateUserTasks,
    updateUser,
    navigateToUsers,
    isTasksLoading,
  };
}
