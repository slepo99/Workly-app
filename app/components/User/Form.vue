<template>
  <UForm
    :state="form"
    :schema="schema"
    class="flex flex-col gap-4"
    @submit="emit('editUser')"
  >
    <UFormField label="User avatar" name="avatar">
      <div class="flex justify-center w-full">
        <div class="relative size-32">
          <img
            v-if="user.avatar && !isImageRemoved"
            :src="user.avatar"
            :alt="user.name"
            class="size-full rounded-full border border-default object-cover"
          />

          <UFileUpload
            v-else
            v-model="form.avatar"
            accept="image/png,image/jpeg,image/webp"
            icon="i-lucide-user-round"
            :label="undefined"
            :description="undefined"
            class="size-full rounded-full [&>div]:size-full [&>div]:rounded-full [&>div]:justify-center [&>div]:p-0"
          />

          <UButton
            v-if="user.avatar && !isImageRemoved"
            type="button"
            icon="i-lucide-trash-2"
            color="error"
            size="xs"
            class="absolute right-0 bottom-0 rounded-full"
            aria-label="Remove avatar"
            @click="emit('removeImage')"
          />
        </div>
      </div>
    </UFormField>
    <UFormField label="User name" name="name" required>
      <UInput v-model="form.name" placeholder="User name" class="w-full" />
    </UFormField>
    <UFormField label="User email" name="email" required>
      <UInput v-model="form.email" placeholder="User email" class="w-full" />
    </UFormField>
    <UFormField label="User position" name="position" required>
      <UInput
        v-model="form.position"
        placeholder="User position"
        class="w-full"
      />
    </UFormField>
    <UFormField label="Role" name="role" required>
      <USelect
        v-model="form.role"
        :items="getUserRoles"
        :disabled="!isAdmin"
        value-key="value"
        label-key="label"
        class="w-full"
      />
    </UFormField>
    <div class="flex flex-col gap-2 pt-2 sm:flex-row sm:justify-end">
      <UButton
        type="button"
        color="neutral"
        variant="outline"
        class="w-full justify-center sm:w-auto"
        @click="emit('closeModal')"
      >
        Cancel
      </UButton>

      <UButton
        type="submit"
        icon="i-lucide-save"
        class="w-full justify-center sm:w-auto"
        :loading="isSaving"
      >
        Save changes
      </UButton>
    </div>
  </UForm>
</template>

<script setup lang="ts">
import { P } from "vue-router/dist/index-D7ja2BKs.js";
import type { ZodType } from "zod";
import type {
  UserModel,
  UserUpdateFormModel,
} from "~/composables/api/useUsersApi/types";
import { ROLES } from "~/constants/roles";

const { isAdmin } = usePermissions();

withDefaults(
  defineProps<{
    form: UserUpdateFormModel;
    schema: ZodType;
    user: UserModel;
    isImageRemoved: boolean;
    isSaving: boolean;
  }>(),
  {
    isImageRemoved: false,
  },
);

const emit = defineEmits<{
  editUser: [];
  closeModal: [];
  removeImage: [];
}>();

const getUserRoles = computed(() => {
  return [
    {
      label: "Worker",
      value: ROLES.WORKER,
    },
    {
      label: "Admin",
      value: ROLES.ADMIN,
    },
    {
      label: "Manager",
      value: ROLES.MANAGER,
    },
    {
      label: "Superadmin",
      value: ROLES.SUPERADMIN,
    },
  ];
});
</script>

<style scoped></style>
