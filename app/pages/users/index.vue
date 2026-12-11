<template>
  <UPage>
    <div class="flex items-center justify-between gap-2">
      <div>
        <h1 class="text-2xl font-semibold">Users</h1>

        <p class="mt-1 text-sm text-muted">
          Manage employees, roles and access
        </p>
      </div>
      <UInput
        v-model="usersStore.search"
        icon="i-lucide-search"
        size="lg"
        variant="soft"
        placeholder="Search project..."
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
            aria-label="Clear input"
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
      <span class="text-3xl">No users found</span>
    </div>

    <UsersTable
      v-else
      :users="usersStore.users"
      class="mt-4"
      @remove="triggerUserRemove"
    />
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
//todo: implement search and page state in to page route
import { useUsers } from "~/composables/pages/useUsers";
import { useUsersStore } from "~/stores/users";
import { USERS_PAGINATION } from "~/constants/api";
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
