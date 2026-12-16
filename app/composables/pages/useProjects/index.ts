import { useProjectsStore } from "~/stores/projects";
import { useAuthStore } from "~/stores/auth";
import { useDebouncedFn } from "~/composables/useDebounce";
import {
  PROJECT_STATUSES,
  type ProjectStatus,
} from "~/constants/projectStatuses";

const DEFAULT_PAGE = 1;
const VALID_STATUSES = new Set<string>(Object.values(PROJECT_STATUSES));

export function useProjects() {
  const projectsStore = useProjectsStore();
  const authStore = useAuthStore();
  const route = useRoute();
  const router = useRouter();
  const toast = useToast();

  const isCreateProjectPopup = ref(false);
  const { isLoading: isProjectsLoading, run } = useLatestLoading();

  function getRouteState() {
    const rawPage = Number(route.query.page);
    const page =
      Number.isInteger(rawPage) && rawPage > 0 ? rawPage : DEFAULT_PAGE;
    const search =
      typeof route.query.search === "string" ? route.query.search : "";

    const rawStatuses = Array.isArray(route.query.status)
      ? route.query.status
      : route.query.status
        ? [route.query.status]
        : [];

    const statuses = [
      ...new Set(
        rawStatuses.filter(
          (status): status is ProjectStatus =>
            typeof status === "string" && VALID_STATUSES.has(status),
        ),
      ),
    ];

    return { page, search, statuses };
  }

  function applyRouteState(state = getRouteState()) {
    projectsStore.$patch({
      page: state.page,
      search: state.search,
      selectedStatus: state.statuses,
    });
  }

  function syncRouteState() {
    if (!authStore.isAuthenticated) return;

    void router.replace({
      query: {
        ...route.query,
        page:
          projectsStore.page === DEFAULT_PAGE
            ? undefined
            : String(projectsStore.page),
        search: projectsStore.search || undefined,
        status: projectsStore.selectedStatus.length
          ? projectsStore.selectedStatus
          : undefined,
      },
    });
  }

  applyRouteState();

  watch(
    () => [
      projectsStore.page,
      projectsStore.search,
      [...projectsStore.selectedStatus],
    ],
    syncRouteState,
  );

  watch(
    () => route.query,
    () => {
      const previous = JSON.stringify([
        projectsStore.page,
        projectsStore.search,
        projectsStore.selectedStatus,
      ]);

      const state = getRouteState();

      applyRouteState(state);

      if (
        previous !== JSON.stringify([state.page, state.search, state.statuses])
      ) {
        void load(state.page);
      }
    },
    { deep: true },
  );

  async function load(page?: number) {
    try {
      await run(() => projectsStore.loadProjects(page));
    } catch {
      toast.add({
        title: "Error",
        description: "Error loading projects",
        color: "error",
      });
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
    await callOnce("projects", () => load(projectsStore.page), {
      mode: "navigation",
    });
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
