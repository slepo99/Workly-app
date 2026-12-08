<template>
  <UModal
    v-model:open="isOpen"
    title="Edit project"
    description="Update project information"
    @after:leave="resetForm"
  >
    <slot name="trigger" />
    <template #body>
      <ProjectEditForm
        :form="form"
        :schema="schema"
        :projectStatuses="getProjectStatuses"
        :projectImage="project.image"
        :isImageRemoved="isImageRemoved"
        :isOpen="isOpen"
        :isSaving="isSaving"
        @saveProject="saveProject"
        @closeModal="isOpen = false"
        @removeImage="isImageRemoved = true"
      />
    </template>
  </UModal>
</template>

<script setup lang="ts">
import type { ProjectModel } from "~/composables/api/useProjectsApi/types";
import { useStatuses } from "~/composables/useStatuses";
import { useProjectEdit } from "~/composables/components/project/useProjectEdit";

const props = defineProps<{
  project: ProjectModel;
}>();
const emits = defineEmits<{
  (e: "updated"): void;
}>();
const project = toRef(props, "project");

const { getProjectStatuses } = useStatuses();

const {
  isOpen,
  isSaving,
  isImageRemoved,
  form,
  resetForm,
  saveProject,
  schema,
} = useProjectEdit(project, {
  onUpdated: () => emits("updated"),
});
</script>
