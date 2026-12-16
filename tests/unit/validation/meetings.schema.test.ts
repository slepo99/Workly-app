import { describe, it, expect } from "vitest";
import {
  createMeetingSchema,
  updateMeetingSchema,
} from "~~/server/validation/meetings.schema";

const validMeeting = {
  projectId: crypto.randomUUID(),
  title: "Weekly sync",
  startAt: "2026-01-10T10:00:00Z",
  endAt: "2026-01-10T11:00:00Z",
};

describe("createMeetingSchema", () => {
  describe("required fields", () => {
    it("accepts a meeting with only the required fields", () => {
      const result = createMeetingSchema.safeParse(validMeeting);

      expect(result.success).toBe(true);
    });

    it("accepts a meeting with all fields", () => {
      const result = createMeetingSchema.safeParse({
        ...validMeeting,
        description: "Discuss the sprint",
        meetingUrl: "https://meet.example.com/abc",
        assigneeIds: [crypto.randomUUID(), crypto.randomUUID()],
      });

      expect(result.success).toBe(true);
    });

    it("rejects a meeting without projectId", () => {
      const { projectId: _projectId, ...withoutProject } = validMeeting;

      const result = createMeetingSchema.safeParse(withoutProject);

      expect(result.success).toBe(false);
    });

    it("rejects an empty title", () => {
      const result = createMeetingSchema.safeParse({
        ...validMeeting,
        title: "",
      });

      expect(result.success).toBe(false);
    });

    it("rejects a title longer than 150 characters", () => {
      const result = createMeetingSchema.safeParse({
        ...validMeeting,
        title: "a".repeat(151),
      });

      expect(result.success).toBe(false);
    });
  });

  describe("dates", () => {
    it("rejects a meeting without startAt", () => {
      const { startAt: _startAt, ...withoutStart } = validMeeting;

      const result = createMeetingSchema.safeParse(withoutStart);

      expect(result.success).toBe(false);
    });

    it("rejects a string that is not a date", () => {
      const result = createMeetingSchema.safeParse({
        ...validMeeting,
        startAt: "not-a-date",
      });

      expect(result.success).toBe(false);
    });

    it("converts date strings into Date objects", () => {
      const result = createMeetingSchema.safeParse(validMeeting);

      expect(result.success).toBe(true);

      if (result.success) {
        expect(result.data.startAt).toBeInstanceOf(Date);
        expect(result.data.endAt).toBeInstanceOf(Date);
      }
    });

    it("rejects endAt equal to startAt", () => {
      const result = createMeetingSchema.safeParse({
        ...validMeeting,
        endAt: validMeeting.startAt,
      });

      expect(result.success).toBe(false);
    });

    it("rejects endAt earlier than startAt", () => {
      const result = createMeetingSchema.safeParse({
        ...validMeeting,
        endAt: "2026-01-10T09:00:00Z",
      });

      expect(result.success).toBe(false);
    });

    it("reports the range error on the endAt field", () => {
      const result = createMeetingSchema.safeParse({
        ...validMeeting,
        endAt: "2026-01-10T09:00:00Z",
      });

      expect(result.success).toBe(false);

      if (!result.success) {
        expect(result.error.issues[0]?.path).toEqual(["endAt"]);
      }
    });
  });

  describe("meetingUrl and assignees", () => {
    it("accepts null as meetingUrl", () => {
      const result = createMeetingSchema.safeParse({
        ...validMeeting,
        meetingUrl: null,
      });

      expect(result.success).toBe(true);
    });

    it("rejects a meetingUrl that is not a URL", () => {
      const result = createMeetingSchema.safeParse({
        ...validMeeting,
        meetingUrl: "not-a-url",
      });

      expect(result.success).toBe(false);
    });

    it("rejects an assignee id that is not a UUID", () => {
      const result = createMeetingSchema.safeParse({
        ...validMeeting,
        assigneeIds: ["not-a-uuid"],
      });

      expect(result.success).toBe(false);
    });
  });
});

describe("updateMeetingSchema", () => {
  it("accepts a single field", () => {
    const result = updateMeetingSchema.safeParse({ title: "New title" });

    expect(result.success).toBe(true);
  });

  it("accepts a known status", () => {
    const result = updateMeetingSchema.safeParse({ status: "cancelled" });

    expect(result.success).toBe(true);
  });

  it("rejects an unknown status", () => {
    const result = updateMeetingSchema.safeParse({ status: "postponed" });

    expect(result.success).toBe(false);
  });

  it("rejects an empty object", () => {
    const result = updateMeetingSchema.safeParse({});

    expect(result.success).toBe(false);
  });

  it("explains why an empty object is rejected", () => {
    const result = updateMeetingSchema.safeParse({});

    expect(result.success).toBe(false);

    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe(
        "At least one field must be provided",
      );
    }
  });

  it("still validates the fields that were provided", () => {
    const result = updateMeetingSchema.safeParse({ title: "" });

    expect(result.success).toBe(false);
  });

  it("rejects endAt earlier than startAt", () => {
    const result = updateMeetingSchema.safeParse({
      startAt: "2026-01-10T10:00:00Z",
      endAt: "2026-01-10T09:00:00Z",
    });

    expect(result.success).toBe(false);
  });

  it("accepts an update with only one of the two dates", () => {
    const result = updateMeetingSchema.safeParse({
      endAt: "2026-01-10T09:00:00Z",
    });

    expect(result.success).toBe(true);
  });
});
