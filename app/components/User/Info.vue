<template>
  <div
    class="flex card-shadow flex flex-row justify-between gap-4 rounded-xl bg-elevated p-3 sm:p-4 lg:gap-6 lg:p-6"
  >
    <div class="flex items-start gap-4">
      <!-- todo: move to no-image ui component -->

      <img
        v-if="user.avatar"
        :src="user.avatar"
        alt="User avatar"
        class="h-12 w-12 shrink-0 rounded-full object-cover sm:h-18 sm:w-18"
      />

      <div
        v-else
        class="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-dashed border-neutral-300 text-muted dark:border-neutral-600 sm:h-22 sm:w-22"
      >
        <UIcon name="i-lucide-user-round" class="h-6 w-6" />
      </div>
      <span class="truncate text-base font-bold sm:text-xl">
        {{ user.name }}</span
      >
    </div>
    <div class="flex items-start gap-4">
      <UserEdit :user="user" @updated="emits('updated')">
        <template #trigger>
          <UButton
            label="Edit user"
            icon="i-lucide-edit-2"
            color="secondary"
            class="min-w-0 cursor-pointer justify-center"
          />
        </template>
      </UserEdit>

      <UDropdownMenu :items="dropDownMenuItems">
        <UButton
          icon="i-lucide-more-horizontal"
          class="rounded-full hover:bg-accented"
          color="secondary"
          variant="ghost"
        />
      </UDropdownMenu>
    </div>
    <UModal
      v-model:open="isUserRemoveModalOpen"
      title="Remove task"
      description="Are you sure you want to remove user ?"
      :close="false"
      :dismissible="!isUserRemoving"
    >
      <template #body="{ close }">
        <div class="flex items-center justify-between">
          <UButton
            label="Cancel"
            color="neutral"
            variant="outline"
            :disabled="isUserRemoving"
            @click="close"
          />
          <UButton
            :loading="isUserRemoving"
            label="Remove"
            color="neutral"
            @click="onRemoveUser"
          />
        </div>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import type { UserModel } from "~/composables/api/useUsersApi/types";
import { useUserInfo } from "~/composables/components/user/useUserInfo";

const props = defineProps<{
  user: UserModel;
}>();

const emits = defineEmits<{
  (e: "updated"): void;
  (e: "deleted"): void;
}>();

const userRef = computed(() => props.user);

const {
  isUserRemoveModalOpen,
  isUserRemoving,
  dropDownMenuItems,
  onRemoveUser,
} = useUserInfo(userRef, {
  onUpdated: () => emits("deleted"),
});
</script>

<style scoped></style>
