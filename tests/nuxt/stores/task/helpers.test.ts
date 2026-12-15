
import { describe, it, expect } from "vitest";
import { getTaskLogsWithComments } from "~/stores/task/helpers";
import type {
  TaskLogModel,
  TaskCommentModel,
} from "~/composables/api/useTasksApi/types";

function createLog(
  overrides: Partial<TaskLogModel> = {},
): TaskLogModel {
  return {
    id: "log-1",
    action: "status",
    oldValue: "pending",
    newValue: "in_progress",
    createdAt: "2026-01-05T10:00:00",
    user: {
      id: "user-1",
      name: "Anna",
      avatar: null,
    },
    ...overrides,
  };
}

function createComment(
  overrides: Partial<TaskCommentModel> = {},
): TaskCommentModel {
  return {
    id: "comment-1",
    content: "Looks good!",
    createdAt: "2026-01-05T11:00:00",
    user: {
      id: "user-2",
      name: "Max",
      avatar: null,
    },
    ...overrides,
  };
}

describe("getTaskLogsWithComments", () => {
  it("returns an empty array when there are no logs and comments", () => {
    expect(getTaskLogsWithComments([], [])).toEqual([]);
  });

  it("maps task logs to activity items", () => {
    const log = createLog();

    expect(getTaskLogsWithComments([log], [])).toEqual([
      {
        id: log.id,
        user: log.user,
        messageKey: "tasks.detail.activity.status",
        messageParams: {
          oldValue: "pending",
          newValue: "in_progress",
        },
        createdAt: log.createdAt,
      },
    ]);
  });

  it("maps comments to activity items", () => {
    const comment = createComment();

    expect(getTaskLogsWithComments([], [comment])).toEqual([
      {
        id: comment.id,
        user: comment.user,
        messageKey: "tasks.detail.activity.comment",
        messageParams: {
          content: "Looks good!",
        },
        createdAt: comment.createdAt,
      },
    ]);
  });

  it("merges logs and comments in chronological order", () => {
    const logs = [
      createLog({
        id: "log-late",
        createdAt: "2026-01-05T12:00:00",
      }),
      createLog({
        id: "log-early",
        createdAt: "2026-01-05T09:00:00",
      }),
    ];

    const comments = [
      createComment({
        id: "comment-middle",
        createdAt: "2026-01-05T10:00:00",
      }),
    ];

    const result = getTaskLogsWithComments(logs, comments);

    expect(result.map((item) => item.id)).toEqual([
      "log-early",
      "comment-middle",
      "log-late",
    ]);
  });

  it("does not mutate the original arrays", () => {
    const logs = [
      createLog({
        id: "log-late",
        createdAt: "2026-01-05T12:00:00",
      }),
      createLog({
        id: "log-early",
        createdAt: "2026-01-05T09:00:00",
      }),
    ];

    const comments = [
      createComment({
        id: "comment-1",
      }),
    ];

    const originalLogIds = logs.map((log) => log.id);
    const originalCommentIds = comments.map(
      (comment) => comment.id,
    );

    getTaskLogsWithComments(logs, comments);

    expect(logs.map((log) => log.id)).toEqual(originalLogIds);
    expect(comments.map((comment) => comment.id)).toEqual(
      originalCommentIds,
    );
  });
});
