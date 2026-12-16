<template>
  <UModal
    v-model:open="isOpen"
    :title="t('tasks.form.create')"
    @after:leave="resetForm"
  >
    <slot name="trigger" />

    <template #body>
      <TaskCreateForm
        v-model:task-dates="taskDates"
        :form="form"
        :schema="schema"
        :select-status-items="getTaskStatuses"
        :select-members-items="memberItems"
        :is-saving="isSaving"
        @create-task="createTask"
        @close-modal="isOpen = false"
      />
    </template>
  </UModal>
</template>

<script setup lang="ts">
import { useStatuses } from "~/composables/useStatuses";
import { useTaskCreate } from "~/composables/components/task/useTaskCreate";
import type { ProjectMemberModel } from "~/composables/api/useProjectMembersApi/types";
import type { ProjectModel } from "~/composables/api/useProjectsApi/types";

const props = defineProps<{
  projectMembers: ProjectMemberModel[];
  project: ProjectModel;
}>();

const { t } = useI18n();

const emits = defineEmits<{
  (e: "updated"): void;
}>();

const isOpen = defineModel<boolean>("open", { default: false });
const { getTaskStatuses } = useStatuses();
const refProjectMembers = toRef(props, "projectMembers");
const refProject = toRef(props, "project");

const {
  memberItems,
  form,
  isSaving,
  resetForm,
  createTask,
  taskDates,
  schema,
} = useTaskCreate(refProjectMembers, refProject, isOpen, {
  onUpdated: () => emits("updated"),
});
</script>
