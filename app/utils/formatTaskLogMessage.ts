import type { TaskLogModel } from "~/composables/api/useTasksApi/types";

export function formatTaskLogMessage(log: TaskLogModel) {
  const { action, oldValue, newValue } = log;

  switch (action) {
    case "assignee_added":
      return `Added assignee ${newValue}`;

    case "assignee_removed":
      return `Removed assignee ${oldValue}`;

    case "status":
      return `Changed status from ${oldValue} to ${newValue}`;

    case "title":
      return `Changed title from "${oldValue}" to "${newValue}"`;

    case "startDate":
      return `Changed start date from ${oldValue ? formatDate(oldValue) : ""} to ${newValue ? formatDate(newValue) : ""}`;

    case "endDate":
      return `Changed end date from ${oldValue ? formatDate(oldValue) : ""} to ${newValue ? formatDate(newValue) : ""}`;

    default:
      return `Changed ${action} from ${oldValue} to ${newValue}`;
  }
}
