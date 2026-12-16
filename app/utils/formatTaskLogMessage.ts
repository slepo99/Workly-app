import type { TaskLogModel } from "~/composables/api/useTasksApi/types";

export function formatTaskLogMessage(log: TaskLogModel) {
  const { action, oldValue, newValue } = log;
  const values = { oldValue: oldValue ?? "", newValue: newValue ?? "" };

  switch (action) {
    case "assignee_added":
      return {
        messageKey: "tasks.detail.activity.assigneeAdded",
        messageParams: { assignee: newValue ?? "" },
      };

    case "assignee_removed":
      return {
        messageKey: "tasks.detail.activity.assigneeRemoved",
        messageParams: { assignee: oldValue ?? "" },
      };

    case "status":
      return {
        messageKey: "tasks.detail.activity.status",
        messageParams: values,
      };

    case "title":
      return {
        messageKey: "tasks.detail.activity.titleChanged",
        messageParams: values,
      };

    case "startDate":
      return {
        messageKey: "tasks.detail.activity.startDate",
        messageParams: {
          oldValue: oldValue ? formatDate(oldValue) : "",
          newValue: newValue ? formatDate(newValue) : "",
        },
      };

    case "endDate":
      return {
        messageKey: "tasks.detail.activity.endDate",
        messageParams: {
          oldValue: oldValue ? formatDate(oldValue) : "",
          newValue: newValue ? formatDate(newValue) : "",
        },
      };

    default:
      return {
        messageKey: "tasks.detail.activity.changed",
        messageParams: { ...values, field: action },
      };
  }
}
