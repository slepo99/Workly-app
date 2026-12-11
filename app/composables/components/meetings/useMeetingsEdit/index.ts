import type {
  MeetingModel,
  MeetingUpdateModel,
} from "~/composables/api/useMeetingsApi/types";
import { MEETING_STATUSES } from "~/constants/meetingStatuses";
import { useMeetingsStore } from "~/stores/meetings";

interface MeetingEditCallbacks {
  onUpdated?: () => void;
  onError?: (error: unknown) => void;
  onClose?: () => void;
}

export function useMeetingsEdit(
  meeting: Ref<MeetingModel>,
  isOpen: Ref<boolean>,
  callbacks?: MeetingEditCallbacks,
) {
  const meetingsStore = useMeetingsStore();
  const toast = useToast();
  const { t } = useI18n();
  const isSaving = ref(false);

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
      await meetingsStore.loadProjectMembers(meeting.value.projectId);
    } catch {
      toast.add({
        title: t("meetings.toast.error"),
        description: t("meetings.toast.loadMembersFailed"),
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
        meetingsStore.projectMembers.some((member) => member.user.id === as.id),
      )
      .map((as) => as.id);
    form.projectId = meeting.value.projectId ?? "";

    initialForm = {
      ...form,
      assigneeIds: [...(form.assigneeIds ?? [])],
    };
  }

  // const memberItems = computed(() =>
  //   projectStore.projectMembers.map((member) => ({
  //     label: member.user.name,
  //     value: member.user.id,
  //     avatar: member.user.avatar
  //       ? {
  //           src: member.user.avatar,
  //           alt: member.user.name,
  //         }
  //       : undefined, //todo: move this calculation to store
  //   })),
  // );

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

    isSaving.value = true;

    if (Object.keys(changedFields).length === 0) {
      toast.add({
        title: t("meetings.toast.noChanges"),
        description: t("meetings.toast.noChangesDescription"),
        color: "info",
      });
      isOpen.value = false;

      return;
    }

    const { patchMeeting } = useMeetingsApi();

    try {
      await patchMeeting({ meetingId: meeting.value.id, data: changedFields });
      const { assigneeIds, ...meetingFields } = changedFields;

      const updatedAssignees = assigneeIds
        ? assigneeIds
            .map((assigneeId) => {
              const projectMember = meetingsStore.projectMembers.find(
                (member) => member.user.id === assigneeId,
              );

              const existingAssignee = meeting.value.assignees.find(
                (assignee) => assignee.id === assigneeId,
              );

              if (projectMember) {
                return {
                  id: projectMember.user.id,
                  name: projectMember.user.name,
                  avatar: projectMember.user.avatar,
                };
              }

              return existingAssignee;
            })
            .filter(
              (assignee): assignee is NonNullable<typeof assignee> =>
                assignee !== undefined,
            )
        : meeting.value.assignees;

      meetingsStore.updateMeetingInStore({
        ...meeting.value,
        ...meetingFields,
        assignees: updatedAssignees,
        updatedAt: new Date().toISOString(),
      });
      toast.add({
        title: t("meetings.toast.updated"),
        description: t("meetings.toast.updateSuccess"),
        color: "success",
      });
      isOpen.value = false;
      callbacks?.onUpdated?.();
    } catch {
      toast.add({
        title: t("meetings.toast.error"),
        description: t("meetings.toast.updateFailed"),
        color: "error",
      });
    } finally {
      isSaving.value = false;
    }
  }

  return {
    form,
    meetingDates,
    isSaving,
    // memberItems,
    onEnterForm,
    editMeeting,
  };
}
