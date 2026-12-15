
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { ref } from "vue";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";

import { useMeetingsCreate } from "~/composables/components/meetings/useMeetingsCreate";
import { useMeetingsStore } from "~/stores/meetings";

import { MEETING_STATUSES } from "~/constants/meetingStatuses";

const mocks = vi.hoisted(() => ({
  useMeetingsApi: vi.fn(),
  useToast: vi.fn(),
  useI18n: vi.fn(),
  toastAdd: vi.fn(),
}));

mockNuxtImport("useMeetingsApi", () => mocks.useMeetingsApi);
mockNuxtImport("useToast", () => mocks.useToast);
mockNuxtImport("useI18n", () => mocks.useI18n);

describe("useMeetingsCreate", () => {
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
    const isOpen = ref(true);
    const meetingsStore = useMeetingsStore();

    const loadProjectMembers = vi
      .spyOn(meetingsStore, "loadProjectMembers")
      .mockResolvedValue(undefined);

    const loadAvailableProjects = vi
      .spyOn(meetingsStore, "loadAvailableProjects")
      .mockResolvedValue(undefined);

    const callbacks = {
      onUpdated: vi.fn(),
      onError: vi.fn(),
      onClose: vi.fn(),
    };

    const composable = useMeetingsCreate(isOpen, callbacks);

    return {
      ...composable,
      isOpen,
      meetingsStore,
      callbacks,
      loadProjectMembers,
      loadAvailableProjects,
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
    it("resets form when entering the form", async () => {
      const { form, onEnterForm } = setup();

      form.title = "Sprint planning";
      form.description = "Discuss current sprint";
      form.meetingUrl = "https://meet.example.com/room";
      form.startAt = "2026-12-20T10:00:00";
      form.endAt = "2026-12-20T11:00:00";
      form.status = MEETING_STATUSES.CANCELLED;
      form.assigneeIds = ["user-1"];
      form.projectId = "project-1";

      await onEnterForm();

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
    });
  });

  describe("loadMeetingMembers", () => {
    it("clears selected assignees and loads project members", async () => {
      const {
        form,
        loadMeetingMembers,
        loadProjectMembers,
      } = setup();

      form.assigneeIds = ["user-1", "user-2"];

      await loadMeetingMembers("project-1");

      expect(form.assigneeIds).toEqual([]);

      expect(loadProjectMembers).toHaveBeenCalledWith(
        "project-1",
      );

      expect(mocks.toastAdd).not.toHaveBeenCalled();
    });

    it("shows an error toast when loading members fails", async () => {
      const {
        form,
        loadMeetingMembers,
        loadProjectMembers,
      } = setup();

      form.assigneeIds = ["user-1"];

      loadProjectMembers.mockRejectedValue(
        new Error("Failed to load members"),
      );

      await loadMeetingMembers("project-1");

      expect(form.assigneeIds).toEqual([]);

      expect(mocks.toastAdd).toHaveBeenCalledWith({
        title: "meetings.toast.error",
        description: "meetings.toast.loadMembersFailed",
        color: "error",
      });
    });
  });

  describe("onLoadAvailableProjects", () => {
    it("loads available projects", async () => {
      const { onLoadAvailableProjects, loadAvailableProjects } =
        setup();

      await onLoadAvailableProjects();

      expect(loadAvailableProjects).toHaveBeenCalledOnce();
      expect(mocks.toastAdd).not.toHaveBeenCalled();
    });

    it("shows an error toast when loading projects fails", async () => {
      const { onLoadAvailableProjects, loadAvailableProjects } =
        setup();

      loadAvailableProjects.mockRejectedValue(
        new Error("Failed to load projects"),
      );

      await onLoadAvailableProjects();

      expect(mocks.toastAdd).toHaveBeenCalledWith({
        title: "meetings.toast.error",
        description: "meetings.toast.loadProjectsFailed",
        color: "error",
      });
    });
  });

  describe("createMeeting", () => {
    it("creates meeting and closes modal on success", async () => {
      const {
        form,
        isOpen,
        isSaving,
        createMeeting,
        callbacks,
      } = setup();

      form.title = "Sprint planning";
      form.description = "Discuss current sprint";
      form.meetingUrl = "https://meet.example.com/room";
      form.startAt = "2026-12-20T10:00:00";
      form.endAt = "2026-12-20T11:00:00";
      form.assigneeIds = ["user-1"];
      form.projectId = "project-1";

      let resolveRequest!: () => void;

      const postMeeting = vi.fn(
        () =>
          new Promise<void>((resolve) => {
            resolveRequest = resolve;
          }),
      );

      mocks.useMeetingsApi.mockReturnValue({
        postMeeting,
      });

      const request = createMeeting();

      expect(isSaving.value).toBe(true);
      expect(isOpen.value).toBe(true);

      expect(postMeeting).toHaveBeenCalledWith({
        title: "Sprint planning",
        description: "Discuss current sprint",
        meetingUrl: "https://meet.example.com/room",
        startAt: "2026-12-20T10:00:00",
        endAt: "2026-12-20T11:00:00",
        status: MEETING_STATUSES.SCHEDULED,
        assigneeIds: ["user-1"],
        projectId: "project-1",
      });

      resolveRequest();

      await request;

      expect(isOpen.value).toBe(false);
      expect(isSaving.value).toBe(false);

      expect(mocks.toastAdd).toHaveBeenCalledWith({
        title: "meetings.toast.created",
        description: "meetings.toast.createSuccess",
        color: "success",
      });

      expect(callbacks.onUpdated).toHaveBeenCalledOnce();
    });

    it("handles errors when meeting creation fails", async () => {
      const {
        form,
        isOpen,
        isSaving,
        createMeeting,
        callbacks,
      } = setup();

      form.title = "Sprint planning";
      form.projectId = "project-1";

      const error = new Error("Failed to create meeting");

      const postMeeting = vi.fn().mockRejectedValue(error);

      mocks.useMeetingsApi.mockReturnValue({
        postMeeting,
      });

      isOpen.value = true;

      await createMeeting();

      expect(mocks.toastAdd).toHaveBeenCalledWith({
        title: "meetings.toast.error",
        description: "meetings.toast.createFailed",
        color: "error",
      });

      expect(isOpen.value).toBe(true);
      expect(isSaving.value).toBe(false);

      expect(callbacks.onUpdated).not.toHaveBeenCalled();
    });
  });
});
