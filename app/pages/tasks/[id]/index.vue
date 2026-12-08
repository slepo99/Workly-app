<template>
  <UPage>
    <UBreadcrumb :items="getBreadcumbs" />
    <div v-if="taskStore.task" class="flex flex-col mt-4">
      <div class="flex items-center justify-between gap-2">
        <h1 class="text-3xl font-semibold">{{ taskStore.task.title }}</h1>

        <div class="flex items-center gap-4">
          <USelect
            :ui="{
              base: `rounded-full ${getTaskStatusColors(taskStore.task.status) ?? ''} outline-none ring-0`,
            }"
            :items="getTaskStatuses"
            :modelValue="taskStore.task.status"
            :onUpdate:modelValue="updateStatus"
          />

          <div v-if="isManagement" class="flex items-center gap-4">
            <TaskEditModal
              :project-members="projectStore.projectMembers"
              :task="taskStore.task"
              @updated="reloadTask"
            >
              <template #trigger>
                <UButton
                  label="Edit task"
                  icon="i-lucide-edit"
                  color="secondary"
                  class="min-w-0 cursor-pointer justify-center"
                />
              </template>
            </TaskEditModal>

            <UButton
              label="Delete task"
              icon="i-lucide-trash-2"
              color="error"
              class="min-w-0 cursor-pointer justify-center"
              @click="taskRomoveModal = true"
            />

            <UModal
              v-model:open="taskRomoveModal"
              title="Remove task"
              description="Are you sure you want to remove project task ?"
              :close="false"
              :dismissible="!taskRomoveModal"
            >
              <template #body="{ close }">
                <div class="flex items-center justify-between">
                  <UButton
                    label="Cancel"
                    color="neutral"
                    variant="outline"
                    :disabled="isTaskRemoving"
                    @click="close"
                  />
                  <UButton
                    :loading="isTaskRemoving"
                    label="Remove"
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
        :project="projectStore.project"
        @navigate-to-project="(id: string) => navigateTo(`/projects/${id}`)"
        @navigate-to-user="(id: string) => navigateTo(`/users/${id}`)"
        class="mt-8"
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
import { useProjectStore } from "~/stores/project";
import { useTask } from "~/composables/pages/useTask";
import { useStatuses } from "~/composables/useStatuses";
import { usePermissions } from "~/composables/usePermissions";
import type { BreadcrumbItem } from "@nuxt/ui";

const route = useRoute();
const taskStore = useTaskStore();
const projectStore = useProjectStore();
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

const getBreadcumbs = computed((): BreadcrumbItem[] => {
  return [
    {
      label: "Tasks",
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
