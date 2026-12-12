<template>
  <div>
    <UPage>
      <div>
        <h1 class="text-2xl font-semibold">{{ t("tasks.page.title") }}</h1>

        <p class="mt-1 text-sm text-muted">{{ t("tasks.page.subtitle") }}</p>
      </div>
      <div
        class="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"
      >
        <UInput
          v-model="tasksStore.search"
          icon="i-lucide-search"
          size="lg"
          variant="soft"
          :placeholder="t('tasks.page.search')"
          class="w-full lg:w-72 lg:shrink-0"
          :ui="{
            base: 'rounded-full',
          }"
          @update:model-value="searchTasks"
        >
          <template v-if="tasksStore.search" #trailing>
            <UButton
              color="neutral"
              variant="link"
              size="sm"
              icon="i-lucide-circle-x"
              :aria-label="t('tasks.page.clearSearch')"
              @click="clearSearchInput"
            />
          </template>
        </UInput>

        <div
          class="grid w-full grid-cols-2 gap-2 lg:flex lg:w-auto lg:items-center lg:gap-4"
        >
          <USelect
            v-model="tasksStore.statuses"
            v-model:open="isStatusSelectOpen"
            size="lg"
            :items="getTaskStatuses"
            multiple
            :placeholder="t('tasks.page.allStatuses')"
            value-key="value"
            label-key="label"
            color="neutral"
            class="min-w-0 lg:w-52"
            :ui="{
              base: 'focus-visible:outline-none focus-visible:ring-accented',
            }"
            @update:open="onStatusSelectOpenChange"
          />

          <USelect
            v-model="tasksStore.sortBy"
            size="lg"
            :items="tasksSortOptions"
            value-key="value"
            label-key="label"
            color="neutral"
            class="min-w-0 lg:w-56"
            :ui="{
              base: 'ps-18! overflow-hidden focus-visible:outline-none focus-visible:ring-accented',
              value: 'min-w-0 flex-1 truncate',
            }"
            @update:model-value="onSortSelectChange"
          >
            <template #leading>
              <div class="flex items-center gap-1">
                <UIcon name="i-lucide-arrow-down-up" />

                <span class="whitespace-nowrap text-muted">{{
                  t("tasks.page.sortBy")
                }}</span>
              </div>
            </template>
          </USelect>
        </div>
      </div>
      <div v-if="isTasksLoading" class="mt-6 flex flex-col gap-4">
        <TasksSkeletonsProjectGroup
          v-for="value in GROUPED_TASKS_PAGINATION.LIMIT"
          :key="value"
        />
      </div>
      <div v-else class="mt-6 flex flex-col gap-4">
        <TasksProjectGroup
          v-for="tasks in tasksStore.groupedTasks"
          :key="tasks.id"
          :grouped-tasks="tasks"
        />
      </div>
      <div
        v-if="!isTasksLoading && !tasksStore.groupedTasks.length"
        class="mt-8 flex items-center justify-center"
      >
        <span class="text-3xl">{{ t("tasks.page.empty") }}</span>
      </div>
      <div
        v-if="
          tasksStore.groupedTasks.length &&
          tasksStore.total > GROUPED_TASKS_PAGINATION.LIMIT
        "
        class="flex items-center justify-center mt-4"
      >
        <UPagination
          v-model:page="tasksStore.page"
          :items-per-page="GROUPED_TASKS_PAGINATION.LIMIT"
          :total="tasksStore.total"
          @update:page="updateTasksPage"
        />
      </div>
    </UPage>
  </div>
</template>

<script setup lang="ts">
import { useTasks } from "~/composables/pages/useTasks";
import { useTasksStore } from "~/stores/tasks";
import { useStatuses } from "~/composables/useStatuses";
import { GROUPED_TASKS_PAGINATION } from "~/constants/api";

const { t } = useI18n();

useAppSeo({
  title: () => t("tasks.page.title"),

  description: () => t("tasks.page.subtitle"),
});
const tasksStore = useTasksStore();

const {
  firstLoadGroupedTasks,
  searchTasks,
  clearSearchInput,
  isStatusSelectOpen,
  onStatusSelectOpenChange,
  tasksSortOptions,
  onSortSelectChange,
  updateTasksPage,
  isTasksLoading,
} = useTasks();

const { getTaskStatuses } = useStatuses();

await firstLoadGroupedTasks();
</script>

<style scoped></style>
