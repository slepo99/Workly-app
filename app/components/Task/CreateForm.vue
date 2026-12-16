<template>
  <UForm
    :state="form"
    :schema="schema"
    class="flex flex-col gap-4"
    @submit="emit('createTask')"
  >
    <UFormField :label="t('tasks.form.title')" name="title" required>
      <UInput
        v-model="form.title"
        :placeholder="t('tasks.form.titlePlaceholder')"
        class="w-full"
      />
    </UFormField>

    <UFormField :label="t('tasks.form.description')" name="description">
      <UTextarea
        v-model="form.description"
        :placeholder="t('tasks.form.descriptionPlaceholder')"
        autoresize
        class="w-full"
      />
    </UFormField>

    <UFormField :label="t('tasks.form.status')" name="status" required>
      <USelect
        v-model="form.status"
        :items="selectStatusItems"
        value-key="value"
        label-key="label"
        class="w-full"
      />
    </UFormField>

    <UFormField :label="t('tasks.form.assignees')" name="assigneeIds">
      <USelectMenu
        v-model="form.assigneeIds"
        :items="selectMembersItems"
        multiple
        value-key="value"
        label-key="label"
        :placeholder="t('tasks.form.selectAssignees')"
        class="w-full"
      />
    </UFormField>

    <UFormField :label="t('tasks.form.dateRange')" name="dateRange">
      <UIRangeDatePicker v-model="taskDates" />
    </UFormField>

    <div class="flex flex-col gap-2 pt-2 sm:flex-row sm:justify-end">
      <UButton
        type="button"
        color="neutral"
        variant="outline"
        class="w-full justify-center sm:w-auto"
        :disabled="isSaving"
        @click="emit('closeModal')"
      >
        {{ t("tasks.form.cancel") }}
      </UButton>

      <UButton
        type="submit"
        icon="i-lucide-save"
        class="w-full justify-center sm:w-auto"
        :loading="isSaving"
        :disabled="isSaving"
      >
        {{ submitLabel }}
      </UButton>
    </div>
  </UForm>
</template>

<script setup lang="ts">
import type { ZodType } from "zod";
import type { TaskUpdateModel } from "~/composables/api/useTasksApi/types";

const props = withDefaults(
  defineProps<{
    form: TaskUpdateModel;
    schema: ZodType;
    selectStatusItems: {
      label: string;
      value: TaskUpdateModel["status"];
    }[];
    selectMembersItems: {
      label: string;
      value: string;
      avatar?: {
        src: string;
        alt: string;
      };
    }[];
    isSaving: boolean;
    submitLabel?: string;
  }>(),
  {
    submitLabel: "",
  },
);

const taskDates = defineModel<{
  start: string;
  end: string;
}>("taskDates", { required: true });

const { t } = useI18n();
const submitLabel = computed(() => props.submitLabel || t("tasks.form.create"));

const emit = defineEmits<{
  createTask: [];
  closeModal: [];
}>();
</script>
