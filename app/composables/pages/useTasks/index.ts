import { useTasksStore } from "~/stores/tasks";
import { useAuthStore } from "~/stores/auth";
import { useDebouncedFn } from "~/composables/useDebounce";
import { TASK_STATUSES, type TaskStatus } from "~/constants/taskStatuses";
import { TASK_SORT_FIELDS } from "~/constants/taskSort";
import type { TaskSort } from "~/composables/api/useTasksApi/types";

interface TaskSortOption {
  label: string;
  value: TaskSort;
}

const DEFAULT_PAGE = 1;
const DEFAULT_SORT = TASK_SORT_FIELDS.END_DATE;
const VALID_STATUSES = new Set<string>(Object.values(TASK_STATUSES));
const VALID_SORTS = new Set<string>(Object.values(TASK_SORT_FIELDS));

export function useTasks() {
  const tasksStore = useTasksStore();
  const authStore = useAuthStore();
  const route = useRoute();
  const router = useRouter();
  const toast = useToast();
  const { t } = useI18n();
  const isStatusSelectOpen = ref(false);
  const { isLoading: isTasksLoading, run } = useLatestLoading();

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
          (status): status is TaskStatus =>
            typeof status === "string" && VALID_STATUSES.has(status),
        ),
      ),
    ];

    const rawSort = route.query.sort;

    const sortBy =
      typeof rawSort === "string" && VALID_SORTS.has(rawSort)
        ? (rawSort as TaskSort)
        : DEFAULT_SORT;

    return { page, search, statuses, sortBy };
  }

  function applyRouteState(state = getRouteState()) {
    tasksStore.$patch({
      page: state.page,
      search: state.search,
      statuses: state.statuses,
      sortBy: state.sortBy,
    });
  }

  function syncRouteState() {
    if (!authStore.isAuthenticated) return;

    void router.replace({
      query: {
        ...route.query,
        page:
          tasksStore.page === DEFAULT_PAGE
            ? undefined
            : String(tasksStore.page),
        search: tasksStore.search || undefined,
        status: tasksStore.statuses.length ? tasksStore.statuses : undefined,
        sort:
          tasksStore.sortBy === DEFAULT_SORT ? undefined : tasksStore.sortBy,
      },
    });
  }

  applyRouteState();

  watch(
    () => [
      tasksStore.page,
      tasksStore.search,
      [...tasksStore.statuses],
      tasksStore.sortBy,
    ],
    syncRouteState,
  );

  watch(
    () => route.query,
    () => {
      const previous = JSON.stringify([
        tasksStore.page,
        tasksStore.search,
        tasksStore.statuses,
        tasksStore.sortBy,
      ]);

      const state = getRouteState();

      applyRouteState(state);

      if (
        previous !==
        JSON.stringify([state.page, state.search, state.statuses, state.sortBy])
      ) {
        void load(state.page);
      }
    },
    { deep: true },
  );

  async function load(page?: number) {
    try {
      await run(() => tasksStore.loadGroupedTasks(page));
    } catch {
      toast.add({
        title: t("tasks.page.toast.error"),
        description: t("tasks.page.toast.loadFailed"),
        color: "error",
      });
    }
  }

  const searchTasks = useDebouncedFn(() => load());

  function clearSearchInput() {
    tasksStore.resetSearch();
    load();
  }

  async function firstLoadGroupedTasks() {
    await callOnce("tasks", () => load(tasksStore.page), {
      mode: "navigation",
    });
  }

  function onStatusSelectOpenChange(isOpen: boolean) {
    if (isOpen) return;

    load();
  }

  function onSortSelectChange() {
    load();
  }

  const updateTasksPage = (page: number) => load(page);

  const tasksSortOptions = computed<TaskSortOption[]>(() => [
    {
      label: t("tasks.page.sort.endDate"),
      value: TASK_SORT_FIELDS.END_DATE,
    },
    {
      label: t("tasks.page.sort.status"),
      value: TASK_SORT_FIELDS.STATUS,
    },
    {
      label: t("tasks.page.sort.title"),
      value: TASK_SORT_FIELDS.TITLE,
    },
  ]);

  return {
    firstLoadGroupedTasks,
    searchTasks,
    clearSearchInput,
    isStatusSelectOpen,
    onStatusSelectOpenChange,
    tasksSortOptions,
    onSortSelectChange,
    updateTasksPage,
    isTasksLoading,
  };
}
