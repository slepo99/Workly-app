<template>
  <UForm
    :state="form"
    :schema="schema"
    class="flex flex-col gap-4"
    @submit="emit('createMeeting')"
  >
    <UFormField :label="t('meetings.form.title')" name="title" required>
      <UInput
        v-model="form.title"
        :placeholder="t('meetings.form.titlePlaceholder')"
        class="w-full"
      />
    </UFormField>

    <UFormField :label="t('meetings.form.description')" name="description">
      <UTextarea
        v-model="form.description"
        :placeholder="t('meetings.form.descriptionPlaceholder')"
        autoresize
        class="w-full"
      />
    </UFormField>
    <UFormField :label="t('meetings.form.url')" name="meetingUrl" required>
      <UInput
        v-model="form.meetingUrl"
        :placeholder="t('meetings.form.url')"
        class="w-full"
      />
    </UFormField>

    <UFormField :label="t('meetings.form.dateRange')" required>
      <UIRangeDatePicker v-model="meetingDates" />
    </UFormField>

    <UFormField :label="t('meetings.form.status')" name="status">
      <USelect
        v-model="form.status"
        :items="selectStatusItems"
        value-key="value"
        label-key="label"
        class="w-full"
      />
    </UFormField>

    <UFormField :label="t('meetings.form.project')" name="projectId" required>
      <USelectMenu
        v-model="form.projectId"
        :items="selectAvailableProjects"
        value-key="id"
        label-key="name"
        :placeholder="t('meetings.form.selectProject')"
        class="w-full"
        @update:model-value="(value: string) => emit('projectChange', value)"
      />
    </UFormField>
    <UFormField :label="t('meetings.form.assignees')" name="assigneeIds">
      <USelectMenu
        v-model="form.assigneeIds"
        :items="selectMembersItems"
        :disabled="!form.projectId?.length"
        multiple
        value-key="value"
        label-key="label"
        :placeholder="t('meetings.form.selectAssignees')"
        class="w-full"
      />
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
        {{ t("meetings.form.cancel") }}
      </UButton>

      <UButton
        type="submit"
        icon="i-lucide-save"
        class="w-full justify-center sm:w-auto"
        :loading="isSaving"
        :disabled="isSaving"
      >
        {{ t("meetings.form.create") }}
      </UButton>
    </div>
  </UForm>
</template>

<script setup lang="ts">
import type { ZodType } from "zod";
import type { MeetingCreateeModel } from "~/composables/api/useMeetingsApi/types";
import type { AvailableProjectsModel } from "~/composables/api/useProjectsApi/types";

withDefaults(
  defineProps<{
    form: MeetingCreateeModel;
    schema: ZodType;
    isSaving?: boolean;
    selectStatusItems: {
      label: string;
      value: MeetingCreateeModel["status"];
    }[];
    selectAvailableProjects: AvailableProjectsModel[];
    selectMembersItems: {
      label: string;
      value: string;
      avatar?: {
        src: string;
        alt: string;
      };
    }[];
  }>(),
  {
    isSaving: false,
  },
);

const meetingDates = defineModel<{
  start: string;
  end: string;
}>("meetingDates", { required: true });

const { t } = useI18n();

const emit = defineEmits<{
  closeModal: [];
  createMeeting: [];
  projectChange: [projectId: string];
}>();
</script>

<style scoped></style>
