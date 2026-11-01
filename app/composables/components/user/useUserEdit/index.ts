import type {
  UserModel,
  UserUpdateFormModel,
} from "~/composables/api/useUsersApi/types";
import { useUserStore } from "~/stores/user";
import { ROLES, type ROLE } from "~/constants/roles";
import { z } from "zod";
import { useToast } from "#imports";

interface UserEditCallbacks {
  onUpdated?: () => void;
  onError?: (error: unknown) => void;
  onClose?: () => void;
}

export function useUserEdit(user: Ref<UserModel>, callbacks?: UserEditCallbacks,) {
  const userStore = useUserStore();
  const isOpen = ref(false);
  const isImageRemoved = ref(false);
  const isSaving = ref(false);
  const toast = useToast();

  const form = reactive<UserUpdateFormModel>({
    name: user.value.name,
    email: user.value.email,
    avatar: null,
    position: user.value.position ?? "",
    role: user.value.role,
  });

  function resetForm() {
    form.name = user.value.name;
    form.email = user.value.email;
    form.avatar = null;
    form.position = user.value.position ?? "";
    form.role = user.value.role;
    isImageRemoved.value = false;
  }
  const userRoleSchema = z.enum(Object.values(ROLES) as [ROLE, ...ROLE[]]);
  const schema = z.object({
    name: z
      .string()
      .min(1, "User name is required")
      .max(100, "User name is too long"),
    email: z
      .string()
      .min(1, "User email is required")
      .max(250, "User email is too long"),

    position: z.string().max(100, "Position is too long"),

    role: userRoleSchema,

    avatar: z.custom<File | null>(
      (value) =>
        value === null ||
        (typeof File !== "undefined" && value instanceof File),
      {
        message: "Invalid image file",
      },
    ),
  });
  function removeImage() {
    isImageRemoved.value = true;
  }
  const isProfileEdited = computed(() => {
    return (
      form.name !== user.value.name ||
      form.email !== user.value.email ||
      form.position !== (user.value.position ?? "") ||
      !!form.avatar ||
      isImageRemoved.value
    );
  });
  const isRoleEdited = computed(() => {
    return form.role !== user.value.role;
  });
  async function saveUser() {
    if (isSaving.value) return;

    const isProfileChanged = isProfileEdited.value;
    const isRoleChanged = isRoleEdited.value;

    if (!isProfileChanged && !isRoleChanged) {
      isOpen.value = false;
      return;
    }

    const { uploadFile, deleteFile } = useUploadsApi();
    const { updateUser, updateUserRole } = useUsersApi();
    const userId = user.value.id;
    let uploadedImagePath: string | null = null;

    isSaving.value = true;

    try {
      if (isRoleChanged) {
        await updateUserRole(userId, form.role);
      }

      if (isProfileChanged) {
        let imageUrl: string | null = user.value.avatar;

        if (form.avatar) {
          const uploadedImage = await uploadFile(form.avatar);

          imageUrl = uploadedImage.url;
          uploadedImagePath = uploadedImage.path;
        } else if (isImageRemoved.value) {
          imageUrl = null;
        }

        await updateUser(userId, {
          name: form.name,
          email: form.email,
          position: form.position,
          avatar: imageUrl,
        });
      }

      isOpen.value = false;
      // callbacks?.onUpdated?.();

      toast.add({
        title: "User updated",
        description: "User has been successfully updated.",
        color: "success",
      });
    } catch (error) {
      if (uploadedImagePath) {
        await deleteFile(uploadedImagePath).catch((deleteError) => {
          console.error("Failed to delete uploaded image:", deleteError);
        });
      }

      console.error("Failed to update user:", error);

      toast.add({
        title: "Failed to update user",
        description: "Please try again.",
        color: "error",
      });
    } finally {
      isSaving.value = false;
    }
  }
  //todo refactor component, do not let useUserEdit affect on store,
  interface UserEditCallbacks {
    onUpdated?: () => void;
    onError?: (error: unknown) => void;
    onClose?: () => void;
  }

  // export function useUserEdit(
  //   user: Ref<UserModel>,
  //   callbacks?: UserEditCallbacks,
  // ) {

  //       callbacks?.onUpdated?.();
  // const {
  //   // ...
  // } = useUserEdit(toRef(props, "user"), {
  //   onUpdated: () => emit("updated"),
  //   onError: (error) => emit("error", error),
  //   onClose: () => emit("close"),
  // });
  return {
    isOpen,
    resetForm,
    form,
    schema,
    isImageRemoved,
    removeImage,
    isSaving,
    saveUser,
  };
}
