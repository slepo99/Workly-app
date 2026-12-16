<template>
  <UCard
    class="card-shadow"
    :ui="{
      header: 'lg:p-4 flex items-center justify-between',
      body: 'lg:p-4',
    }"
  >
    <template #default>
      <div class="flex flex-col gap-2">
        <span class="text-xl font-semibold">{{
          t("tasks.detail.description")
        }}</span>
        <span v-if="task.description.length" class="text-md block">{{
          task.description
        }}</span>
      </div>

      <USeparator class="mt-4 dark:opacity-50" />

      <div class="flex flex-col gap-2 mt-4">
        <span class="text-xl font-semibold">{{
          t("tasks.detail.assignees")
        }}</span>
        <div class="flex flex-wrap gap-4 mt-2">
          <div
            v-for="assignee in task.assignees"
            :key="assignee.id"
            class="group flex w-fit cursor-pointer items-center gap-2 rounded-lg p-1.5 transition-colors duration-200 hover:bg-elevated"
            @click="emit('navigateToUser', assignee.id)"
          >
            <UAvatar
              :src="assignee.avatar || undefined"
              :alt="assignee.name"
              size="lg"
              class="transition-transform duration-200 group-hover:scale-105"
            />
            <span
              class="transition-colors duration-200 group-hover:text-primary"
            >
              {{ firstLetterToUpperCase(assignee.name) }}
            </span>
          </div>
        </div>
      </div>

      <USeparator class="mt-4 dark:opacity-50" />

      <div class="flex flex-col gap-2 mt-4">
        <span class="text-xl font-semibold">{{
          t("tasks.detail.project")
        }}</span>
        <div
          v-if="project"
          class="group flex w-fit cursor-pointer items-center gap-2 rounded-lg p-1.5 -ml-1.5 transition-colors duration-300 hover:bg-elevated"
          @click="emit('navigateToProject', project.id)"
        >
          <div class="overflow-hidden rounded-xl">
            <img
              v-if="project.image"
              :src="project.image"
              :alt="t('tasks.detail.projectImageAlt')"
              class="h-12 w-16 shrink-0 rounded-xl object-cover transition-transform duration-200 group-hover:scale-105 sm:h-14 sm:w-20"
            />
            <div
              v-else
              class="flex h-12 w-16 shrink-0 items-center justify-center rounded-xl border border-dashed border-neutral-300 text-muted transition-colors duration-200 group-hover:border-primary dark:border-neutral-600 sm:h-14 sm:w-20"
            >
              <UIcon name="i-lucide-image" />
            </div>
          </div>

          <span
            class="text-md font-semibold transition-colors duration-200 group-hover:text-primary"
          >
            {{ project.name }}
          </span>
        </div>
      </div>

      <USeparator class="mt-4 dark:opacity-50" />

      <div class="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <UISmallStat class="min-w-0">
          <template #icon>
            <UIcon name="i-lucide-calendar-clock" class="text-2xl" />
          </template>
          <template #title>{{ t("tasks.detail.createdAt") }}</template>
          <template #value>{{ formatDateShort(task.createdAt) }}</template>
        </UISmallStat>

        <UISmallStat class="min-w-0">
          <template #icon>
            <UIcon name="i-lucide-calendar-days" class="text-2xl" />
          </template>
          <template #title>{{ t("tasks.detail.startDate") }}</template>
          <template #value>{{ formatDateShort(task.startDate) }}</template>
        </UISmallStat>

        <UISmallStat class="min-w-0">
          <template #icon>
            <UIcon name="i-lucide-calendar-check" class="text-2xl" />
          </template>
          <template #title>{{ t("tasks.detail.endDate") }}</template>
          <template #value>{{ formatDateShort(task.endDate) }}</template>
        </UISmallStat>

        <UISmallStat class="min-w-0">
          <template #icon>
            <UIcon name="i-lucide-flag" class="text-2xl" />
          </template>
          <template #title>{{ t("tasks.detail.priority.title") }}</template>
          <template #value>
            <UBadge :color="getTaskTermination(task.endDate).color">
              {{
                t(
                  `tasks.detail.priority.${getTaskTermination(task.endDate).label}`,
                )
              }}
            </UBadge>
          </template>
        </UISmallStat>
      </div>
    </template>
  </UCard>
</template>

<script setup lang="ts">
import type { ProjectModel } from "~/composables/api/useProjectsApi/types";
import type { TasksModel } from "~/composables/api/useTasksApi/types";
import { useStatuses } from "~/composables/useStatuses";

const { getTaskTermination } = useStatuses();
const { t } = useI18n();

defineProps<{
  task: TasksModel;
  project: ProjectModel | null;
}>();

const emit = defineEmits<{
  navigateToProject: [id: string];
  navigateToUser: [id: string];
}>();
</script>

<style scoped></style>
