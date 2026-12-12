import type {
  MeetingCreateeModel,
} from "~/composables/api/useMeetingsApi/types";
import { MEETING_STATUSES } from "~/constants/meetingStatuses";
import { useMeetingsStore } from "~/stores/meetings";

interface MeetingCreateCallbacks {
  onUpdated?: () => void;
  onError?: (error: unknown) => void;
  onClose?: () => void;
}

export function useMeetingsCreate(
  isOpen: Ref<boolean>,
  callbacks?: MeetingCreateCallbacks,
) {
  const meetingsStore = useMeetingsStore();
  const toast = useToast();
  const { t } = useI18n();
  const isSaving = ref(false);

  const form = reactive<MeetingCreateeModel>({
    title: "",
    description: "",
    meetingUrl: "",
    startAt: "",
    endAt: "",
    status: MEETING_STATUSES.SCHEDULED,
    assigneeIds: [],
    projectId: "",
  });

  const meetingDates = computed({
    get() {
      return {
        start: form.startAt ?? "",
        end: form.endAt ?? "",
      };
    },

    set(value) {
      form.startAt = value.start;
      form.endAt = value.end;
    },
  });

  async function onEnterForm() {
    resetForm();
  }

  function resetForm() {
    form.title = "";
    form.description = "";
    form.meetingUrl = "";
    form.startAt = "";
    form.endAt = "";
    form.status = MEETING_STATUSES.SCHEDULED;
    form.assigneeIds = [];
    form.projectId = "";
  }

  async function loadMeetingMembers(projectId: string) {
    form.assigneeIds = [];

    try {
      await meetingsStore.loadProjectMembers(projectId);
    } catch {
      toast.add({
        title: t("meetings.toast.error"),
        description: t("meetings.toast.loadMembersFailed"),
        color: "error",
      });
    }
  }

  async function onLoadAvailableProjects() {
    try {
      await meetingsStore.loadAvailableProjects();
    } catch {
      toast.add({
        title: t("meetings.toast.error"),
        description: t("meetings.toast.loadProjectsFailed"),
        color: "error",
      });
    }
  }

  async function createMeeting() {
    const { postMeeting } = useMeetingsApi();

    isSaving.value = true;

    try {
      await postMeeting(form);
      isOpen.value = false;
      toast.add({
        title: t("meetings.toast.created"),
        description: t("meetings.toast.createSuccess"),
        color: "success",
      });
      callbacks?.onUpdated?.();
    } catch {
      toast.add({
        title: t("meetings.toast.error"),
        description: t("meetings.toast.createFailed"),
        color: "error",
      });
    } finally {
      isSaving.value = false;
    }
  }

  return {
    form,
    meetingDates,
    // memberItems,
    isSaving,
    onEnterForm,
    loadMeetingMembers,
    onLoadAvailableProjects,
    createMeeting,
  };
}
