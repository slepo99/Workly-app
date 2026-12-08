<template>
  <UModal v-model:open="isOpen" title="Create task" @after:leave="resetForm">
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
//todo: move this component to /Tasks folder
import { useStatuses } from "~/composables/useStatuses";
import { useProjectCreateTask } from "~/composables/components/project/useProjectCreateTask";
import type { ProjectMemberModel } from "~/composables/api/useProjectMembersApi/types";
import type { ProjectModel } from "~/composables/api/useProjectsApi/types";

const props = defineProps<{
  projectMembers: ProjectMemberModel[];
  project: ProjectModel;
}>();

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
} = useProjectCreateTask(refProjectMembers, refProject, isOpen, {
  onUpdated: () => emits("updated"),
});
</script>
