import { useTaskStore } from "~/stores/task";
import { useProjectStore } from "~/stores/project";
import type { TaskStatus } from "~/constants/taskStatuses";
import { useToast } from "#imports";

export function useTask(taskId: Ref<string>) {
  const taskStore = useTaskStore();
  const projectStore = useProjectStore();
  const nuxtApp = useNuxtApp();
  const toast = useToast();

  const taskRomoveModal = ref(false);
  const isTaskRemoving = ref(false);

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
      if (taskStore.task) {
        await projectStore.loadProjectMembers(taskStore.task.projectId);
      }
    } catch {
      toast.add({
        title: "Error updating task status",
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
            projectStore.loadProjectById(taskStore.task!.projectId),
          );

          await nuxtApp.runWithContext(() =>
            projectStore.loadProjectMembers(taskStore.task!.projectId),
          );
          // await projectStore.loadProjectMembers(taskStore.task.projectId);
        }
      },
      { mode: "navigation" },
    );
  }

  async function reloadTask() {
    await taskStore.loadTaskById(taskId.value);
    await taskStore.loadTaskLogs(taskId.value)
    if (taskStore.task) {
      await projectStore.loadProjectMembers(taskStore.task!.projectId);

      // await projectStore.loadProjectMembers(taskStore.task.projectId);
    }
  }
  return {
    onFirstLoadTask,
    updateStatus,
    triggerTaskRemove,
    reloadTask,
    taskRomoveModal,
    isTaskRemoving,
  };
}
