<template>
  <UModal v-model:open="isOpen" title="Create meeting" @enter="onEnterForm">
    <slot name="trigger" />

    <template #body>
      <MeetingsFormCreate
        v-model:meeting-dates="meetingDates"
        :form="form"
        :schema="meetingFormSchema"
        :select-status-items="getMeetingStatuses"
        :select-members-items="memberItems"
        :select-available-projects="meetingsStore.availableProjects"
        @project-change="loadMeetingMembers"
  
        @create-meeting="createMeeting"
      />
    </template>
  </UModal>
</template>

<script setup lang="ts">
// import type { MeetingModel } from "~/composables/api/useMeetingsApi/types";
import { meetingFormSchema } from "~/shared/schemas/meeting.schema";
import { useMeetingsCreate } from "~/composables/components/meetings/useMeetingsCreate";
import { useStatuses } from "~/composables/useStatuses";
import { useMeetingsStore } from "~/stores/meetings";

const { getMeetingStatuses } = useStatuses();
const meetingsStore = useMeetingsStore()
const props = defineProps<{}>();

const emit = defineEmits<{
  updated: [];
}>();

// const refMeeting = toRef(props, "meeting");

const isOpen = defineModel<boolean>("open", { default: false });
const {
  form,
  meetingDates,
  onEnterForm,
  memberItems,
  loadMeetingMembers,
  onLoadAvailableProjects,
  createMeeting
} = useMeetingsCreate(isOpen, {
  onUpdated: () => emit("updated"),
});

await onLoadAvailableProjects()
</script>

<style scoped></style>
