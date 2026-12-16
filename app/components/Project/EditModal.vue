<template>
  <UModal
    v-model:open="isOpen"
    :title="t('project.edit.title')"
    :description="t('project.edit.description')"
    @after:leave="resetForm"
  >
    <slot name="trigger" />
    <template #body>
      <ProjectEditForm
        :form="form"
        :schema="schema"
        :project-statuses="getProjectStatuses"
        :project-image="project.image"
        :is-image-removed="isImageRemoved"
        :is-open="isOpen"
        :is-saving="isSaving"
        @save-project="saveProject"
        @close-modal="isOpen = false"
        @remove-image="isImageRemoved = true"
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

const { t } = useI18n();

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
