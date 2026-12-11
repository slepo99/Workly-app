import { useUserStore } from "~/stores/user";

export function useUser(userId: Ref<string>) {
  const userStore = useUserStore();
  const toast = useToast();
  const { t } = useI18n();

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
        title: t("users.detail.toast.loadFailed"),
        description: t("users.detail.toast.loadFailedDescription"),
        color: "error",
      });
    }
  }

  async function updateUserTasks(page: number, userId: string) {
    try {
      await run(() => userStore.loadUserGroupedTasks(userId, page));
    } catch {
      toast.add({
        title: t("users.detail.toast.tasksLoadFailed"),
        description: t("users.detail.toast.tasksLoadFailedDescription"),
        color: "error",
      });
    }
  }

  async function updateUser() {
    try {
      await userStore.loadUser(userId.value);
    } catch {
      toast.add({
        title: t("users.detail.toast.updateFailed"),
        description: t("users.detail.toast.updateFailedDescription"),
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
