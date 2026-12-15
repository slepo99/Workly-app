import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { useDashboardStore } from "~/stores/dashboard";
import { useRecentActivityCard } from "~/composables/components/dashboard/useRecentActivityCard";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";

const mocks = vi.hoisted(() => ({
  deleteTask: vi.fn(),
  toastAdd: vi.fn(),
  t: vi.fn((key: string) => key),
}));

mockNuxtImport("useTasksApi", () => {
  return () => ({
    deleteTask: mocks.deleteTask,
  });
});

mockNuxtImport("useToast", () => {
  return () => ({
    add: mocks.toastAdd,
  });
});

mockNuxtImport("useI18n", () => {
  return () => ({
    t: mocks.t,
  });
});

describe("useRecentActivityCard", () => {
  beforeEach(() => {
    setActivePinia(createPinia());

    mocks.deleteTask.mockReset();
    mocks.deleteTask.mockResolvedValue(undefined);

    mocks.toastAdd.mockReset();
    mocks.t.mockClear();
  });

  it("initializes with default state", () => {
    const {
      isTaskRemoving,
      isTaskRemoveModalOpen,
    } = useRecentActivityCard();

    expect(isTaskRemoving.value).toBe(false);
    expect(isTaskRemoveModalOpen.value).toBe(false);
  });

  it("opens the remove modal and saves the selected task ID", async () => {
    const { triggerTaskRemove, onRemoveTask, isTaskRemoveModalOpen } =
      useRecentActivityCard();

    triggerTaskRemove("task-1");

    expect(isTaskRemoveModalOpen.value).toBe(true);

    await onRemoveTask();

    expect(mocks.deleteTask).toHaveBeenCalledWith("task-1");
  });

  it("uses the latest selected task ID", async () => {
    const { triggerTaskRemove, onRemoveTask } = useRecentActivityCard();

    triggerTaskRemove("task-1");
    triggerTaskRemove("task-2");

    await onRemoveTask();

    expect(mocks.deleteTask).toHaveBeenCalledWith("task-2");
    expect(mocks.deleteTask).toHaveBeenCalledTimes(1);
  });

  it("deletes the task and reloads dashboard tasks", async () => {
    const dashboardStore = useDashboardStore();
    const calls: string[] = [];

    mocks.deleteTask.mockImplementation(async () => {
      calls.push("delete");
    });

    vi.spyOn(dashboardStore, "loadDashboardTasks").mockImplementation(
      async () => {
        calls.push("reload");
      },
    );

    const {
      triggerTaskRemove,
      onRemoveTask,
      isTaskRemoving,
      isTaskRemoveModalOpen,
    } = useRecentActivityCard();

    triggerTaskRemove("task-1");

    await onRemoveTask();

    expect(calls).toEqual(["delete", "reload"]);
    expect(dashboardStore.loadDashboardTasks).toHaveBeenCalledTimes(1);
    expect(isTaskRemoving.value).toBe(false);
    expect(isTaskRemoveModalOpen.value).toBe(false);
  });

  it("sets loading state while the task is being deleted", async () => {
    let resolveDelete!: () => void;

    mocks.deleteTask.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveDelete = resolve;
        }),
    );

    const { triggerTaskRemove, onRemoveTask, isTaskRemoving } =
      useRecentActivityCard();

    triggerTaskRemove("task-1");

    const request = onRemoveTask();

    expect(isTaskRemoving.value).toBe(true);

    resolveDelete();
    await request;

    expect(isTaskRemoving.value).toBe(false);
  });

  it("shows an error toast when task deletion fails", async () => {
    const error = new Error("Delete failed");
    const dashboardStore = useDashboardStore();
    const loadDashboardTasksSpy = vi.spyOn(
      dashboardStore,
      "loadDashboardTasks",
    );
    const consoleErrorSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});

    mocks.deleteTask.mockRejectedValue(error);

    const {
      triggerTaskRemove,
      onRemoveTask,
      isTaskRemoving,
      isTaskRemoveModalOpen,
    } = useRecentActivityCard();

    triggerTaskRemove("task-1");

    await onRemoveTask();

    expect(consoleErrorSpy).toHaveBeenCalledWith(
      "Error removing task",
      error,
    );

    expect(mocks.toastAdd).toHaveBeenCalledWith({
      title: "dashboard.taskActivity.removeError",
      description: "dashboard.taskActivity.removeErrorDescription",
      color: "warning",
    });

    expect(loadDashboardTasksSpy).not.toHaveBeenCalled();
    expect(isTaskRemoving.value).toBe(false);
    expect(isTaskRemoveModalOpen.value).toBe(false);

    consoleErrorSpy.mockRestore();
  });
});