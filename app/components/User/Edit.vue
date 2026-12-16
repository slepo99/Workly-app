<template>
  <UModal
    v-model:open="isOpen"
    :title="t('users.detail.edit.title')"
    @enter="resetForm"
  >
    <slot name="trigger" />

    <template #body>
      <UserForm
        :form="form"
        :schema="schema"
        :user="user"
        :is-image-removed="isImageRemoved"
        :is-saving
        @remove-image="removeImage"
        @close-modal="isOpen = false"
        @edit-user="saveUser"
    /></template>
  </UModal>
</template>

<script setup lang="ts">
import type { UserModel } from "~/composables/api/useUsersApi/types";
import { useUserEdit } from "~/composables/components/user/useUserEdit";

const props = defineProps<{
  user: UserModel;
}>();

const { t } = useI18n();

const emits = defineEmits<{
  (e: "updated"): void;
}>();

const refUser = toRef(props, "user");

const {
  isOpen,
  resetForm,
  form,
  schema,
  isImageRemoved,
  removeImage,
  isSaving,
  saveUser,
} = useUserEdit(refUser, {
  onUpdated: () => emits("updated"),
});
</script>

<style scoped></style>
