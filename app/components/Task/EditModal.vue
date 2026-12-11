<template>
  <UModal v-model:open="isOpen" title="Edit task" @enter="resetForm">
    <slot name="trigger" />

    <template #body>
      <TaskCreateForm
        v-model:task-dates="taskDates"
        :form="form"
        :schema="schema"
        :select-status-items="getTaskStatuses"
        :select-members-items="taskStore.getMembersForSelect"
        :is-saving="isSaving"
        submit-label="Edit task"
        @create-task="editTask"
        @close-modal="isOpen = false"
      />
    </template>
  </UModal>
</template>

<script setup lang="ts">
import { useStatuses } from "~/composables/useStatuses";
import { useTaskEdit } from "~/composables/components/task/useTaskEdit";
import type { ProjectMemberModel } from "~/composables/api/useProjectMembersApi/types";
import type { TasksModel } from "~/composables/api/useTasksApi/types";
import { useTaskStore } from "~/stores/task";

const taskStore = useTaskStore();
const props = defineProps<{
  task: TasksModel | null;
}>();
const emits = defineEmits<{
  (e: "updated"): void;
}>();
const isOpen = defineModel<boolean>("open", { default: false });
const { getTaskStatuses } = useStatuses();
const refTask = toRef(props, "task");

const { form, isSaving, resetForm, editTask, taskDates, schema } = useTaskEdit(
  refTask,
  isOpen,
  {
    onUpdated: () => emits("updated"),
  },
);
</script>
