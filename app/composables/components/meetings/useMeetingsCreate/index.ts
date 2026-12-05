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
  //   meeting: Ref<MeetingModel>,
  isOpen: Ref<boolean>,
  callbacks?: MeetingCreateCallbacks,
) {
  const meetingsStore = useMeetingsStore();
  const projectStore = useProjectStore();
  const toast = useToast();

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

  //   async function loadMeetingMembers() {
  //     try {
  //       await projectStore.loadProjectMembers(meeting.value.projectId);
  //     } catch {
  //       toast.add({
  //         title: "Error",
  //         description: "Error loading meeting members",
  //         color: "error",
  //       });
  //     }
  //   }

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

    try {
      await postMeeting(form);
    } catch {
      toast.add({
        title: "Error",
        description: "Error posting meeting",
        color: "error",
      });
    }
  }
  return {
    form,
    meetingDates,
    onEnterForm,
    memberItems,
    loadMeetingMembers,
    onLoadAvailableProjects,
    createMeeting,
  };
}
