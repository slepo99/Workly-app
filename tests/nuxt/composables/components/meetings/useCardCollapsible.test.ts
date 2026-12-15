
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { ref } from "vue";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";

import { useCardCollapsible } from "~/composables/components/meetings/useCardCollapsible";
import { useMeetingsStore } from "~/stores/meetings";
import { MEETING_STATUSES } from "~/constants/meetingStatuses";

import type { MeetingModel } from "~/composables/api/useMeetingsApi/types";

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
        avatar: null,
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

describe("useCardCollapsible", () => {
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

  afterEach(() => {
    vi.restoreAllMocks();
  });

  function setup() {
    const meeting = ref(createMeeting());
    const meetingsStore = useMeetingsStore();

    meetingsStore.meetings = [meeting.value];
    meetingsStore.total = 1;
    meetingsStore.totalPages = 1;

    const onDeleted = vi.fn();

    const composable = useCardCollapsible(
      meeting,
      onDeleted,
    );

    return {
      ...composable,
      meeting,
      meetingsStore,
      onDeleted,
    };
  }

  describe("initial state", () => {
    it("initializes with default values", () => {
      const {
        isDeleting,
        isDeleteModalOpen,
      } = setup();

      expect(isDeleting.value).toBe(false);
      expect(isDeleteModalOpen.value).toBe(false);
    });
  });

  describe("getMeetingCreator", () => {
    it("returns the meeting creator from assignees", () => {
      const { getMeetingCreator } = setup();

      expect(getMeetingCreator.value).toEqual({
        id: "user-1",
        name: "Anna",
        avatar: null,
      });
    });

    it("returns undefined when the creator is not among assignees", () => {
      const { getMeetingCreator, meeting } = setup();

      meeting.value.createdBy = "user-3";

      expect(getMeetingCreator.value).toBeUndefined();
    });

    it("updates creator when meeting data changes", () => {
      const { getMeetingCreator, meeting } = setup();

      expect(getMeetingCreator.value?.name).toBe("Anna");

      meeting.value.createdBy = "user-2";

      expect(getMeetingCreator.value?.name).toBe("Max");
    });
  });

  describe("onRemoveMeeting", () => {
    it("deletes meeting and updates store on success", async () => {
      const {
        meeting,
        meetingsStore,
        isDeleting,
        isDeleteModalOpen,
        onRemoveMeeting,
        onDeleted,
      } = setup();

      const deleteMeeting = vi.fn().mockResolvedValue(undefined);

      mocks.useMeetingsApi.mockReturnValue({
        deleteMeeting,
      });

      isDeleteModalOpen.value = true;

      await onRemoveMeeting();

      expect(deleteMeeting).toHaveBeenCalledWith("meeting-1");

      expect(meetingsStore.meetings).toEqual([]);
      expect(meetingsStore.total).toBe(0);
      expect(meetingsStore.totalPages).toBe(0);

      expect(isDeleteModalOpen.value).toBe(false);
      expect(isDeleting.value).toBe(false);

      expect(onDeleted).toHaveBeenCalledOnce();
    });

    it("sets loading state while deleting", async () => {
      const {
        isDeleting,
        onRemoveMeeting,
      } = setup();

      let resolveRequest!: () => void;

      const deleteMeeting = vi.fn(
        () =>
          new Promise<void>((resolve) => {
            resolveRequest = resolve;
          }),
      );

      mocks.useMeetingsApi.mockReturnValue({
        deleteMeeting,
      });

      const request = onRemoveMeeting();

      expect(isDeleting.value).toBe(true);

      resolveRequest();

      await request;

      expect(isDeleting.value).toBe(false);
    });

    it("handles API errors without removing the meeting", async () => {
      const {
        meetingsStore,
        isDeleting,
        isDeleteModalOpen,
        onRemoveMeeting,
        onDeleted,
      } = setup();

      const error = new Error("Failed to delete meeting");

      const deleteMeeting = vi.fn().mockRejectedValue(error);

      mocks.useMeetingsApi.mockReturnValue({
        deleteMeeting,
      });

      isDeleteModalOpen.value = true;

      const consoleError = vi
        .spyOn(console, "error")
        .mockImplementation(() => {});

      await onRemoveMeeting();

      expect(deleteMeeting).toHaveBeenCalledWith("meeting-1");

      expect(meetingsStore.meetings).toHaveLength(1);
      expect(meetingsStore.total).toBe(1);

      expect(isDeleteModalOpen.value).toBe(true);
      expect(isDeleting.value).toBe(false);

      expect(onDeleted).not.toHaveBeenCalled();

      expect(mocks.toastAdd).toHaveBeenCalledWith({
        title: "meetings.toast.deleteFailed",
        description: "Failed to delete meeting",
        color: "error",
      });

      expect(consoleError).toHaveBeenCalledWith(
        "Error removing meeting:",
        error,
      );
    });

    it("handles non-Error rejection", async () => {
      const { onRemoveMeeting, meetingsStore } = setup();

      const deleteMeeting = vi.fn().mockRejectedValue("Unknown error");

      mocks.useMeetingsApi.mockReturnValue({
        deleteMeeting,
      });

      const consoleError = vi
        .spyOn(console, "error")
        .mockImplementation(() => {});

      await onRemoveMeeting();

      expect(meetingsStore.meetings).toHaveLength(1);

      expect(mocks.toastAdd).toHaveBeenCalledWith({
        title: "meetings.toast.deleteFailed",
        description: undefined,
        color: "error",
      });

      expect(consoleError).toHaveBeenCalledWith(
        "Error removing meeting:",
        "Unknown error",
      );
    });
  });
});
