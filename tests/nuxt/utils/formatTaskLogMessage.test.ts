import { describe, it, expect } from "vitest";
import { formatTaskLogMessage } from "~/utils/formatTaskLogMessage";
import type { TaskLogModel } from "~/composables/api/useTasksApi/types";

function createLog(overrides: Partial<TaskLogModel> = {}): TaskLogModel {
  return {
    id: "log-1",
    action: "status",
    oldValue: null,
    newValue: null,
    createdAt: "2026-01-05T10:00:00",
    user: { id: "user-1", name: "Anna", avatar: null } as TaskLogModel["user"],
    ...overrides,
  };
}

describe("formatTaskLogMessage", () => {
  describe("assignees", () => {
    it("uses the new value as the assignee when one is added", () => {
      const result = formatTaskLogMessage(
        createLog({ action: "assignee_added", newValue: "Bob" }),
      );

      expect(result).toEqual({
        messageKey: "tasks.detail.activity.assigneeAdded",
        messageParams: { assignee: "Bob" },
      });
    });

    it("uses the old value as the assignee when one is removed", () => {
      const result = formatTaskLogMessage(
        createLog({ action: "assignee_removed", oldValue: "Bob" }),
      );

      expect(result).toEqual({
        messageKey: "tasks.detail.activity.assigneeRemoved",
        messageParams: { assignee: "Bob" },
      });
    });

    it("uses an empty string when the assignee is missing", () => {
      const result = formatTaskLogMessage(
        createLog({ action: "assignee_added", newValue: null }),
      );

      expect(result.messageParams).toEqual({ assignee: "" });
    });
  });

  describe("status and title", () => {
    it("passes old and new status", () => {
      const result = formatTaskLogMessage(
        createLog({
          action: "status",
          oldValue: "pending",
          newValue: "in_progress",
        }),
      );

      expect(result).toEqual({
        messageKey: "tasks.detail.activity.status",
        messageParams: { oldValue: "pending", newValue: "in_progress" },
      });
    });

    it("passes old and new title", () => {
      const result = formatTaskLogMessage(
        createLog({ action: "title", oldValue: "Old", newValue: "New" }),
      );

      expect(result).toEqual({
        messageKey: "tasks.detail.activity.titleChanged",
        messageParams: { oldValue: "Old", newValue: "New" },
      });
    });

    it("replaces missing values with empty strings", () => {
      const result = formatTaskLogMessage(
        createLog({ action: "status", oldValue: null, newValue: null }),
      );

      expect(result.messageParams).toEqual({ oldValue: "", newValue: "" });
    });
  });

  describe("dates", () => {
    const oldDate = new Date(2026, 0, 5, 12, 0).toISOString();
    const newDate = new Date(2026, 0, 20, 12, 0).toISOString();

    it("formats the old and new start date", () => {
      const result = formatTaskLogMessage(
        createLog({
          action: "startDate",
          oldValue: oldDate,
          newValue: newDate,
        }),
      );

      expect(result).toEqual({
        messageKey: "tasks.detail.activity.startDate",
        messageParams: { oldValue: "2026/01/05", newValue: "2026/01/20" },
      });
    });

    it("formats the old and new end date", () => {
      const result = formatTaskLogMessage(
        createLog({ action: "endDate", oldValue: oldDate, newValue: newDate }),
      );

      expect(result).toEqual({
        messageKey: "tasks.detail.activity.endDate",
        messageParams: { oldValue: "2026/01/05", newValue: "2026/01/20" },
      });
    });

    it("shows an empty string when the start date was not set before", () => {
      const result = formatTaskLogMessage(
        createLog({ action: "startDate", oldValue: null, newValue: newDate }),
      );

      expect(result.messageParams).toEqual({
        oldValue: "",
        newValue: "2026/01/20",
      });
    });

    it("shows an empty string when the end date was cleared", () => {
      const result = formatTaskLogMessage(
        createLog({ action: "endDate", oldValue: oldDate, newValue: null }),
      );

      expect(result.messageParams).toEqual({
        oldValue: "2026/01/05",
        newValue: "",
      });
    });
  });

  describe("unknown actions", () => {
    it("falls back to the generic message and names the field", () => {
      const result = formatTaskLogMessage(
        createLog({ action: "description", oldValue: "a", newValue: "b" }),
      );

      expect(result).toEqual({
        messageKey: "tasks.detail.activity.changed",
        messageParams: { oldValue: "a", newValue: "b", field: "description" },
      });
    });
  });
});
