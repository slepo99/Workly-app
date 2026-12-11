import { useUsersStore } from "~/stores/users";
import { useDebouncedFn } from "~/composables/useDebounce";
import { useUsersApi, useToast  } from "#imports";

export function useUsers() {
  const usersStore = useUsersStore();
  const route = useRoute();
  const router = useRouter();
  const toast = useToast();
  const { t } = useI18n();
  const selectedUserId = ref("");
  const isUserRemoveModalOpen = ref(false);
  const isUserRemoving = ref(false);

  const { isLoading: isUsersLoading, run } = useLatestLoading();

  function getRouteState() {
    const rawPage = Number(route.query.page);

    return {
      page: Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1,
      search: typeof route.query.search === "string" ? route.query.search : "",
    };
  }

  function applyRouteState(state = getRouteState()) {
    usersStore.$patch(state);
  }

  function syncRouteState() {
    void router.replace({
      query: {
        ...route.query,
        page: usersStore.page === 1 ? undefined : String(usersStore.page),
        search: usersStore.search || undefined,
      },
    });
  }

  applyRouteState();

  watch(
    () => [usersStore.page, usersStore.search],
    syncRouteState,
  );

  watch(
    () => route.query,
    () => {
      const previous = JSON.stringify([usersStore.page, usersStore.search]);
      const state = getRouteState();

      applyRouteState(state);

      if (previous !== JSON.stringify([state.page, state.search])) {
        void load(state.page);
      }
    },
    { deep: true },
  );

  async function load(page?: number) {
    try {
      await run(() => usersStore.loadAllUsers(page));
    } catch {
      toast.add({
        title: t("users.toast.loadFailed"),
        description: t("users.toast.loadFailedDescription"),
        color: "error",
      });
    }
  }

  // todo: synchronize the initial loading order across all components
  async function onFirstLoadUsers() {
    try {
      await callOnce(
        "users",
        async () => {
          await Promise.all([
            usersStore.loadAllUsers(usersStore.page),
            usersStore.loadUsersStats(),
          ]);
        },
        { mode: "navigation" },
      );
    } catch {
      toast.add({
        title: t("users.toast.loadFailed"),
        description: t("users.toast.loadFailedDescription"),
        color: "error",
      });
    }
  }

  function updateUsersPage(page: number) {
    return load(page);
  }

  const searchUsers = useDebouncedFn(() => load());

  function clearSearchInput() {
    usersStore.resetSearch();

    return load();
  }

  async function onRemoveUser() {
    const { deleteUser } = useUsersApi();

    isUserRemoving.value = true;

    try {
      try {
        await deleteUser(selectedUserId.value);
      } catch (error) {
        toast.add({
          title: t("users.toast.deleteFailed"),
          description:
            error instanceof Error ? error.message : t("users.toast.deleteFailed"),
          color: "error",
        });

        return;
      }

      await load();

      try {
        await usersStore.loadUsersStats();
      } catch {
        toast.add({
          title: t("users.toast.userDeleted"),
          description: t("users.toast.statsRefreshFailed"),
          color: "warning",
        });
      }
    } finally {
      isUserRemoving.value = false;
      isUserRemoveModalOpen.value = false;
    }
  }

  function triggerUserRemove(userId: string) {
    selectedUserId.value = userId;
    isUserRemoveModalOpen.value = true;
  }

  return {
    onFirstLoadUsers,
    updateUsersPage,
    searchUsers,
    clearSearchInput,
    onRemoveUser,
    triggerUserRemove,
    isUserRemoveModalOpen,
    isUserRemoving,
    isUsersLoading,
  };
}
