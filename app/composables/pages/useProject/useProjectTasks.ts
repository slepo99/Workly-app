import { useProjectStore } from "~/stores/project";
import type { TaskStatus } from "~/constants/taskStatuses";

export function useProjectTasks(projectId: Ref<string>) {
  const projectStore = useProjectStore();
  const toast = useToast();
  const { t } = useI18n();

  const { updateTask, deleteTask } = useTasksApi();

  const isTaskUpdating = ref(false);
  const isTaskRemoving = ref(false);

  const isTaskEditModalOpen = ref(false);
  const isTaskRemoveModalOpen = ref(false);

  const currentTaskId = ref("");

  async function onLoadProjectTasks() {
    try {
      await callOnce(
        `project-tasks-${projectId.value}`,
        async () => {
          await projectStore.loadProjectTasks(projectId.value);
        },
        { mode: "navigation" },
      );
    } catch (error) {
      console.error("Failed to load project tasks:", error);

      toast.add({
        title: t("project.tasks.toast.loadFailed"),
        color: "error",
      });
    }
  }

  async function reloadProjectTasks() {
    try {
      await projectStore.loadProjectTasks(projectId.value);
    } catch (error) {
      toast.add({
        title: t("project.tasks.toast.refreshFailed"),
        description: t("project.tasks.toast.refreshFailedDescription"),
        color: "error",
      });

      console.error("Failed to refresh tasks:", error);
    }
  }

  async function onUpdateTaskStatus(taskId: string, status: TaskStatus) {
    isTaskUpdating.value = true;

    try {
      try {
        await updateTask(taskId, { status });
      } catch (error) {
        console.error("Error updating task status:", error);

        toast.add({
          title: t("project.tasks.toast.updateStatusFailed"),
          color: "warning",
        });

        return;
      }

      await reloadProjectTasks();
    } finally {
      isTaskUpdating.value = false;
    }
  }

  async function onRemoveTask() {
    isTaskRemoving.value = true;

    try {
      try {
        await deleteTask(currentTaskId.value);
      } catch (error: unknown) {
        console.error("Error removing task:", error);

        toast.add({
          title: t("project.tasks.toast.removeFailed"),
          description: error instanceof Error ? error.message : undefined,
          color: "warning",
        });

        return;
      }

      isTaskRemoveModalOpen.value = false;
      currentTaskId.value = "";
      await reloadProjectTasks();
    } finally {
      isTaskRemoving.value = false;
    }
  }

  function triggerTaskRemove(id: string) {
    currentTaskId.value = id;
    isTaskRemoveModalOpen.value = true;
  }

  function onEditTask(taskId: string) {
    projectStore.setTaskId(taskId);
    isTaskEditModalOpen.value = true;
  }

  return {
    onLoadProjectTasks,
    reloadProjectTasks,
    onUpdateTaskStatus,
    onRemoveTask,
    triggerTaskRemove,
    onEditTask,
    isTaskUpdating,
    isTaskRemoving,
    isTaskEditModalOpen,
    isTaskRemoveModalOpen,
  };
}
