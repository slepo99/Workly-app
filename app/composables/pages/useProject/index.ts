import { useProjectStore } from "~/stores/project";

export function useProject(projectId: Ref<string>) {
  const projectStore = useProjectStore();
  const router = useRouter();
  const toast = useToast();
  const isProjectDeleteModalOpen = ref(false);
  const isProjectRemoving = ref(false);

  async function onFirstLoadProject() {
    try {
      await callOnce(
        `project-${projectId.value}`,
        async () => {
          await projectStore.loadProjectById(projectId.value);
        },
        { mode: "navigation" },
      );
    } catch (error) {
      console.error("Failed to load project:", error);

      toast.add({
        title: "Error",
        description: "Failed to load project",
        color: "error",
      });
    }
  }

  async function reloadProject() {
    try {
      await projectStore.loadProjectById(projectId.value);
    } catch {
      toast.add({
        title: "Failed to refresh project",
        description:
          "Changes were saved, but the project could not be refreshed.",
        color: "warning",
      });
    }
  }

  async function onDeleteProject() {
    isProjectRemoving.value = true;

    try {
      const { deleteProject } = useProjectsApi();

      await deleteProject(projectId.value);
    } catch (error) {
      toast.add({
        title: "Failed to delete project",
        description:
          error instanceof Error ? error.message : "Please try again.",
        color: "error",
      });
      isProjectRemoving.value = false;

      return;
    }

    isProjectRemoving.value = false;
    isProjectDeleteModalOpen.value = false;
    toast.add({
      title: "Project deleted",
      color: "success",
    });
    await router.push("/projects");
  }

  return {
    onFirstLoadProject,
    reloadProject,
    onDeleteProject,
    isProjectDeleteModalOpen,
    isProjectRemoving,
  };
}
