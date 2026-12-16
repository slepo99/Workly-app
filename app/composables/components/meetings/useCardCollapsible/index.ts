import type { MeetingModel } from "~/composables/api/useMeetingsApi/types";
import { useMeetingsStore } from "~/stores/meetings";

export function useCardCollapsible(
  meeting: Ref<MeetingModel>,
  onDeleted?: () => void,
) {
  const toast = useToast();
  const { t } = useI18n();
  const meetingsStore = useMeetingsStore();
  const isDeleting = ref(false);
  const isDeleteModalOpen = ref(false);

  const getMeetingCreator = computed(() => {
    return meeting.value.assignees.find(
      (user) => user.id === meeting.value.createdBy,
    );
  });

  async function onRemoveMeeting() {
    const { deleteMeeting } = useMeetingsApi();

    isDeleting.value = true;

    try {
      await deleteMeeting(meeting.value.id);
      meetingsStore.removeMeetingFromStore(meeting.value.id);
      isDeleteModalOpen.value = false;
      onDeleted?.();
    } catch (error: unknown) {
      console.error("Error removing meeting:", error);
      toast.add({
        title: t("meetings.toast.deleteFailed"),
        description: error instanceof Error ? error.message : undefined,
        color: "error",
      });
    } finally {
      isDeleting.value = false;
    }
  }

  return {
    getMeetingCreator,
    isDeleting,
    isDeleteModalOpen,
    onRemoveMeeting,
  };
}
