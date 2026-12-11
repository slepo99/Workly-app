import type {
  TaskLogModel,
  TaskCommentModel,
} from "~/composables/api/useTasksApi/types";
import type { TaskActivityModel } from "../types";

export function getTaskLogsWithComments(
  logs: TaskLogModel[],
  comments: TaskCommentModel[],
) {
  const taskLogs: TaskActivityModel[] = [];

  for (let i = 0; i < logs.length; i++) {
    const log = logs[i];

    if (!log) continue;

    const item = {
      user: log.user,
      ...formatTaskLogMessage(log),
      createdAt: log.createdAt,
      id: log.id,
    };

    taskLogs.push(item);
  }

  for (let i = 0; i < comments.length; i++) {
    const comment = comments[i];

    if (!comment) continue;

    const item = {
      user: comment.user,
      messageKey: "tasks.detail.activity.comment",
      messageParams: { content: comment.content },
      createdAt: comment.createdAt,
      id: comment.id,
    };

    taskLogs.push(item);
  }

  return taskLogs.sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );
}
