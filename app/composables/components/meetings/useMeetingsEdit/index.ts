// import type {
//   MeetingModel,
//   MeetingUpdateModel,
// } from "~/composables/api/useMeetingsApi/types";
// import { MEETING_STATUSES } from "~/constants/meetingStatuses";
// import { useProjectStore } from "~/stores/project";
// export function useMeetingsEdit(meeting: Ref<MeetingModel>, isOpen: Ref<boolean>) {
//   const projectStore = useProjectStore();
//   const toast = useToast();
//   const form = reactive<MeetingUpdateModel>({
//     title: "",
//     description: "",
//     meetingUrl: "",
//     startAt: "",
//     endAt: "",
//     status: MEETING_STATUSES.SCHEDULED,
//     assigneeIds: [],
//     projectId: "",
//   });

//   const meetingDates = computed({
//     get() {
//       return {
//         start: form.startAt ?? "",
//         end: form.endAt ?? "",
//       };
//     },

//     set(value) {
//       form.startAt = value.start;
//       form.endAt = value.end;
//     },
//   });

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

//   async function onEnterForm() {
//     resetForm();
//     await loadMeetingMembers();
//   }

//   function resetForm() {
//     form.title = meeting.value.title;
//     form.description = meeting.value.description;
//     form.meetingUrl = meeting.value.meetingUrl ?? "";
//     form.startAt = meeting.value.startAt ?? "";
//     form.endAt = meeting.value.endAt ?? "";
//     form.status = meeting.value.status ?? MEETING_STATUSES.SCHEDULED;
//     form.assigneeIds =
//       meeting.value.assignees
//         .filter((as) =>
//           projectStore.projectMembers.some(
//             (member) => member.user.id === as.id,
//           ),
//         )
//         .map((as) => as.id) ?? [];
//     form.projectId = meeting.value.projectId ?? "";
//   }

//   const memberItems = computed(() =>
//     projectStore.projectMembers.map((member) => ({
//       label: member.user.name,
//       value: member.user.id,
//       avatar: member.user.avatar
//         ? {
//             src: member.user.avatar,
//             alt: member.user.name,
//           }
//         : undefined,
//     })),
//   );

//   function getChangedFields(): MeetingUpdateModel {
//     const payload: MeetingUpdateModel = {};

//     if (form.title !== meeting.value.title) payload.title = form.title;
//     if (form.description !== meeting.value.description)
//       payload.description = form.description;
//     if (form.meetingUrl !== (meeting.value.meetingUrl ?? ""))
//       payload.meetingUrl = form.meetingUrl;
//     if (form.startAt !== meeting.value.startAt) payload.startAt = form.startAt;
//     if (form.endAt !== meeting.value.endAt) payload.endAt = form.endAt;
//     if (form.status !== meeting.value.status) payload.status = form.status;

//     if (
//       JSON.stringify(form.assigneeIds) !==
//       JSON.stringify(meeting.value.assignees.map(({ id }) => id))
//     ) {
//       payload.assigneeIds = form.assigneeIds;
//     }

//     return payload;
//   }

//   async function editMeeting() {
//     const changedFields = getChangedFields();

//     if (Object.keys(changedFields).length === 0) {
//       toast.add({
//         title: "No changes",
//         description: "No changes were made to the meeting",
//         color: "info",
//       });
//       isOpen.value = false;
//       return;
//     }
//   }

//   return {
//     form,
//     meetingDates,
//     onEnterForm,
//     memberItems,
//     editMeeting,
//   };
// }

import type {
  MeetingModel,
  MeetingUpdateModel,
} from "~/composables/api/useMeetingsApi/types";
import { MEETING_STATUSES } from "~/constants/meetingStatuses";
import { useProjectStore } from "~/stores/project";

interface MeetingEditCallbacks {
  onUpdated?: () => void;
  onError?: (error: unknown) => void;
  onClose?: () => void;
}

export function useMeetingsEdit(
  meeting: Ref<MeetingModel>,
  isOpen: Ref<boolean>,
  callbacks?: MeetingEditCallbacks
) {
  const projectStore = useProjectStore();
  const toast = useToast();

  const form = reactive<MeetingUpdateModel>({
    title: "",
    description: "",
    meetingUrl: "",
    startAt: "",
    endAt: "",
    status: MEETING_STATUSES.SCHEDULED,
    assigneeIds: [],
    projectId: "",
  });


  let initialForm: MeetingUpdateModel = { ...form, assigneeIds: [] };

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

  async function loadMeetingMembers() {
    try {
      await projectStore.loadProjectMembers(meeting.value.projectId);
    } catch {
      toast.add({
        title: "Error",
        description: "Error loading meeting members",
        color: "error",
      });
    }
  }

  async function onEnterForm() {
    await loadMeetingMembers();
    resetForm();
  }

  function resetForm() {
    form.title = meeting.value.title ?? "";
    form.description = meeting.value.description ?? "";
    form.meetingUrl = meeting.value.meetingUrl ?? "";
    form.startAt = meeting.value.startAt ?? "";
    form.endAt = meeting.value.endAt ?? "";
    form.status = meeting.value.status ?? MEETING_STATUSES.SCHEDULED;
    form.assigneeIds = (meeting.value.assignees ?? [])
      .filter((as) =>
        projectStore.projectMembers.some((member) => member.user.id === as.id),
      )
      .map((as) => as.id);
    form.projectId = meeting.value.projectId ?? "";

    initialForm = {
      ...form,
      assigneeIds: [...(form.assigneeIds ?? [])],
    };
  }

  const memberItems = computed(() =>
    projectStore.projectMembers.map((member) => ({
      label: member.user.name,
      value: member.user.id,
      avatar: member.user.avatar
        ? {
            src: member.user.avatar,
            alt: member.user.name,
          }
        : undefined, //todo: move this calculation to store
    })),
  );

  function isSameIds(a: string[] = [], b: string[] = []) {
    if (a.length !== b.length) return false;

    const sortedB = [...b].sort();

    return [...a].sort().every((id, i) => id === sortedB[i]);
  }

  function getChangedFields(): MeetingUpdateModel {
    const payload: MeetingUpdateModel = {};

    if (form.title !== initialForm.title) payload.title = form.title;
    if (form.description !== initialForm.description)
      payload.description = form.description;
    if (form.meetingUrl !== initialForm.meetingUrl)
      payload.meetingUrl = form.meetingUrl;
    if (form.startAt !== initialForm.startAt) payload.startAt = form.startAt;
    if (form.endAt !== initialForm.endAt) payload.endAt = form.endAt;
    if (form.status !== initialForm.status) payload.status = form.status;

    if (!isSameIds(form.assigneeIds, initialForm.assigneeIds)) {
      payload.assigneeIds = form.assigneeIds;
    }

    return payload;
  }

  async function editMeeting() {
    const changedFields = getChangedFields();

    if (Object.keys(changedFields).length === 0) {
      toast.add({
        title: "No changes",
        description: "No changes were made to the meeting",
        color: "info",
      });
      isOpen.value = false;
      return;
    }
    const { patchMeeting } = useMeetingsApi();
    try {
      await patchMeeting({ meetingId: meeting.value.id, data: changedFields });
      toast.add({
        title: "Success",
        description: "Meeting changed succesfuly",
        color: "success",
      });
      isOpen.value = false;
      callbacks?.onUpdated?.();
    } catch {
      toast.add({
        title: "Error",
        description: "Error meeting change",
        color: "error",
      });
    }
    
  }

  return {
    form,
    meetingDates,
    onEnterForm,
    memberItems,
    editMeeting,
  };
}
