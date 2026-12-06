import type {
  MeetingCreateeModel,
  MeetingModel,
  MeetingUpdateModel,
} from "~/composables/api/useMeetingsApi/types";
import { MEETING_STATUSES } from "~/constants/meetingStatuses";
import { useProjectStore } from "~/stores/project";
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
  const projectStore = useProjectStore();
  const toast = useToast();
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
    // await loadMeetingMembers();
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

  const memberItems = computed(() =>
    projectStore.projectMembers.map((member) => ({
      label: member.user.name,
      value: member.user.id,
      avatar: member.user.avatar
        ? {
            src: member.user.avatar,
            alt: member.user.name, //todo: move to meetings store
          }
        : undefined,
    })),
  );

  async function loadMeetingMembers(projectId: string) {
    form.assigneeIds = [];
    try {
      await projectStore.loadProjectMembers(projectId); //todo: move to meetings store
    } catch {
      toast.add({
        title: "Error",
        description: "Error loading project members",
        color: "error",
      });
    }
  }

  async function onLoadAvailableProjects() {
    try {
      await meetingsStore.loadAvailableProjects();
    } catch {
      toast.add({
        title: "Error",
        description: "Error loading available projects",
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
        title: "Success",
        description: "Meeting crated succesfuly",
        color: "success",
      });
      callbacks?.onUpdated?.();
    } catch {
      toast.add({
        title: "Error",
        description: "Error posting meeting",
        color: "error",
      });
    } finally {
      isSaving.value = false;
    }
  }
  return {
    form,
    meetingDates,
    memberItems,
    isSaving,
    onEnterForm,
    loadMeetingMembers,
    onLoadAvailableProjects,
    createMeeting,
  };
}
