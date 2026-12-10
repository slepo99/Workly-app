<template>
  <UModal
    v-model:open="isOpen"
    :dismissible="!isSaving"
    title="Create meeting"
    @enter="onEnterForm"
  >
    <slot name="trigger" />

    <template #body>
      <MeetingsCreateForm
        v-model:meeting-dates="meetingDates"
        :form="form"
        :schema="meetingFormSchema"
        :select-status-items="getMeetingStatuses"
        :select-members-items="meetingsStore.getMembersForSelect"
        :select-available-projects="meetingsStore.availableProjects"
        :is-saving="isSaving"
        @project-change="loadMeetingMembers"
        @close-modal="isOpen = false"
        @create-meeting="createMeeting"
      />
    </template>
  </UModal>
</template>

<script setup lang="ts">
import { meetingFormSchema } from "~/shared/schemas/meeting.schema";
import { useMeetingsCreate } from "~/composables/components/meetings/useMeetingsCreate";
import { useStatuses } from "~/composables/useStatuses";
import { useMeetingsStore } from "~/stores/meetings";

const { getMeetingStatuses } = useStatuses();
const meetingsStore = useMeetingsStore();
const props = defineProps<{}>();

const emit = defineEmits<{
  updated: [];
}>();

const isOpen = defineModel<boolean>("open", { default: false });
const {
  form,
  meetingDates,
  // memberItems,
  isSaving,
  onEnterForm,
  loadMeetingMembers,
  onLoadAvailableProjects,
  createMeeting,
} = useMeetingsCreate(isOpen, {
  onUpdated: () => emit("updated"),
});

await onLoadAvailableProjects();
</script>

<style scoped></style>
