//todo: refactor god-composable
import { useProjectStore } from "~/stores/project";
import type { BreadcrumbItem } from "@nuxt/ui";
import type { TaskStatus } from "~/constants/taskStatuses";

export function useProject(projectId: Ref<string>) {
  const projectStore = useProjectStore();
  const toast = useToast();
  const isMmeberUpdating = ref(false);
  const isMemberRemoving = ref(false);
  const isTaskUpdating = ref(false);
  const isTaskRemoving = ref(false);
  const isTaskEditModalOpen = ref(false);
  const isMmeberRemoveModalOpen = ref(false);
  const isTaskRemoveModalOpen = ref(false);
  const currentMemberId = ref("");
  const currentTaskId = ref("");

  async function onFirstLoadProject() {
    try {
      await callOnce(
        `project-${projectId.value}`,
        async () => {
          await projectStore.loadProjectById(projectId.value);
        },
        { mode: "navigation" },
      );
    } catch {
      toast.add({
        title: "Error",
        description: "Failed to load project",
        color: "error",
      });
    }
  }

  async function onLoadProjectMembers() {
    try {
      await callOnce(
        `project-members-${projectId.value}`,
        async () => {
          await projectStore.loadProjectMembers(projectId.value);
        },
        { mode: "navigation" },
      );
    } catch {
      toast.add({
        title: "Error",
        description: "Failed to load project members",
        color: "error",
      });
    }
  }

  async function onLoadProjectTasks() {
    await callOnce(
      `project-tasks-${projectId.value}`,
      async () => {
        try {
          await projectStore.loadProjectTasks(projectId.value);
        } catch (error) {
          toast.add({
            title: "Failed to refresh tasks",
            description: "Task was saved, but the list could not be refreshed",
            color: "error",
          });

          console.error("Failed to refresh tasks:", error);
        }
      },
      { mode: "navigation" },
    );
  }

  async function onUpdateMemberRole(data: {
    projectId: string;
    userId: string;
    role: string;
  }) {
    const { updateMemberRole } = useProjectMembersApi();

    isMmeberUpdating.value = true;

    try {
      await updateMemberRole(data.projectId, data.userId, data.role);
    } catch (error) {
      console.error("Error updating member role:", error);

      toast.add({
        title: "Error updating member role",
        color: "error",
      });

      return;
    } finally {
      isMmeberUpdating.value = false;
    }

    try {
      await projectStore.loadProjectMembers(projectId.value);
    } catch (error) {
      console.error("Error loading project members:", error);

      toast.add({
        title: "Failed to refresh project members",
        color: "warning",
      });
    }
  }

  async function onRemoveProjectMember() {
    const { deleteProjectMember } = useProjectMembersApi();

    isMemberRemoving.value = true;

    try {
      await deleteProjectMember(currentMemberId.value);
    } catch (error: any) {
      console.error("Error removing member:", error);

      toast.add({
        title: "Error removing member",
        description: error.statusMessage,
        color: "error",
      });

      return;
    } finally {
      isMemberRemoving.value = false;
    }

    currentMemberId.value = "";
    isMmeberRemoveModalOpen.value = false;

    try {
      await projectStore.loadProjectMembers(projectId.value);
    } catch (error) {
      console.error("Error loading project members:", error);

      toast.add({
        title: "Failed to refresh project members",
        color: "warning",
      });
    }
  }

  async function onUpdateTaskStatus(taskId: string, status: TaskStatus) {
    const { updateTask } = useTasksApi();

    isTaskUpdating.value = true;

    try {
      await updateTask(taskId, { status });
      await projectStore.loadProjectTasks(projectId.value);
    } catch {
      toast.add({
        title: "Error updating task status",
        color: "warning",
      });
    } finally {
      isTaskUpdating.value = false;
    }
  }

  async function onRemoveTask() {
    const { deleteTask } = useTasksApi();

    isTaskRemoving.value = true;

    try {
      await deleteTask(currentTaskId.value);
      await projectStore.loadProjectTasks(projectId.value);
    } catch (e: any) {
      console.error("Error romoving task", e);
      toast.add({
        title: "Error romoving task",
        description: e.statusMessage,
        color: "warning",
      });
    } finally {
      isTaskRemoving.value = false;
      currentTaskId.value = "";
      isTaskRemoveModalOpen.value = false;
    }
  }

  function getBreadcumbs(projectId: string): BreadcrumbItem[] {
    return [
      {
        label: "Projects",
        icon: "i-lucide-folder",
        to: "/projects",
      },
      {
        label: projectStore.project?.name,
        icon: "i-lucide-file-text",
        to: `/projects/${projectId}`,
      },
    ];
  }

  function triggerMemberRemove(id: string) {
    currentMemberId.value = id;
    isMmeberRemoveModalOpen.value = true;
  }

  function triggerTaskRemove(id: string) {
    currentTaskId.value = id;
    isTaskRemoveModalOpen.value = true;
  }

  function onEditTask(taskId: string) {
    projectStore.setTaskId(taskId);
    isTaskEditModalOpen.value = true;
  }

  async function reloadProjectTasks() {
    try {
      await projectStore.loadProjectTasks(projectId.value);
    } catch (error) {
      toast.add({
        title: "Failed to refresh tasks",
        description: "Task was saved, but the list could not be refreshed",
        color: "error",
      });

      console.error("Failed to refresh tasks:", error);
    }
  }

  async function reloadProject() {
    try {
      await projectStore.loadProjectById(projectId.value);
    } catch (error) {
      console.error("Failed to refresh project:", error);

      toast.add({
        title: "Failed to refresh project",
        description:
          "Changes were saved, but the project could not be refreshed.",
        color: "warning",
      });
    }
  }

  return {
    onFirstLoadProject,
    getBreadcumbs,
    onLoadProjectMembers,
    onLoadProjectTasks,
    onUpdateMemberRole,
    onRemoveProjectMember,
    onUpdateTaskStatus,
    onEditTask,
    triggerMemberRemove,
    triggerTaskRemove,
    reloadProjectTasks,
    isTaskEditModalOpen,
    isMmeberRemoveModalOpen,
    isMemberRemoving,
    isTaskRemoveModalOpen,
    onRemoveTask,
    isTaskRemoving,
    reloadProject,
  };
}
