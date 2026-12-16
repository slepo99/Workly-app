<template>
  <UPage>
    <UBreadcrumb :items="getBreadcrumbs" />
    <div v-if="taskStore.task" class="flex flex-col mt-4">
      <div
        class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
      >
        <h1 class="min-w-0 break-words text-2xl font-semibold sm:text-3xl">
          {{ taskStore.task.title }}
        </h1>

        <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
          <USelect
            class="w-full sm:w-auto"
            :ui="{
              base: `rounded-full ${getTaskStatusColors(taskStore.task.status) ?? ''} outline-none ring-0`,
            }"
            :items="getTaskStatuses"
            :model-value="taskStore.task.status"
            @update:model-value="updateStatus"
          />

          <div v-if="isManagement" class="flex items-center gap-2 sm:gap-4">
            <TaskEditModal
              :project-members="taskStore.projectMembers"
              :task="taskStore.task"
              @updated="reloadTask"
            >
              <template #trigger>
                <UButton
                  :label="t('tasks.detail.actions.edit')"
                  icon="i-lucide-edit"
                  color="secondary"
                  class="min-w-0 flex-1 cursor-pointer justify-center sm:flex-none"
                />
              </template>
            </TaskEditModal>

            <UButton
              :label="t('tasks.detail.actions.delete')"
              icon="i-lucide-trash-2"
              color="error"
              class="min-w-0 flex-1 cursor-pointer justify-center sm:flex-none"
              @click="taskRomoveModal = true"
            />

            <UModal
              v-model:open="taskRomoveModal"
              :title="t('tasks.detail.delete.title')"
              :description="t('tasks.detail.delete.description')"
              :close="false"
              :dismissible="!taskRomoveModal"
            >
              <template #body="{ close }">
                <div class="flex items-center justify-between gap-2">
                  <UButton
                    :label="t('tasks.detail.delete.cancel')"
                    color="neutral"
                    variant="outline"
                    :disabled="isTaskRemoving"
                    @click="close"
                  />
                  <UButton
                    :loading="isTaskRemoving"
                    :label="t('tasks.detail.delete.confirm')"
                    color="neutral"
                    @click="triggerTaskRemove"
                  />
                </div>
              </template>
            </UModal>
          </div>
        </div>
      </div>
      <TaskDetails
        :task="taskStore.task"
        :project="taskStore.project"
        class="mt-8"
        @navigate-to-project="(id: string) => navigateTo(`/projects/${id}`)"
        @navigate-to-user="(id: string) => navigateTo(`/users/${id}`)"
      />
      <TaskLogs :task-activity="taskStore.getTaskActivity" class="mt-8" />
      <UIChatInput
        class="mt-4"
        :is-loading="isCommentPosting"
        @send="sendComment"
      />
    </div>
  </UPage>
</template>

<script setup lang="ts">
import { useTaskStore } from "~/stores/task";
import { useTask } from "~/composables/pages/useTask";
import { useStatuses } from "~/composables/useStatuses";
import { usePermissions } from "~/composables/usePermissions";
import type { BreadcrumbItem } from "@nuxt/ui";

const { t } = useI18n();

useAppSeo({
  title: () => t("tasks.detail.breadcrumb"),

  description: () => t("tasks.page.subtitle"),
});
const route = useRoute();
const taskStore = useTaskStore();

const taskId = computed(() => route.params.id as string);

const { isManagement } = usePermissions();
const { getTaskStatusColors, getTaskStatuses } = useStatuses();

const {
  onFirstLoadTask,
  updateStatus,
  triggerTaskRemove,
  reloadTask,
  sendComment,
  taskRomoveModal,
  isTaskRemoving,
  isCommentPosting,
} = useTask(taskId);

const getBreadcrumbs = computed((): BreadcrumbItem[] => {
  return [
    {
      label: t("tasks.detail.breadcrumb"),
      icon: "i-lucide-folder",
      to: "/tasks",
    },
    {
      label: taskStore.task?.title,
      icon: "i-lucide-file-text",
      to: `/tasks/${taskId.value}`,
    },
  ];
});

await onFirstLoadTask();
</script>

<style scoped></style>
