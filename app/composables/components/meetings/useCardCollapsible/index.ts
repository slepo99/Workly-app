import type { MeetingModel } from "~/composables/api/useMeetingsApi/types";
export function useCardCollapsible(meeting: Ref<MeetingModel>) {
  const getMeetingCreator = computed(() => {
    return meeting.value.assignees.find(
      (user) => user.id === meeting.value.createdBy,
    );
  });

  return {
    getMeetingCreator,
  };
}
