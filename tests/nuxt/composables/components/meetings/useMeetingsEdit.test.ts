import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { ref } from "vue";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";

import { useMeetingsEdit } from "~/composables/components/meetings/useMeetingsEdit";
import { useMeetingsStore } from "~/stores/meetings";

import { MEETING_STATUSES } from "~/constants/meetingStatuses";
import { ROLES } from "~/constants/roles";

import type { MeetingModel } from "~/composables/api/useMeetingsApi/types";
import type { ProjectMemberModel } from "~/composables/api/useProjectMembersApi/types";

const mocks = vi.hoisted(() => ({
  useMeetingsApi: vi.fn(),
  useToast: vi.fn(),
  useI18n: vi.fn(),
  toastAdd: vi.fn(),
}));

mockNuxtImport("useMeetingsApi", () => mocks.useMeetingsApi);
mockNuxtImport("useToast", () => mocks.useToast);
mockNuxtImport("useI18n", () => mocks.useI18n);

function createMeeting(): MeetingModel {
  return {
    id: "meeting-1",
    projectId: "project-1",
    projectName: "Workly",
    createdBy: "user-1",
    title: "Sprint planning",
    description: "Discuss current sprint",
    meetingUrl: "https://meet.example.com/room",
    startAt: "2026-12-20T10:00:00",
    endAt: "2026-12-20T11:00:00",
    status: MEETING_STATUSES.SCHEDULED,
    createdAt: "2026-12-15T10:00:00",
    updatedAt: "2026-12-15T10:00:00",
    assignees: [
      {
        id: "user-1",
        name: "Anna",
        avatar: "https://example.com/anna.png",
      },
      {
        id: "user-2",
        name: "Max",
        avatar: null,
      },
    ],
    projectImage: "https://example.com/project.png",
  };
}

function createProjectMember(
  userId: string,
  name: string,
  avatar: string | null = null,
): ProjectMemberModel {
  return {
    id: `member-${userId}`,
    projectId: "project-1",
    role: "worker",
    createdAt: "2026-01-05T10:00:00",
    user: {
      id: userId,
      name,
      email: `${name.toLowerCase()}@example.com`,
      role: ROLES.WORKER,
      position: "Developer",
      avatar,
      createdAt: "2026-01-01T10:00:00",
    },
  };
}

describe("useMeetingsEdit", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();

    mocks.useToast.mockReturnValue({
      add: mocks.toastAdd,
    });

    mocks.useI18n.mockReturnValue({
      t: (key: string) => key,
    });
  });

  function setup() {
    const meeting = ref(createMeeting());
    const isOpen = ref(true);

    const meetingsStore = useMeetingsStore();

    meetingsStore.meetings = [meeting.value];

    meetingsStore.projectMembers = [
      createProjectMember("user-1", "Anna", "https://example.com/anna.png"),
      createProjectMember("user-2", "Max"),
      createProjectMember("user-3", "John"),
    ];

    const loadProjectMembers = vi
      .spyOn(meetingsStore, "loadProjectMembers")
      .mockResolvedValue(undefined);

    const callbacks = {
      onUpdated: vi.fn(),
      onError: vi.fn(),
      onClose: vi.fn(),
    };

    const composable = useMeetingsEdit(meeting, isOpen, callbacks);

    return {
      ...composable,
      meeting,
      isOpen,
      meetingsStore,
      loadProjectMembers,
      callbacks,
    };
  }

  describe("initial state", () => {
    it("initializes form with default values", () => {
      const { form, isSaving } = setup();

      expect(form).toEqual({
        title: "",
        description: "",
        meetingUrl: "",
        startAt: "",
        endAt: "",
        status: MEETING_STATUSES.SCHEDULED,
        assigneeIds: [],
        projectId: "",
      });

      expect(isSaving.value).toBe(false);
    });
  });

  describe("meetingDates", () => {
    it("returns start and end dates from the form", () => {
      const { form, meetingDates } = setup();

      form.startAt = "2026-12-20T10:00:00";
      form.endAt = "2026-12-20T11:00:00";

      expect(meetingDates.value).toEqual({
        start: "2026-12-20T10:00:00",
        end: "2026-12-20T11:00:00",
      });
    });

    it("updates form dates through the computed setter", () => {
      const { form, meetingDates } = setup();

      meetingDates.value = {
        start: "2026-12-21T10:00:00",
        end: "2026-12-21T11:00:00",
      };

      expect(form.startAt).toBe("2026-12-21T10:00:00");
      expect(form.endAt).toBe("2026-12-21T11:00:00");
    });
  });

  describe("onEnterForm", () => {
    it("loads project members and fills the form", async () => {
      const { form, onEnterForm, loadProjectMembers } = setup();

      await onEnterForm();

      expect(loadProjectMembers).toHaveBeenCalledWith("project-1");

      expect(form).toEqual({
        title: "Sprint planning",
        description: "Discuss current sprint",
        meetingUrl: "https://meet.example.com/room",
        startAt: "2026-12-20T10:00:00",
        endAt: "2026-12-20T11:00:00",
        status: MEETING_STATUSES.SCHEDULED,
        assigneeIds: ["user-1", "user-2"],
        projectId: "project-1",
      });
    });

    it("excludes assignees who are no longer project members", async () => {
      const { form, meetingsStore, onEnterForm } = setup();

      meetingsStore.projectMembers = [createProjectMember("user-1", "Anna")];

      await onEnterForm();

      expect(form.assigneeIds).toEqual(["user-1"]);
    });

    it("shows an error toast when loading project members fails", async () => {
      const { form, onEnterForm, loadProjectMembers } = setup();

      loadProjectMembers.mockRejectedValue(new Error("Failed to load members"));

      await onEnterForm();

      expect(mocks.toastAdd).toHaveBeenCalledWith({
        title: "meetings.toast.error",
        description: "meetings.toast.loadMembersFailed",
        color: "error",
      });

      expect(form.title).toBe("Sprint planning");
      expect(form.assigneeIds).toEqual(["user-1", "user-2"]);
    });
  });

  describe("editMeeting", () => {
    it("sends only changed fields and updates the meeting in store", async () => {
      const {
        form,
        isOpen,
        isSaving,
        editMeeting,
        meetingsStore,
        callbacks,
        onEnterForm,
      } = setup();

      await onEnterForm();

      form.title = "Updated sprint planning";

      const patchMeeting = vi.fn().mockResolvedValue(undefined);

      mocks.useMeetingsApi.mockReturnValue({
        patchMeeting,
      });

      await editMeeting();

      expect(patchMeeting).toHaveBeenCalledWith({
        meetingId: "meeting-1",
        data: {
          title: "Updated sprint planning",
        },
      });

      expect(meetingsStore.meetings[0].title).toBe("Updated sprint planning");

      expect(meetingsStore.meetings[0].description).toBe(
        "Discuss current sprint",
      );

      expect(isOpen.value).toBe(false);
      expect(isSaving.value).toBe(false);

      expect(mocks.toastAdd).toHaveBeenCalledWith({
        title: "meetings.toast.updated",
        description: "meetings.toast.updateSuccess",
        color: "success",
      });

      expect(callbacks.onUpdated).toHaveBeenCalledOnce();
    });

    it("closes the modal and skips API request when nothing changed", async () => {
      const { form, isOpen, editMeeting, onEnterForm } = setup();

      await onEnterForm();

      const patchMeeting = vi.fn();

      mocks.useMeetingsApi.mockReturnValue({
        patchMeeting,
      });

      await editMeeting();

      expect(patchMeeting).not.toHaveBeenCalled();
      expect(isOpen.value).toBe(false);

      expect(mocks.toastAdd).toHaveBeenCalledWith({
        title: "meetings.toast.noChanges",
        description: "meetings.toast.noChangesDescription",
        color: "info",
      });
    });

    it("handles API errors without closing the modal", async () => {
      const { form, isOpen, isSaving, editMeeting, callbacks, onEnterForm } =
        setup();

      await onEnterForm();

      form.title = "Updated sprint planning";

      const patchMeeting = vi
        .fn()
        .mockRejectedValue(new Error("Failed to update meeting"));

      mocks.useMeetingsApi.mockReturnValue({
        patchMeeting,
      });

      await editMeeting();

      expect(patchMeeting).toHaveBeenCalledOnce();

      expect(mocks.toastAdd).toHaveBeenCalledWith({
        title: "meetings.toast.error",
        description: "meetings.toast.updateFailed",
        color: "error",
      });

      expect(isOpen.value).toBe(true);
      expect(isSaving.value).toBe(false);

      expect(callbacks.onUpdated).not.toHaveBeenCalled();
    });

    it("sets and resets loading state while updating", async () => {
      const { form, isSaving, editMeeting, onEnterForm } = setup();

      await onEnterForm();

      form.title = "Updated sprint planning";

      let resolveRequest!: () => void;

      const patchMeeting = vi.fn(
        () =>
          new Promise<void>((resolve) => {
            resolveRequest = resolve;
          }),
      );

      mocks.useMeetingsApi.mockReturnValue({
        patchMeeting,
      });

      const request = editMeeting();

      expect(isSaving.value).toBe(true);

      resolveRequest();

      await request;

      expect(isSaving.value).toBe(false);
    });

    it("treats assignee IDs in different order as unchanged", async () => {
      const { form, isOpen, editMeeting, onEnterForm } = setup();

      await onEnterForm();

      form.assigneeIds = ["user-2", "user-1"];

      const patchMeeting = vi.fn();

      mocks.useMeetingsApi.mockReturnValue({
        patchMeeting,
      });

      await editMeeting();

      expect(patchMeeting).not.toHaveBeenCalled();
      expect(isOpen.value).toBe(false);

      expect(mocks.toastAdd).toHaveBeenCalledWith({
        title: "meetings.toast.noChanges",
        description: "meetings.toast.noChangesDescription",
        color: "info",
      });
    });

    it("updates assignees in store using current project members", async () => {
      const {
        form,
        meeting,
        meetingsStore,
        editMeeting,
        onEnterForm,
        callbacks,
      } = setup();

      await onEnterForm();

      form.assigneeIds = ["user-2", "user-3"];

      const patchMeeting = vi.fn().mockResolvedValue(undefined);

      mocks.useMeetingsApi.mockReturnValue({
        patchMeeting,
      });

      await editMeeting();

      expect(patchMeeting).toHaveBeenCalledWith({
        meetingId: "meeting-1",
        data: {
          assigneeIds: ["user-2", "user-3"],
        },
      });

      expect(meetingsStore.meetings[0].assignees).toEqual([
        {
          id: "user-2",
          name: "Max",
          avatar: null,
        },
        {
          id: "user-3",
          name: "John",
          avatar: null,
        },
      ]);

      expect(meetingsStore.meetings[0].id).toBe(meeting.value.id);
      expect(meetingsStore.meetings[0].updatedAt).not.toBe(
        meeting.value.updatedAt,
      );

      expect(callbacks.onUpdated).toHaveBeenCalledOnce();
    });
  });
});
