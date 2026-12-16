<template>
  <UForm
    :state="form"
    :schema="schema"
    class="flex flex-col gap-4"
    @submit="emit('saveProject')"
  >
    <UFormField :label="t('projects.create.projectName')" name="name" required>
      <UInput
        v-model="form.name"
        :placeholder="t('projects.create.projectName')"
        class="w-full"
      />
    </UFormField>

    <UFormField :label="t('projects.create.description')" name="description">
      <UTextarea
        v-model="form.description"
        :placeholder="t('projects.create.description')"
        autoresize
        class="w-full"
      />
    </UFormField>

    <UFormField :label="t('projects.create.status')" name="status" required>
      <USelect
        v-model="form.status"
        :items="projectStatuses"
        value-key="value"
        label-key="label"
        class="w-full"
      />
    </UFormField>

    <UFormField :label="t('projects.create.image')" name="image">
      <UFileUpload
        v-model="form.image"
        accept="image/png,image/jpeg,image/webp"
        icon="i-lucide-image"
        :label="t('projects.create.imageUploadLabel')"
        :description="t('projects.create.imageUploadDescription')"
        class="min-h-40 w-full"
      />
    </UFormField>

    <div class="flex flex-col gap-2 pt-2 sm:flex-row sm:justify-end">
      <UButton
        type="button"
        color="neutral"
        variant="outline"
        class="w-full justify-center sm:w-auto"
        @click="emit('closeModal')"
      >
        {{ t("projects.create.cancel") }}
      </UButton>

      <UButton
        type="submit"
        icon="i-lucide-save"
        class="w-full justify-center sm:w-auto"
        :loading="isSaving"
      >
        {{ t("projects.create.submit") }}
      </UButton>
    </div>
  </UForm>
</template>

<script setup lang="ts">
import type { ZodType } from "zod";
import type { EditProjectFormModel } from "~/composables/components/project/useProjectEdit";
import { useI18n } from "#imports";

const { t } = useI18n();

defineProps<{
  schema: ZodType;
  projectStatuses: {
    label: string;
    value: string;
  }[];
  isOpen: boolean;
  isSaving: boolean;
}>();

const form = defineModel<EditProjectFormModel>("form", { required: true });

const emit = defineEmits<{
  saveProject: [];
  closeModal: [];
}>();
</script>

<style scoped></style>
