
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";

import { useMeetingsApi } from "~/composables/api/useMeetingsApi";
import { MEETING_STATUSES } from "~/constants/meetingStatuses";
import { MEETINGS_PAGINATION } from "~/constants/api";

import type {
  MeetingModel,
  MeetingCreateeModel,
  MeetingUpdateModel,
  MeetingsResponse,
} from "~/composables/api/useMeetingsApi/types";

const mocks = vi.hoisted(() => {
  const $api = vi.fn();

  const $fetch = Object.assign(vi.fn(), {
    create: vi.fn(() => $api),
  });

  return {
    $api,
    $fetch,
  };
});

mockNuxtImport("$fetch", () => mocks.$fetch);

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
        avatar: "https://example.com/avatar.png",
      },
    ],
    projectImage: "https://example.com/project.png",
  };
}

function createMeetingsResponse(): MeetingsResponse {
  return {
    page: 1,
    limit: MEETINGS_PAGINATION.LIMIT,
    total: 1,
    totalPages: 1,
    meetings: [createMeeting()],
  };
}

describe("useMeetingsApi", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("getMeetings", () => {
    it("sends GET request with default pagination", async () => {
      const response = createMeetingsResponse();

      mocks.$api.mockResolvedValue(response);

      const { getMeetings } = useMeetingsApi();

      const result = await getMeetings({});

      expect(mocks.$api).toHaveBeenCalledWith("/meetings", {
        query: {
          page: MEETINGS_PAGINATION.PAGE,
          limit: MEETINGS_PAGINATION.LIMIT,
        },
      });

      expect(result).toEqual(response);
    });

    it("sends GET request with custom pagination", async () => {
      const response = {
        ...createMeetingsResponse(),
        page: 2,
        limit: 5,
      };

      mocks.$api.mockResolvedValue(response);

      const { getMeetings } = useMeetingsApi();

      const result = await getMeetings({
        page: 2,
        limit: 5,
      });

      expect(mocks.$api).toHaveBeenCalledWith("/meetings", {
        query: {
          page: 2,
          limit: 5,
        },
      });

      expect(result).toEqual(response);
    });
  });

  describe("patchMeeting", () => {
    it("sends PATCH request with meeting ID and update data", async () => {
      const data: Partial<MeetingUpdateModel> = {
        title: "Updated sprint planning",
        status: MEETING_STATUSES.CANCELLED,
      };

      const response = createMeetingsResponse();

      mocks.$api.mockResolvedValue(response);

      const { patchMeeting } = useMeetingsApi();

      const result = await patchMeeting({
        meetingId: "meeting-1",
        data,
      });

      expect(mocks.$api).toHaveBeenCalledWith(
        "/meetings/meeting-1",
        {
          method: "PATCH",
          body: data,
        },
      );

      expect(result).toEqual(response);
    });

    it("sends only the provided fields when partially updating a meeting", async () => {
      const data: Partial<MeetingUpdateModel> = {
        assigneeIds: ["user-1", "user-2"],
      };

      mocks.$api.mockResolvedValue(createMeetingsResponse());

      const { patchMeeting } = useMeetingsApi();

      await patchMeeting({
        meetingId: "meeting-1",
        data,
      });

      expect(mocks.$api).toHaveBeenCalledWith(
        "/meetings/meeting-1",
        {
          method: "PATCH",
          body: {
            assigneeIds: ["user-1", "user-2"],
          },
        },
      );
    });
  });

  describe("postMeeting", () => {
    it("sends POST request with meeting data", async () => {
      const data: MeetingCreateeModel = {
        title: "Sprint planning",
        description: "Discuss current sprint",
        meetingUrl: "https://meet.example.com/room",
        startAt: "2026-12-20T10:00:00",
        endAt: "2026-12-20T11:00:00",
        projectId: "project-1",
        status: MEETING_STATUSES.SCHEDULED,
        assigneeIds: ["user-1"],
      };

      const response = createMeetingsResponse();

      mocks.$api.mockResolvedValue(response);

      const { postMeeting } = useMeetingsApi();

      const result = await postMeeting(data);

      expect(mocks.$api).toHaveBeenCalledWith("/meetings", {
        method: "POST",
        body: data,
      });

      expect(result).toEqual(response);
    });
  });

  describe("deleteMeeting", () => {
    it("sends DELETE request with meeting ID", async () => {
      mocks.$api.mockResolvedValue(undefined);

      const { deleteMeeting } = useMeetingsApi();

      await deleteMeeting("meeting-1");

      expect(mocks.$api).toHaveBeenCalledWith(
        "/meetings/meeting-1",
        {
          method: "DELETE",
        },
      );
    });
  });
});
