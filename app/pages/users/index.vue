<template>
  <UPage>
    <div
      class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
    >
      <div>
        <h1 class="text-2xl font-semibold">{{ t("users.page.title") }}</h1>

        <p class="mt-1 text-sm text-muted">
          {{ t("users.page.subtitle") }}
        </p>
      </div>

      <UInput
        v-model="usersStore.search"
        icon="i-lucide-search"
        size="lg"
        variant="soft"
        :placeholder="t('users.page.search')"
        class="w-full sm:w-72"
        :ui="{
          base: 'rounded-full',
        }"
        @update:model-value="searchUsers"
      >
        <template v-if="usersStore.search" #trailing>
          <UButton
            color="neutral"
            variant="link"
            size="sm"
            icon="i-lucide-circle-x"
            :aria-label="t('users.page.clearSearch')"
            @click="clearSearchInput"
          />
        </template>
      </UInput>
    </div>
    <UsersStats
      v-if="usersStore.stats"
      :stats="usersStore.stats"
      class="mt-4"
    />

    <div v-if="isUsersLoading" class="w-full overflow-x-auto mt-4">
      <table class="w-full min-w-[900px] table-fixed">
        <tbody>
          <UsersSkeletonsUserRowSkeleton
            v-for="n in USERS_PAGINATION.LIMIT"
            :key="n"
          />
        </tbody>
      </table>
    </div>

    <div
      v-else-if="!isUsersLoading && !usersStore.users.length"
      class="mt-8 flex items-center justify-center"
    >
      <span class="text-3xl">{{ t("users.page.empty") }}</span>
    </div>

    <UsersTable
      v-else
      :users="usersStore.users"
      class="mt-4"
      @remove="triggerUserRemove"
    />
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
    <div class="flex items-center justify-center mt-4">
      <UPagination
        v-if="
          usersStore.users.length && usersStore.total > USERS_PAGINATION.LIMIT
        "
        v-model:page="usersStore.page"
        :items-per-page="USERS_PAGINATION.LIMIT"
        :total="usersStore.total"
        @update:page="updateUsersPage"
      />
    </div>
  </UPage>
</template>

<script setup lang="ts">
import { useUsers } from "~/composables/pages/useUsers";
import { useUsersStore } from "~/stores/users";
import { USERS_PAGINATION } from "~/constants/api";

const { t } = useI18n();

useAppSeo({
  title: () => t("users.page.title"),

  description: () => t("users.page.subtitle"),
});
// definePageMeta({
//   middleware: ["management"],
// });

const {
  onFirstLoadUsers,
  updateUsersPage,
  searchUsers,
  clearSearchInput,
  triggerUserRemove,
  onRemoveUser,
  isUserRemoveModalOpen,
  isUserRemoving,
  isUsersLoading,
} = useUsers();

const usersStore = useUsersStore();

await onFirstLoadUsers();
</script>

<style scoped></style>
