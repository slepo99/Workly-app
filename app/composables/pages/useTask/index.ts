import { useTaskStore } from "~/stores/task";
import type { TaskStatus } from "~/constants/taskStatuses";
import { useToast } from "#imports";

export function useTask(taskId: Ref<string>) {
  const taskStore = useTaskStore();

  const nuxtApp = useNuxtApp();
  const toast = useToast();

  const taskRomoveModal = ref(false);
  const isTaskRemoving = ref(false);
  const isCommentPosting = ref(false);

  async function updateStatus(status: TaskStatus) {
    const { updateTask } = useTasksApi();
    try {
      await updateTask(taskId.value, { status });
    } catch {
      toast.add({
        title: "Error updating task status",
        color: "warning",
      });
      return;
    }

    try {
      await taskStore.loadTaskById(taskId.value);
      await taskStore.loadTaskLogs(taskId.value)
      // await Promise.all([
      //   taskStore.loadTaskLogs(taskId.value),
      //   ...(taskStore.task
      //     ? [taskStore.loadProjectMembers(taskStore.task.projectId)]
      //     : []),
      // ]);
    } catch {
      toast.add({
        title: "Task status updated",
        description: "Failed to refresh task data",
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
        title: "Error removing task",
        color: "warning",
      });
    } finally {
      isTaskRemoving.value = false;
    }
  }

  async function onFirstLoadTask() {
    await callOnce(
      `task-${taskId.value}`,
      async () => {
        //todo: implement try catch
        await Promise.all([
          taskStore.loadTaskById(taskId.value),
          taskStore.loadTaskComments(taskId.value),
          taskStore.loadTaskLogs(taskId.value),
        ]);

        // await taskStore.loadTaskById(taskId.value);
        // await taskStore.loadTaskComments(taskId.value)
        // await taskStore.loadTaskLogs(taskId.value)
        if (taskStore.task) {
          await nuxtApp.runWithContext(() =>
            taskStore.loadProjectById(taskStore.task!.projectId),
          );

          // await nuxtApp.runWithContext(() =>
          //   taskStore.loadProjectMembers(taskStore.task!.projectId),
          // );
          // await projectStore.loadProjectMembers(taskStore.task.projectId);
        }
      },
      { mode: "navigation" },
    );
  }

  async function reloadTask() {
    //todo: implement try catch
    await taskStore.loadTaskById(taskId.value);
    await taskStore.loadTaskLogs(taskId.value);
    // if (taskStore.task) {
    //   await taskStore.loadProjectMembers(taskStore.task!.projectId);

    //   // await projectStore.loadProjectMembers(taskStore.task.projectId);
    // }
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
          title: "Error refreshing logs",
          color: "warning",
        });
      }
    } catch (e) {
      toast.add({
        title: "Error posting comment",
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
