<template>
  <UPage>
    <UBreadcrumb :items="getBreadcrumbs" />
    <div class="flex flex-col gap-4 mt-4">
      <h1 class="text-2xl font-semibold">{{ t("users.detail.title") }}</h1>
      <div v-if="userStore.user" class="flex flex-col gap-6">
        <UserInfo
          :user="userStore.user"
          @updated="updateUser"
          @deleted="navigateToUsers"
        />
        <UserDetails :user="userStore.user" />
        <UserStats v-if="userStore.userStats" :stats="userStore.userStats" />
        <div>
          <span
            v-if="userStore.groupedTasks.length"
            class="text-xl font-semibold"
            >{{ t("users.detail.tasks") }}</span
          >
          <div v-if="isTasksLoading" class="flex flex-col gap-4 mt-4">
            <TasksSkeletonsProjectGroup
              v-for="value in USER_GROUPED_TASKS_PAGINATION.LIMIT"
              :key="value"
            />
          </div>
          <div
            v-else-if="userStore.groupedTasks.length"
            class="flex flex-col gap-4 mt-4"
          >
            <TasksProjectGroup
              v-for="tasks in userStore.groupedTasks"
              :key="tasks.id"
              :grouped-tasks="tasks"
            />
          </div>
          <div v-else class="w-full flex justify-center">
            <span class="text-xl font-semibold">{{
              t("users.detail.noTasks")
            }}</span>
          </div>
        </div>
        <div class="flex items-center justify-center mt-4">
          <UPagination
            :page="userStore.page"
            :items-per-page="USER_GROUPED_TASKS_PAGINATION.LIMIT"
            :total="userStore.total"
            @update:page="(page) => updateUserTasks(page, userId)"
          />
        </div>
      </div>
    </div>
  </UPage>
</template>

<script setup lang="ts">
import { useUser } from "~/composables/pages/useUser";
import { useUserStore } from "~/stores/user";
import { USER_GROUPED_TASKS_PAGINATION } from "~/constants/api";
import type { BreadcrumbItem } from "@nuxt/ui";

const { t } = useI18n();

useAppSeo({
  title: () => t("users.detail.title"),

  description: () => t("users.page.subtitle"),
});
const route = useRoute();
const userStore = useUserStore();
const userId = computed(() => route.params.id as string);

const {
  onFirstLoadUser,
  updateUserTasks,
  updateUser,
  navigateToUsers,
  isTasksLoading,
} = useUser(userId);

const getBreadcrumbs = computed((): BreadcrumbItem[] => {
  return [
    {
      label: t("users.page.title"),
      icon: "i-lucide-folder",
      to: "/users",
    },
    {
      label: userStore.user?.name,
      icon: "i-lucide-file-text",
      to: `/users/${userId.value}`,
    },
  ];
});

await onFirstLoadUser();
</script>

<style scoped></style>
