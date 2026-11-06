import { useUserStore } from "~/stores/user";
import type { BreadcrumbItem } from "@nuxt/ui";

export function useUser(userId: Ref<string>) {
  const userStore = useUserStore();

  async function onFirstLoadUser() {
    await callOnce(
      `user`,
      async () => {
        //todo: implement try catch
        await Promise.all([
          userStore.loadUser(userId.value),
          userStore.loadUserGroupedTasks(userId.value),
          userStore.loadUserPersonalStats(userId.value),
        ]);
      },
      { mode: "navigation" },
    );
  }

  function getBreadcumbs(userId: string): BreadcrumbItem[] {
    return [
      {
        label: "Users",
        icon: "i-lucide-folder",
        to: "/users",
      },
      {
        label: userStore.user?.name,
        icon: "i-lucide-file-text",
        to: `/users/${userId}`,
      },
    ];
  }

  async function updateUserTasks(page: number, userId: string) {
    await userStore.loadUserGroupedTasks(userId, page);
  }

  async function updateUser() {
    await userStore.loadUser(userId.value);
  }
  function navigateToUsers() {
    navigateTo("/users");
  }
  return {
    onFirstLoadUser,
    getBreadcumbs,
    updateUserTasks,
    updateUser,
    navigateToUsers,
  };
}
