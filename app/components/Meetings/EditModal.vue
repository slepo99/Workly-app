<template>
  <UModal
    v-model:open="isOpen"
    :dismissible="!isSaving"
    :title="t('meetings.form.editTitle')"
    @enter="onEnterForm"
  >
    <slot name="trigger" />

    <template #body>
      <MeetingsEditForm
        v-model:meeting-dates="meetingDates"
        :form="form"
        :schema="meetingFormSchema"
        :select-status-items="getMeetingStatuses"
        :select-members-items="meetingsStore.getMembersForSelect"
        :is-saving="isSaving"
        @edit-meeting="editMeeting"
        @close-modal="isOpen = false"
      />
    </template>
  </UModal>
</template>

<script setup lang="ts">
import type { MeetingModel } from "~/composables/api/useMeetingsApi/types";
import { createMeetingFormSchema } from "~/shared/schemas/meeting.schema";
import { useMeetingsEdit } from "~/composables/components/meetings/useMeetingsEdit";
import { useStatuses } from "~/composables/useStatuses";
import { useMeetingsStore } from "~/stores/meetings";

const meetingsStore = useMeetingsStore();
const { getMeetingStatuses } = useStatuses();
const { t } = useI18n();
const meetingFormSchema = computed(() => createMeetingFormSchema(t));

const props = defineProps<{
  meeting: MeetingModel;
}>();

const emit = defineEmits(["updated"]);

const refMeeting = toRef(props, "meeting");

const isOpen = defineModel<boolean>("open", { default: false });

const { form, meetingDates, isSaving, onEnterForm, editMeeting } =
  useMeetingsEdit(refMeeting, isOpen, {
    onUpdated: () => emit("updated"),
  });
</script>

<style scoped></style>
