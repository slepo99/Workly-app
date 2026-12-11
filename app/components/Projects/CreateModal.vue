<template>
  <UModal
    v-model:open="isOpen"
    :title="t('projects.create.title')"
    @enter="resetForm"
  >
    <slot name="trigger" />

    <template #body>
      <ProjectsCreateForm
        :form="form"
        :schema="schema"
        :project-statuses="getProjectStatuses"
        :is-open="isOpen"
        :is-saving="isSaving"
        @save-project="saveProject"
        @close-modal="isOpen = false"
      />
    </template>
  </UModal>
</template>

<script setup lang="ts">
import { useProjectCreate } from "~/composables/components/projects/useProjectCreate";
import { useStatuses } from "~/composables/useStatuses";
import { useI18n } from "#imports";

const isOpen = defineModel<boolean>("open", { default: false });
const { t } = useI18n();

const { resetForm, saveProject, isSaving, form, schema } =
  useProjectCreate(isOpen);

const { getProjectStatuses } = useStatuses();
</script>

<style scoped></style>
