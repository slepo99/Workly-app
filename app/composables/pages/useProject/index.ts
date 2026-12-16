import { useProjectStore } from "~/stores/project";

export function useProject(projectId: Ref<string>) {
  const projectStore = useProjectStore();
  const router = useRouter();
  const toast = useToast();
  const { t } = useI18n();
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
        title: t("project.toast.error"),
        description: t("project.toast.loadFailed"),
        color: "error",
      });
    }
  }

  async function reloadProject() {
    try {
      await projectStore.loadProjectById(projectId.value);
    } catch {
      toast.add({
        title: t("project.toast.refreshFailed"),
        description: t("project.toast.refreshFailedDescription"),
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
        title: t("project.delete.failed"),
        description:
          error instanceof Error
            ? error.message
            : t("project.delete.failedDescription"),
        color: "error",
      });
      isProjectRemoving.value = false;

      return;
    }

    isProjectRemoving.value = false;
    isProjectDeleteModalOpen.value = false;
    toast.add({
      title: t("project.delete.success"),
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
