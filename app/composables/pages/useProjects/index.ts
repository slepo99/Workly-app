import { useProjectsStore } from "~/stores/projects";
import { useDebouncedFn } from "~/composables/useDebounce";


export function useProjects() {
  const projectsStore = useProjectsStore();
  const toast = useToast();

  const isCreateProjectPopup = ref(false);
  const { isLoading: isProjectsLoading, run } = useLatestLoading();

  async function load(page?: number) {
    isProjectsLoading.value = true
    try {
      await run(() => projectsStore.loadProjects(page));
    } catch {
      toast.add({
        title: "Error",
        description: "Error loading projects",
        color: "error",
      });
    } finally {
      isProjectsLoading.value = false
    }
  }

  const updateProjectsPage = (page: number) => load(page);

  const filterProjectsStatus = () => load();

  const searchProjects = useDebouncedFn(() => load());

  async function clearSearchInput() {
    projectsStore.resetSearch();
    await load();
  }

  async function firstLoadProjects() {
    await callOnce("projects", () => load(), { mode: "navigation" });
  }

  function triggerCreateProject() {
    isCreateProjectPopup.value = true;
  }

  return {
    searchProjects,
    updateProjectsPage,
    firstLoadProjects,
    filterProjectsStatus,
    clearSearchInput,
    triggerCreateProject,
    isCreateProjectPopup,
    isProjectsLoading,
  };
}