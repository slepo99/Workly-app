import type {
  TaskLogModel,
  TaskCommentModel,
} from "~/composables/api/useTasksApi/types";

export interface TaskActivityModel {
  id: string;
  user: TaskLogModel["user"] | TaskCommentModel["user"];
  messageKey: string;
  messageParams: Record<string, string>;
  createdAt: string;
}
