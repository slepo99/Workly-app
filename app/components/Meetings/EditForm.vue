<template>
  <UForm
    :state="form"
    :schema="schema"
    class="flex flex-col gap-4"
    @submit="emit('editMeeting')"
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

    <UFormField :label="t('meetings.form.dateRange')" name="dateRange">
      <UIRangeDatePicker v-model="meetingDates" />
    </UFormField>

    <UFormField :label="t('meetings.form.status')" name="status" required>
      <USelect
        v-model="form.status"
        :items="selectStatusItems"
        value-key="value"
        label-key="label"
        class="w-full"
      />
    </UFormField>

    <UFormField :label="t('meetings.form.assignees')" name="assigneeIds">
      <USelectMenu
        v-model="form.assigneeIds"
        :items="selectMembersItems"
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
        {{ t("meetings.form.save") }}
      </UButton>
    </div>
  </UForm>
</template>

<script setup lang="ts">
import type { ZodType } from "zod";
import type { MeetingUpdateModel } from "~/composables/api/useMeetingsApi/types";

withDefaults(
  defineProps<{
    form: MeetingUpdateModel;
    schema: ZodType;
    isSaving?: boolean;
    selectStatusItems: {
      label: string;
      value: MeetingUpdateModel["status"];
    }[];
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

const emit = defineEmits(["closeModal", "editMeeting"]);
</script>

<style scoped></style>
