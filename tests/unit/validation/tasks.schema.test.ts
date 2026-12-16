import { describe, it, expect } from "vitest";
import {
  createTaskSchema,
  updateTaskSchema,
} from "~~/server/validation/tasks.schema";

const projectId = crypto.randomUUID();

describe("createTaskSchema", () => {
  describe("required fields", () => {
    it("accepts a task with only projectId and title", () => {
      const result = createTaskSchema.safeParse({ projectId, title: "Task" });

      expect(result.success).toBe(true);
    });

    it("rejects a task without projectId", () => {
      const result = createTaskSchema.safeParse({ title: "Task" });

      expect(result.success).toBe(false);
    });

    it("rejects a projectId that is not a UUID", () => {
      const result = createTaskSchema.safeParse({
        projectId: "123",
        title: "Task",
      });

      expect(result.success).toBe(false);
    });

    it("rejects an empty title", () => {
      const result = createTaskSchema.safeParse({ projectId, title: "" });

      expect(result.success).toBe(false);
    });
  });

  describe("length limits", () => {
    it("accepts a title of exactly 150 characters", () => {
      const result = createTaskSchema.safeParse({
        projectId,
        title: "a".repeat(150),
      });

      expect(result.success).toBe(true);
    });

    it("rejects a title longer than 150 characters", () => {
      const result = createTaskSchema.safeParse({
        projectId,
        title: "a".repeat(151),
      });

      expect(result.success).toBe(false);
    });

    it("rejects a description longer than 1000 characters", () => {
      const result = createTaskSchema.safeParse({
        projectId,
        title: "Task",
        description: "a".repeat(1001),
      });

      expect(result.success).toBe(false);
    });
  });

  describe("status and assignees", () => {
    it("accepts a known status", () => {
      const result = createTaskSchema.safeParse({
        projectId,
        title: "Task",
        status: "in_progress",
      });

      expect(result.success).toBe(true);
    });

    it("rejects an unknown status", () => {
      const result = createTaskSchema.safeParse({
        projectId,
        title: "Task",
        status: "done",
      });

      expect(result.success).toBe(false);
    });

    it("accepts a list of valid assignee ids", () => {
      const result = createTaskSchema.safeParse({
        projectId,
        title: "Task",
        assigneeIds: [crypto.randomUUID(), crypto.randomUUID()],
      });

      expect(result.success).toBe(true);
    });

    it("rejects an assignee id that is not a UUID", () => {
      const result = createTaskSchema.safeParse({
        projectId,
        title: "Task",
        assigneeIds: ["not-a-uuid"],
      });

      expect(result.success).toBe(false);
    });
  });

  describe("dates", () => {
    it("converts a date string into a Date object", () => {
      const result = createTaskSchema.safeParse({
        projectId,
        title: "Task",
        startDate: "2026-01-10",
      });

      expect(result.success).toBe(true);

      if (result.success) {
        expect(result.data.startDate).toBeInstanceOf(Date);
      }
    });

    it("treats an empty string as no date", () => {
      const result = createTaskSchema.safeParse({
        projectId,
        title: "Task",
        startDate: "",
      });

      expect(result.success).toBe(true);

      if (result.success) {
        expect(result.data.startDate).toBeUndefined();
      }
    });

    it("treats null as no date", () => {
      const result = createTaskSchema.safeParse({
        projectId,
        title: "Task",
        endDate: null,
      });

      expect(result.success).toBe(true);

      if (result.success) {
        expect(result.data.endDate).toBeUndefined();
      }
    });

    it("rejects a string that is not a date", () => {
      const result = createTaskSchema.safeParse({
        projectId,
        title: "Task",
        startDate: "not-a-date",
      });

      expect(result.success).toBe(false);
    });
  });

  describe("date range", () => {
    it("accepts endDate later than startDate", () => {
      const result = createTaskSchema.safeParse({
        projectId,
        title: "Task",
        startDate: "2026-01-10",
        endDate: "2026-01-20",
      });

      expect(result.success).toBe(true);
    });

    it("accepts endDate equal to startDate", () => {
      const result = createTaskSchema.safeParse({
        projectId,
        title: "Task",
        startDate: "2026-01-10",
        endDate: "2026-01-10",
      });

      expect(result.success).toBe(true);
    });

    it("rejects endDate earlier than startDate", () => {
      const result = createTaskSchema.safeParse({
        projectId,
        title: "Task",
        startDate: "2026-01-20",
        endDate: "2026-01-10",
      });

      expect(result.success).toBe(false);
    });

    it("reports the range error on the endDate field", () => {
      const result = createTaskSchema.safeParse({
        projectId,
        title: "Task",
        startDate: "2026-01-20",
        endDate: "2026-01-10",
      });

      expect(result.success).toBe(false);

      if (!result.success) {
        expect(result.error.issues[0]?.path).toEqual(["endDate"]);
      }
    });

    it("accepts a task with only one of the two dates", () => {
      const result = createTaskSchema.safeParse({
        projectId,
        title: "Task",
        endDate: "2026-01-10",
      });

      expect(result.success).toBe(true);
    });
  });
});

describe("updateTaskSchema", () => {
  it("accepts an empty object", () => {
    const result = updateTaskSchema.safeParse({});

    expect(result.success).toBe(true);
  });

  it("accepts a single field", () => {
    const result = updateTaskSchema.safeParse({ status: "completed" });

    expect(result.success).toBe(true);
  });

  it("does not require projectId or title", () => {
    const result = updateTaskSchema.safeParse({ description: "New text" });

    expect(result.success).toBe(true);
  });

  it("still validates the fields that were provided", () => {
    const result = updateTaskSchema.safeParse({ title: "" });

    expect(result.success).toBe(false);
  });

  it("still checks the date range", () => {
    const result = updateTaskSchema.safeParse({
      startDate: "2026-01-20",
      endDate: "2026-01-10",
    });

    expect(result.success).toBe(false);
  });
});
