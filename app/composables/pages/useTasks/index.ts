import { useTasksStore } from "~/stores/tasks";
import { useDebouncedFn } from "~/composables/useDebounce";
import { TASK_SORT_FIELDS } from "~/constants/taskSort";
import type { TaskSort } from "~/composables/api/useTasksApi/types";

interface TaskSortOption {
  label: string;
  value: TaskSort;
}

export function useTasks() {
  const tasksStore = useTasksStore();
  const toast = useToast();
  const isStatusSelectOpen = ref(false);
  const { isLoading: isTasksLoading, run } = useLatestLoading();

  async function load(page?: number) {
    try {
      await run(() => tasksStore.loadGroupedTasks(page));
    } catch {
      toast.add({
        title: "Error",
        description: "Error loading tasks",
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
    await callOnce("tasks", () => load(), { mode: "navigation" });
  }

  function onStatusSelectOpenChange(isOpen: boolean) {
    if (isOpen) return;
    load();
  }
  function onSortSelectChange() {
    load();
  }

  const updateTasksPage = (page: number) => load(page);

  const tasksSortOptions: TaskSortOption[] = [
    {
      label: "End date",
      value: TASK_SORT_FIELDS.END_DATE,
    },
    {
      label: "Status",
      value: TASK_SORT_FIELDS.STATUS,
    },
    {
      label: "Title",
      value: TASK_SORT_FIELDS.TITLE,
    },
  ];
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
