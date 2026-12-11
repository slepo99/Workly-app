import { useUsersStore } from "~/stores/users";
import { useDebouncedFn } from "~/composables/useDebounce";
import { useUsersApi } from "#imports";
import { useToast } from "#imports";

export function useUsers() {
  const usersStore = useUsersStore();
  const toast = useToast();
  const selectedUserId = ref("");
  const isUserRemoveModalOpen = ref(false);
  const isUserRemoving = ref(false);

  const { isLoading: isUsersLoading, run } = useLatestLoading();

  async function load(page?: number) {
    try {
      await run(() => usersStore.loadAllUsers(page));
    } catch {
      toast.add({
        title: "Error loading users",
        description: "Failed to load users data",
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
            usersStore.loadAllUsers(),
            usersStore.loadUsersStats(),
          ]);
        },
        { mode: "navigation" },
      );
    } catch {
      toast.add({
        title: "Error loading users",
        description: "Failed to load users data",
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
      } catch (e: any) {
        toast.add({
          title: "Failed to delete user",
          description: e.statusMessage,
          color: "error",
        });
        return;
      }

      await load();

      try {
        await usersStore.loadUsersStats();
      } catch {
        toast.add({
          title: "User deleted",
          description: "Failed to refresh users statistics",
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
