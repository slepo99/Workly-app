import { useTaskStore } from "~/stores/task";
import type { TaskStatus } from "~/constants/taskStatuses";
import { useToast } from "#imports";

export function useTask(taskId: Ref<string>) {
  const taskStore = useTaskStore();

  const nuxtApp = useNuxtApp();
  const toast = useToast();
  const { t } = useI18n();

  const taskRomoveModal = ref(false);
  const isTaskRemoving = ref(false);
  const isCommentPosting = ref(false);

  async function updateStatus(status: TaskStatus) {
    const { updateTask } = useTasksApi();

    try {
      await updateTask(taskId.value, { status });
    } catch {
      toast.add({
        title: t("tasks.detail.toast.updateStatusFailed"),
        color: "warning",
      });

      return;
    }

    try {
      await taskStore.loadTaskById(taskId.value);
      await taskStore.loadTaskLogs(taskId.value);
    } catch {
      toast.add({
        title: t("tasks.detail.toast.statusUpdated"),
        description: t("tasks.detail.toast.refreshFailed"),
        color: "warning",
      });
    }
  }

  async function triggerTaskRemove() {
    const { deleteTask } = useTasksApi();

    isTaskRemoving.value = true;

    try {
      await deleteTask(taskId.value);
      navigateTo("/tasks");
    } catch {
      toast.add({
        title: t("tasks.detail.toast.removeFailed"),
        color: "warning",
      });
    } finally {
      isTaskRemoving.value = false;
    }
  }

  async function onFirstLoadTask() {
    try {
      await callOnce(
        `task-${taskId.value}`,
        async () => {
          await Promise.all([
            taskStore.loadTaskById(taskId.value),
            taskStore.loadTaskComments(taskId.value),
            taskStore.loadTaskLogs(taskId.value),
          ]);

          if (taskStore.task) {
            await nuxtApp.runWithContext(() =>
              taskStore.loadProjectById(taskStore.task!.projectId),
            );
          }
        },
        { mode: "navigation" },
      );
    } catch {
      toast.add({
        title: t("tasks.detail.toast.loadFailed"),
        description: t("tasks.detail.toast.loadFailedDescription"),
        color: "error",
      });
    }
  }

  async function reloadTask() {
    try {
      await taskStore.loadTaskById(taskId.value);
      await taskStore.loadTaskLogs(taskId.value);
    } catch {
      toast.add({
        title: t("tasks.detail.toast.refreshFailedTitle"),
        description: t("tasks.detail.toast.refreshFailedDescription"),
        color: "warning",
      });
    }
  }

  async function sendComment(comment: string) {
    const { postTaskComment } = useTasksApi();

    isCommentPosting.value = true;

    try {
      await postTaskComment(taskId.value, comment);

      try {
        await taskStore.loadTaskComments(taskId.value);
      } catch {
        toast.add({
          title: t("tasks.detail.toast.refreshActivityFailed"),
          color: "warning",
        });
      }
    } catch {
      toast.add({
        title: t("tasks.detail.toast.postCommentFailed"),
        color: "warning",
      });
    } finally {
      isCommentPosting.value = false;
    }
  }

  return {
    onFirstLoadTask,
    updateStatus,
    triggerTaskRemove,
    reloadTask,
    sendComment,
    taskRomoveModal,
    isTaskRemoving,
    isCommentPosting,
  };
}
