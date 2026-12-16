<template>
  <div
    class="card-shadow flex flex-col gap-4 rounded-xl bg-elevated p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4 lg:gap-6 lg:p-6"
  >
    <div class="flex min-w-0 items-center gap-4">
      <UIAppImage :src="user.avatar" :alt="user.name" class="shrink-0" />
      <span class="truncate text-base font-bold sm:text-xl">
        {{ user.name }}
      </span>
    </div>

    <div
      class="flex w-full items-center justify-between gap-4 sm:w-auto sm:justify-normal"
    >
      <UserEdit
        v-if="isAdmin || authStore.user?.id === user.id"
        :user="user"
        @updated="emits('updated')"
      >
        <template #trigger>
          <UButton
            :label="t('users.detail.actions.edit')"
            icon="i-lucide-edit-2"
            color="secondary"
            class="min-w-0 cursor-pointer justify-center"
          />
        </template>
      </UserEdit>

      <UDropdownMenu v-if="isAdmin" :items="dropDownMenuItems">
        <UButton
          icon="i-lucide-more-horizontal"
          class="rounded-full hover:bg-accented"
          color="secondary"
          variant="ghost"
        />
      </UDropdownMenu>

      <UModal
        v-model:open="isUserRemoveModalOpen"
        :title="t('users.remove.title')"
        :description="t('users.remove.description')"
        :close="false"
        :dismissible="!isUserRemoving"
      >
        <template #body="{ close }">
          <div class="flex items-center justify-between">
            <UButton
              :label="t('users.remove.cancel')"
              color="neutral"
              variant="outline"
              :disabled="isUserRemoving"
              @click="close"
            />
            <UButton
              :loading="isUserRemoving"
              :label="t('users.remove.confirm')"
              color="neutral"
              @click="onRemoveUser"
            />
          </div>
        </template>
      </UModal>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { UserModel } from "~/composables/api/useUsersApi/types";
import { useUserInfo } from "~/composables/components/user/useUserInfo";
import { useAuthStore } from "~/stores/auth";
import type { DropdownMenuItem } from "@nuxt/ui";

const authStore = useAuthStore();
const { t } = useI18n();
const { isAdmin } = usePermissions();

const props = defineProps<{
  user: UserModel;
}>();

const emits = defineEmits<{
  (e: "updated" | "deleted"): void;
}>();

const userRef = computed(() => props.user);

const { isUserRemoveModalOpen, isUserRemoving, onRemoveUser } = useUserInfo(
  userRef,
  {
    onUpdated: () => emits("deleted"),
  },
);

const dropDownMenuItems = computed<DropdownMenuItem[][]>(() => [
  [
    {
      label: t("users.detail.actions.delete"),
      icon: "i-lucide-trash-2",
      color: "error" as const,

      onSelect: () => {
        isUserRemoveModalOpen.value = true;
      },
    },
  ],
]);
</script>

<style scoped></style>
