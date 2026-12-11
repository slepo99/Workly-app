import type {
  UserModel,
  UserUpdateFormModel,
} from "~/composables/api/useUsersApi/types";
import { ROLES, type ROLE } from "~/constants/roles";
import { z } from "zod";
import { useToast } from "#imports";

interface UserEditCallbacks {
  onUpdated?: () => void;
  onError?: (error: unknown) => void;
  onClose?: () => void;
}

export function useUserEdit(
  user: Ref<UserModel>,
  callbacks?: UserEditCallbacks,
) {
  const isOpen = ref(false);
  const isImageRemoved = ref(false);
  const isSaving = ref(false);
  const toast = useToast();
  const { t } = useI18n();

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

  const schema = computed(() => z.object({
    name: z
      .string()
      .min(1, t("users.detail.validation.nameRequired"))
      .max(100, t("users.detail.validation.nameTooLong")),
    email: z
      .string()
      .min(1, t("users.detail.validation.emailRequired"))
      .max(250, t("users.detail.validation.emailTooLong")),

    position: z.string().max(100, t("users.detail.validation.positionTooLong")),

    role: userRoleSchema,

    avatar: z.custom<File | null>(
      (value) =>
        value === null ||
        (typeof File !== "undefined" && value instanceof File),
      {
        message: t("users.detail.validation.invalidImage"),
      },
    ),
  }));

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
      callbacks?.onUpdated?.();

      toast.add({
        title: t("users.detail.toast.userUpdated"),
        description: t("users.detail.toast.userUpdatedDescription"),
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
        title: t("users.detail.toast.updateFailed"),
        description: t("users.detail.toast.tryAgain"),
        color: "error",
      });
    } finally {
      isSaving.value = false;
    }
  }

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
