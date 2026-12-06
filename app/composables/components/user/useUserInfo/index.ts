import type { UserModel } from "~/composables/api/useUsersApi/types";
import { useToast } from "#imports";
import type { DropdownMenuItem } from "@nuxt/ui";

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

  async function onRemoveUser() {
    const { deleteUser } = useUsersApi();
    isUserRemoving.value = true;
    try {
      await deleteUser(user.value.id);
      callbacks?.onUpdated?.();
    } catch (e: any) {
      toast.add({
        title: "Failed to delete user",
        description: e.statusMessage,
        color: "error",
      });
    } finally {
      isUserRemoving.value = false;
      isUserRemoveModalOpen.value = false;
    }
  }

  const dropDownMenuItems = computed<DropdownMenuItem[][]>(() => [
    [
      {
        label: "Delete user",
        icon: "i-lucide-trash-2",
        color: "error" as const,
        onSelect: () => {
          isUserRemoveModalOpen.value = true;
        },
      },
    ],
  ]);
  return {
    isUserRemoveModalOpen,
    isUserRemoving,
    dropDownMenuItems,
    onRemoveUser,
  };
}
