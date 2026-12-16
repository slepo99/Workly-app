<template>
  <UForm
    :state="form"
    :schema="schema"
    class="flex flex-col gap-4"
    @submit="emit('saveProject')"
  >
    <UFormField :label="t('project.edit.name')" name="name" required>
      <UInput
        v-model="form.name"
        :placeholder="t('project.edit.name')"
        class="w-full"
      />
    </UFormField>

    <UFormField :label="t('project.edit.descriptionField')" name="description">
      <UTextarea
        v-model="form.description"
        :placeholder="t('project.edit.descriptionField')"
        autoresize
        class="w-full"
      />
    </UFormField>

    <UFormField :label="t('project.edit.status')" name="status" required>
      <USelect
        v-model="form.status"
        :items="projectStatuses"
        value-key="value"
        label-key="label"
        class="w-full"
      />
    </UFormField>

    <UFormField :label="t('project.edit.image')" name="image">
      <div
        v-if="projectImage && !isImageRemoved"
        class="relative overflow-hidden rounded-xl"
      >
        <img
          :src="projectImage"
          :alt="projectImage"
          class="h-40 w-full object-cover"
        />

        <UButton
          type="button"
          icon="i-lucide-trash-2"
          color="error"
          size="sm"
          class="absolute right-2 top-2"
          @click="emit('removeImage')"
        >
          {{ t("project.edit.removeImage") }}
        </UButton>
      </div>
      <UFileUpload
        v-else
        v-model="form.image"
        accept="image/png,image/jpeg,image/webp"
        icon="i-lucide-image"
        :label="t('project.edit.uploadImage')"
        :description="t('project.edit.selectImage')"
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
        {{ t("project.edit.cancel") }}
      </UButton>

      <UButton
        type="submit"
        icon="i-lucide-save"
        class="w-full justify-center sm:w-auto"
        :loading="isSaving"
      >
        {{ t("project.edit.save") }}
      </UButton>
    </div>
  </UForm>
</template>

<script setup lang="ts">
import type { ZodType } from "zod";
import type { EditProjectFormModel } from "~/composables/components/project/useProjectEdit";

defineProps<{
  form: EditProjectFormModel;
  schema: ZodType;
  projectStatuses: {
    label: string;
    value: string;
  }[];
  projectImage: string | null;
  isImageRemoved: boolean;
  isOpen: boolean;
  isSaving: boolean;
}>();

const { t } = useI18n();

const emit = defineEmits<{
  saveProject: [];
  closeModal: [];
  removeImage: [];
}>();
</script>

<style scoped></style>
