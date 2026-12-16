<template>
  <UCard
    class="bg-elevated flex h-full flex-col h-auto card-shadow"
    :ui="{
      header: 'flex items-center justify-between lg:p-4 lg:pb-2 gap-2',
      body: 'lg:p-4 lg:pt-2 flex-1',
      footer: 'flex items-center justify-between lg:p-4',
    }"
  >
    <template #header>
      <div class="flex items-start justify-between w-full gap-2">
        <span class="text-sm whitespace-nowrap truncate">
          {{ task.title }}
        </span>
        <UBadge
          :class="getTaskStatusColors(task.status)"
          class="whitespace-nowrap"
          >{{ getTaskStatusLabel(task.status) }}</UBadge
        >
      </div>
    </template>
    <template #default>
      <div class="flex flex-col justify-between h-[stretch]">
        <div class="mt-2 text-sm text-neutral-500 line-clamp-6">
          {{ task.description }}
        </div>
        <div class="flex items-center justify-between mt-4">
          <div class="flex items-center gap-2">
            <UIcon name="i-lucide-calendar-clock" class="mr-1" />
            <span class="text-sm">
              {{
                formatDate(task.endDate) ||
                t("dashboard.taskActivity.noDueDate")
              }}
            </span>
          </div>
          <UBadge
            v-if="task.status !== TASK_STATUSES.COMPLETED"
            :color="getTaskTermination(task.endDate).color"
            >{{
              t(
                `dashboard.taskActivity.priority.${getTaskTermination(task.endDate).label}`,
              )
            }}</UBadge
          >
        </div>
      </div>
    </template>
    <template #footer>
      <UAvatarGroup max="3">
        <UAvatar
          v-for="assignee in task.assignees"
          :key="assignee.id"
          :src="assignee.avatar || undefined"
          :alt="assignee.name"
        />
      </UAvatarGroup>
      <UDropdownMenu :items="dropDownMenuItems">
        <UButton
          icon="i-lucide-more-horizontal"
          :aria-label="t('dashboard.taskActivity.actions.more')"
          class="rounded-full hover:bg-accented"
          color="neutral"
          variant="ghost"
        />
      </UDropdownMenu>
    </template>
  </UCard>
</template>

<script setup lang="ts">
import type { DropdownMenuItem } from "@nuxt/ui";
import { useI18n } from "#imports";
import type { TasksModel } from "~/composables/api/useTasksApi/types";
import { useStatuses } from "~/composables/useStatuses";
import { TASK_STATUSES } from "~/constants/taskStatuses";
import { usePermissions } from "~/composables/usePermissions";

const props = defineProps<{
  task: TasksModel;
}>();

const { t } = useI18n();

const { getTaskStatusLabel, getTaskStatusColors, getTaskTermination } =
  useStatuses();

const { isManagement } = usePermissions();

const emit = defineEmits<{
  deleteTask: [taskId: string];
}>();

const dropDownMenuItems = computed<DropdownMenuItem[][]>(() => [
  [
    {
      label: t("dashboard.taskActivity.actions.viewDetails"),
      icon: "i-lucide-eye",

      onSelect: () => {
        navigateTo(`/tasks/${props.task.id}`);
      },
    },

    ...(isManagement.value
      ? [
          {
            label: t("dashboard.taskActivity.actions.deleteTask"),
            icon: "i-lucide-trash-2",
            color: "error" as const,

            onSelect: () => {
              emit("deleteTask", props.task.id);
            },
          },
        ]
      : []),
  ],
]);
</script>

<style scoped></style>
