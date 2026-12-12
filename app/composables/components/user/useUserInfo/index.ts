import type { UserModel } from "~/composables/api/useUsersApi/types";
import { useToast } from "#imports";

interface UserInfoCallbacks {
  onUpdated?: () => void;
  onError?: (error: unknown) => void;
  onClose?: () => void;
}

export function useUserInfo(
  user: Ref<UserModel>,
  callbacks?: UserInfoCallbacks,
) {
  const isUserRemoveModalOpen = ref(false);
  const isUserRemoving = ref(false);
  const toast = useToast();
  const { t } = useI18n();

  async function onRemoveUser() {
    const { deleteUser } = useUsersApi();

    isUserRemoving.value = true;

    try {
      await deleteUser(user.value.id);
      callbacks?.onUpdated?.();
    } catch (error: unknown) {
      toast.add({
        title: t("users.toast.deleteFailed"),
        description: error instanceof Error ? error.message : undefined,
        color: "error",
      });
    } finally {
      isUserRemoving.value = false;
      isUserRemoveModalOpen.value = false;
    }
  }

  return {
    isUserRemoveModalOpen,
    isUserRemoving,
    onRemoveUser,
  };
}
