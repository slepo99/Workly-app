
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";

import { useMeetingsStore } from "~/stores/meetings";
import { MEETINGS_PAGINATION } from "~/constants/api";
import { MEETING_STATUSES } from "~/constants/meetingStatuses";
import { ROLES } from "~/constants/roles";

import type {
  MeetingModel,
  MeetingsResponse,
} from "~/composables/api/useMeetingsApi/types";
import type { AvailableProjectsModel } from "~/composables/api/useProjectsApi/types";
import type { ProjectMemberModel } from "~/composables/api/useProjectMembersApi/types";

const mocks = vi.hoisted(() => ({
  useMeetingsApi: vi.fn(),
  useProjectsApi: vi.fn(),
  useProjectMembersApi: vi.fn(),
}));

mockNuxtImport("useMeetingsApi", () => mocks.useMeetingsApi);
mockNuxtImport("useProjectsApi", () => mocks.useProjectsApi);
mockNuxtImport("useProjectMembersApi", () => mocks.useProjectMembersApi);

function createMeeting(id = "meeting-1"): MeetingModel {
  return {
    id,
    projectId: "project-1",
    projectName: "Workly",
    createdBy: "user-1",
    title: "Sprint planning",
    description: "Discuss current sprint",
    meetingUrl: "https://meet.example.com/room",
    startAt: "2026-01-10T10:00:00",
    endAt: "2026-01-10T11:00:00",
    status: MEETING_STATUSES.SCHEDULED,
    createdAt: "2026-01-05T10:00:00",
    updatedAt: "2026-01-05T10:00:00",
    assignees: [],
    projectImage: "https://example.com/project.png",
  };
}

function createMeetingsResponse(
  overrides: Partial<MeetingsResponse> = {},
): MeetingsResponse {
  return {
    page: 1,
    limit: MEETINGS_PAGINATION.LIMIT,
    total: 1,
    totalPages: 1,
    meetings: [createMeeting()],
    ...overrides,
  };
}

function createAvailableProject(): AvailableProjectsModel {
  return {
    id: "project-1",
    name: "Workly",
  };
}

function createProjectMember(): ProjectMemberModel {
  return {
    id: "member-1",
    projectId: "project-1",
    role: "worker",
    createdAt: "2026-01-05T10:00:00",
    user: {
      id: "user-1",
      name: "Anna",
      email: "anna@example.com",
      role: ROLES.WORKER,
      position: "Developer",
      avatar: "https://example.com/avatar.png",
      createdAt: "2026-01-01T10:00:00",
    },
  };
}

describe("useMeetingsStore", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  describe("initial state", () => {
    it("initializes with default values", () => {
      const store = useMeetingsStore();

      expect(store.page).toBe(MEETINGS_PAGINATION.PAGE);
      expect(store.total).toBe(0);
      expect(store.totalPages).toBe(0);
      expect(store.meetings).toEqual([]);
      expect(store.availableProjects).toEqual([]);
      expect(store.projectMembers).toEqual([]);
    });
  });

  describe("getters", () => {
    it("returns formatted project members for select", () => {
      const store = useMeetingsStore();

      store.projectMembers = [createProjectMember()];

      expect(store.getMembersForSelect).toEqual([
        {
          label: "Anna",
          value: "user-1",
          avatar: {
            src: "https://example.com/avatar.png",
            alt: "Anna",
          },
        },
      ]);
    });

    it("returns an empty array when there are no project members", () => {
      const store = useMeetingsStore();

      expect(store.getMembersForSelect).toEqual([]);
    });
  });

  describe("loadMeetings", () => {
    it("loads meetings and updates pagination state", async () => {
      const store = useMeetingsStore();

      const response = createMeetingsResponse({
        page: 2,
        total: 37,
        totalPages: 4,
        meetings: [createMeeting()],
      });

      const getMeetings = vi.fn().mockResolvedValue(response);

      mocks.useMeetingsApi.mockReturnValue({ getMeetings });

      await store.loadMeetings(2);

      expect(getMeetings).toHaveBeenCalledWith({
        page: 2,
        limit: MEETINGS_PAGINATION.LIMIT,
      });

      expect(store.meetings).toEqual(response.meetings);
      expect(store.page).toBe(2);
      expect(store.total).toBe(37);
      expect(store.totalPages).toBe(4);
    });

    it("uses the default page when no page is provided", async () => {
      const store = useMeetingsStore();

      const getMeetings = vi.fn().mockResolvedValue(
        createMeetingsResponse(),
      );

      mocks.useMeetingsApi.mockReturnValue({ getMeetings });

      await store.loadMeetings();

      expect(getMeetings).toHaveBeenCalledWith({
        page: MEETINGS_PAGINATION.PAGE,
        limit: MEETINGS_PAGINATION.LIMIT,
      });
    });

    it("propagates errors when the request fails", async () => {
      const store = useMeetingsStore();
      const error = new Error("Failed to load meetings");

      const getMeetings = vi.fn().mockRejectedValue(error);

      mocks.useMeetingsApi.mockReturnValue({ getMeetings });

      await expect(store.loadMeetings()).rejects.toBe(error);
    });

    it("ignores the response of a cancelled request", async () => {
      const store = useMeetingsStore();

      let resolveRequest!: (value: MeetingsResponse) => void;

      const getMeetings = vi.fn(
        () =>
          new Promise<MeetingsResponse>((resolve) => {
            resolveRequest = resolve;
          }),
      );

      mocks.useMeetingsApi.mockReturnValue({ getMeetings });

      const request = store.loadMeetings();

      store.cancelMeetingsLoad();

      resolveRequest(
        createMeetingsResponse({
          meetings: [createMeeting("outdated-meeting")],
        }),
      );

      await request;

      expect(store.meetings).toEqual([]);
      expect(store.page).toBe(MEETINGS_PAGINATION.PAGE);
      expect(store.total).toBe(0);
      expect(store.totalPages).toBe(0);
    });

    it("ignores errors from cancelled requests", async () => {
      const store = useMeetingsStore();
      const error = new Error("Request aborted");

      let rejectRequest!: (reason: Error) => void;

      const getMeetings = vi.fn(
        () =>
          new Promise<MeetingsResponse>((_, reject) => {
            rejectRequest = reject;
          }),
      );

      mocks.useMeetingsApi.mockReturnValue({ getMeetings });

      const request = store.loadMeetings();

      store.cancelMeetingsLoad();

      rejectRequest(error);

      await expect(request).resolves.toBeUndefined();
    });

    it("cancels the previous request and ignores its response", async () => {
      const store = useMeetingsStore();

      let resolveFirstRequest!: (value: MeetingsResponse) => void;

      const firstResponse = new Promise<MeetingsResponse>((resolve) => {
        resolveFirstRequest = resolve;
      });

      const secondResponse = createMeetingsResponse({
        page: 2,
        total: 15,
        totalPages: 2,
        meetings: [createMeeting("meeting-2")],
      });

      const getMeetings = vi
        .fn()
        .mockReturnValueOnce(firstResponse)
        .mockResolvedValueOnce(secondResponse);

      mocks.useMeetingsApi.mockReturnValue({ getMeetings });

      const firstRequest = store.loadMeetings(1);
      const secondRequest = store.loadMeetings(2);

      await secondRequest;

      resolveFirstRequest(
        createMeetingsResponse({
          meetings: [createMeeting("outdated-meeting")],
        }),
      );

      await firstRequest;

      expect(store.meetings).toEqual(secondResponse.meetings);
      expect(store.page).toBe(2);
      expect(store.total).toBe(15);
      expect(store.totalPages).toBe(2);
    });
  });

  describe("updateMeetingInStore", () => {
    it("updates an existing meeting", () => {
      const store = useMeetingsStore();

      const originalMeeting = createMeeting();
      const updatedMeeting = {
        ...originalMeeting,
        title: "Updated sprint planning",
      };

      store.meetings = [originalMeeting];

      store.updateMeetingInStore(updatedMeeting);

      expect(store.meetings).toEqual([updatedMeeting]);
      expect(store.meetings[0].title).toBe("Updated sprint planning");
    });

    it("does nothing when the meeting does not exist", () => {
      const store = useMeetingsStore();

      store.meetings = [createMeeting()];

      const originalMeetings = [...store.meetings];

      store.updateMeetingInStore(createMeeting("unknown-meeting"));

      expect(store.meetings).toEqual(originalMeetings);
    });
  });

  describe("removeMeetingFromStore", () => {
    it("removes a meeting and updates pagination", () => {
      const store = useMeetingsStore();

      store.meetings = [
        createMeeting("meeting-1"),
        createMeeting("meeting-2"),
      ];

      store.total = 13;
      store.totalPages = 2;

      store.removeMeetingFromStore("meeting-1");

      expect(store.meetings).toHaveLength(1);
      expect(store.meetings[0].id).toBe("meeting-2");
      expect(store.total).toBe(12);
      expect(store.totalPages).toBe(1);
    });

    it("does nothing when the meeting does not exist", () => {
      const store = useMeetingsStore();

      store.meetings = [createMeeting()];
      store.total = 1;
      store.totalPages = 1;

      store.removeMeetingFromStore("unknown-meeting");

      expect(store.meetings).toHaveLength(1);
      expect(store.total).toBe(1);
      expect(store.totalPages).toBe(1);
    });

    it("does not allow total to become negative", () => {
      const store = useMeetingsStore();

      store.meetings = [createMeeting()];
      store.total = 0;

      store.removeMeetingFromStore("meeting-1");

      expect(store.total).toBe(0);
      expect(store.totalPages).toBe(0);
    });
  });

  describe("loadAvailableProjects", () => {
    it("loads available projects and updates the store", async () => {
      const store = useMeetingsStore();
      const projects = [createAvailableProject()];

      const getAvailableProjects = vi.fn().mockResolvedValue(projects);

      mocks.useProjectsApi.mockReturnValue({
        getAvailableProjects,
      });

      await store.loadAvailableProjects();

      expect(getAvailableProjects).toHaveBeenCalledOnce();
      expect(store.availableProjects).toEqual(projects);
    });
  });

  describe("loadProjectMembers", () => {
    it("loads project members and updates the store", async () => {
      const store = useMeetingsStore();
      const members = [createProjectMember()];

      const getProjectMembersById = vi.fn().mockResolvedValue(members);

      mocks.useProjectMembersApi.mockReturnValue({
        getProjectMembersById,
      });

      await store.loadProjectMembers("project-1");

      expect(getProjectMembersById).toHaveBeenCalledWith("project-1");
      expect(store.projectMembers).toEqual(members);
    });
  });

  describe("cancelMeetingsLoad", () => {
    it("does nothing when there is no active request", () => {
      const store = useMeetingsStore();

      expect(() => store.cancelMeetingsLoad()).not.toThrow();
    });
  });
});
