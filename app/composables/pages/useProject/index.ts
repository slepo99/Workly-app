import { useProjectStore } from "~/stores/project";


export function useProject(projectId: Ref<string>) {
  const projectStore = useProjectStore();
  const toast = useToast();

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
    } catch (error) {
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
    reloadProject,
  };
}
