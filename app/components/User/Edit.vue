<template>
  <UModal v-model:open="isOpen" title="Edit user" @enter="resetForm">
    <slot name="trigger" />

    <template #body>
      <UserForm
        :form="form"
        :schema="schema"
        :user="user"
        :isImageRemoved="isImageRemoved"
        :isSaving
        @removeImage="removeImage"
        @closeModal="isOpen = false"
        @editUser="saveUser"
    /></template>
  </UModal>
</template>

<script setup lang="ts">
import type { UserModel } from "~/composables/api/useUsersApi/types";
import { useUserEdit } from "~/composables/components/user/useUserEdit";
const props = defineProps<{
  user: UserModel;
}>();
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
  saveUser
} = useUserEdit(refUser, {
    onUpdated: () => emits("updated")
  });
</script>

<style scoped></style>
