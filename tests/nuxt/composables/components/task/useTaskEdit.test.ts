
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { ref } from "vue";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";

import { useTaskEdit } from "~/composables/components/task/useTaskEdit";
import { useTaskStore } from "~/stores/task";

import { TASK_STATUSES } from "~/constants/taskStatuses";
import { ROLES } from "~/constants/roles";

import type { TasksModel } from "~/composables/api/useTasksApi/types";
import type { ProjectMemberModel } from "~/composables/api/useProjectMembersApi/types";

const USER_1_ID = "550e8400-e29b-41d4-a716-446655440000";
const USER_2_ID = "550e8400-e29b-41d4-a716-446655440001";

const mocks = vi.hoisted(() => ({
  useTasksApi: vi.fn(),
  useProjectMembersApi: vi.fn(),
  useToast: vi.fn(),
  useI18n: vi.fn(),
  toastAdd: vi.fn(),
}));

mockNuxtImport("useTasksApi", () => mocks.useTasksApi);
mockNuxtImport("useProjectMembersApi", () => mocks.useProjectMembersApi);
mockNuxtImport("useToast", () => mocks.useToast);
mockNuxtImport("useI18n", () => mocks.useI18n);

function createTask(
  overrides: Partial<TasksModel> = {},
): TasksModel {
  return {
    id: "task-1",
    projectId: "project-1",
    title: "Original task",
    description: "Task description",
    status: TASK_STATUSES.PENDING,
    startDate: "2026-01-05T10:00:00",
    endDate: "2026-01-10T10:00:00",
    createdAt: "2026-01-01T10:00:00",
    updatedAt: "2026-01-05T10:00:00",
    assignees: [
      {
        id: USER_1_ID,
        name: "Anna",
        avatar: null,
      },
    ],
    ...overrides,
  };
}

function createProjectMember(
  userId = USER_1_ID,
  name = "Anna",
): ProjectMemberModel {
  return {
    id: `member-${userId}`,
    projectId: "project-1",
    role: "worker",
    createdAt: "2026-01-05T10:00:00",
    user: {
      id: userId,
      name,
      email: `${name.toLowerCase()}@example.com`,
      role: ROLES.WORKER,
      position: "Developer",
      avatar: null,
      createdAt: "2026-01-01T10:00:00",
    },
  };
}

describe("useTaskEdit", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();

    mocks.useToast.mockReturnValue({
      add: mocks.toastAdd,
    });

    mocks.useI18n.mockReturnValue({
      t: (key: string) => key,
    });
  });

  function setup(selectedTask: TasksModel | null = createTask()) {
    const task = ref(selectedTask);
    const isOpen = ref(true);
    const callbacks = {
      onUpdated: vi.fn(),
    };

    const taskStore = useTaskStore();

    const composable = useTaskEdit(
      task,
      isOpen,
      callbacks,
    );

    return {
      ...composable,
      task,
      isOpen,
      callbacks,
      taskStore,
    };
  }

  describe("initial state", () => {
    it("initializes form with default values", () => {
      const { form, isSaving } = setup();

      expect(form).toEqual({
        title: "",
        description: "",
        status: "in_progress",
        assigneeIds: [],
        startDate: "",
        endDate: "",
      });

      expect(isSaving.value).toBe(false);
    });
  });

  describe("schema", () => {
    it("validates required fields and assignee UUIDs", () => {
      const { form, schema } = setup();

      expect(schema.value.safeParse(form).success).toBe(false);

      form.title = "Updated task";

      form.assigneeIds = ["invalid-id"];

      expect(schema.value.safeParse(form).success).toBe(false);

      form.assigneeIds = [USER_1_ID];

      expect(schema.value.safeParse(form).success).toBe(true);
    });
  });

  describe("taskDates", () => {
    it("returns start and end dates from the form", () => {
      const { form, taskDates } = setup();

      form.startDate = "2026-01-05T10:00:00";
      form.endDate = "2026-01-10T10:00:00";

      expect(taskDates.value).toEqual({
        start: "2026-01-05T10:00:00",
        end: "2026-01-10T10:00:00",
      });
    });

    it("updates form dates through the computed setter", () => {
      const { form, taskDates } = setup();

      taskDates.value = {
        start: "2026-02-05T10:00:00",
        end: "2026-02-10T10:00:00",
      };

      expect(form.startDate).toBe("2026-02-05T10:00:00");
      expect(form.endDate).toBe("2026-02-10T10:00:00");
    });
  });

  describe("resetForm", () => {
    it("loads project members and fills the form", async () => {
      const selectedTask = createTask({
        assignees: [
          {
            id: USER_1_ID,
            name: "Anna",
            avatar: null,
          },
          {
            id: USER_2_ID,
            name: "Max",
            avatar: null,
          },
        ],
      });

      const {
        form,
        resetForm,
        taskStore,
      } = setup(selectedTask);

      const members = [
        createProjectMember(USER_1_ID, "Anna"),
      ];

      const getProjectMembersById = vi
        .fn()
        .mockResolvedValue(members);

      mocks.useProjectMembersApi.mockReturnValue({
        getProjectMembersById,
      });

      await resetForm();

      expect(getProjectMembersById).toHaveBeenCalledWith(
        "project-1",
      );

      expect(taskStore.projectMembers).toEqual(members);

      expect(form).toEqual({
        title: "Original task",
        description: "Task description",
        status: TASK_STATUSES.PENDING,
        assigneeIds: [USER_1_ID],
        startDate: "2026-01-05T10:00:00",
        endDate: "2026-01-10T10:00:00",
      });
    });

    it("does nothing when there is no selected task", async () => {
      const { resetForm } = setup(null);

      await resetForm();

      expect(mocks.useProjectMembersApi).not.toHaveBeenCalled();
    });

    it("shows an error toast when loading project members fails", async () => {
      const { form, resetForm } = setup();

      const getProjectMembersById = vi
        .fn()
        .mockRejectedValue(new Error("Failed to load members"));

      mocks.useProjectMembersApi.mockReturnValue({
        getProjectMembersById,
      });

      await resetForm();

      expect(mocks.toastAdd).toHaveBeenCalledWith({
        title: "project.members.toast.loadFailed",
        description: "tasks.toast.loadMembersFailed",
        color: "error",
      });

      expect(form.title).toBe("Original task");
      expect(form.status).toBe(TASK_STATUSES.PENDING);
    });
  });

  describe("editTask", () => {
    it("sends only changed fields and updates the task successfully", async () => {
      const {
        form,
        isOpen,
        isSaving,
        editTask,
        callbacks,
      } = setup();

      form.title = "Updated task";
      form.description = "Task description";
      form.status = TASK_STATUSES.IN_PROGRESS;
      form.assigneeIds = [USER_2_ID];
      form.startDate = "2026-01-05T10:00:00";
      form.endDate = "2026-01-15T10:00:00";

      const updateTask = vi.fn().mockResolvedValue(undefined);

      mocks.useTasksApi.mockReturnValue({
        updateTask,
      });

      await editTask();

      expect(updateTask).toHaveBeenCalledWith(
        "task-1",
        {
          title: "Updated task",
          status: TASK_STATUSES.IN_PROGRESS,
          assigneeIds: [USER_2_ID],
          endDate: "2026-01-15T10:00:00",
        },
      );

      expect(isOpen.value).toBe(false);
      expect(isSaving.value).toBe(false);

      expect(mocks.toastAdd).toHaveBeenCalledWith({
        title: "tasks.toast.updated",
        description: "tasks.toast.updateSuccess",
        color: "success",
      });

      expect(callbacks.onUpdated).toHaveBeenCalledOnce();
    });

    it("closes the modal without an API request when nothing changed", async () => {
      const {
        form,
        isOpen,
        editTask,
        callbacks,
      } = setup();

      form.title = "Original task";
      form.description = "Task description";
      form.status = TASK_STATUSES.PENDING;
      form.assigneeIds = [USER_1_ID];
      form.startDate = "2026-01-05T10:00:00";
      form.endDate = "2026-01-10T10:00:00";

      const updateTask = vi.fn();

      mocks.useTasksApi.mockReturnValue({
        updateTask,
      });

      await editTask();

      expect(updateTask).not.toHaveBeenCalled();
      expect(isOpen.value).toBe(false);
      expect(callbacks.onUpdated).not.toHaveBeenCalled();
    });

    it("does nothing when there is no selected task", async () => {
      const {
        isOpen,
        editTask,
      } = setup(null);

      const updateTask = vi.fn();

      mocks.useTasksApi.mockReturnValue({
        updateTask,
      });

      await editTask();

      expect(updateTask).not.toHaveBeenCalled();
      expect(isOpen.value).toBe(true);
    });

    it("handles API errors without closing the modal", async () => {
      const {
        form,
        isOpen,
        isSaving,
        editTask,
        callbacks,
      } = setup();

      const error = new Error("Failed to update task");

      form.title = "Updated task";

      const updateTask = vi.fn().mockRejectedValue(error);

      mocks.useTasksApi.mockReturnValue({
        updateTask,
      });

      const consoleError = vi
        .spyOn(console, "error")
        .mockImplementation(() => {});

      await editTask();

      expect(updateTask).toHaveBeenCalledOnce();

      expect(mocks.toastAdd).toHaveBeenCalledWith({
        title: "tasks.toast.updateFailed",
        description: "tasks.toast.updateFailedDescription",
        color: "error",
      });

      expect(consoleError).toHaveBeenCalledWith(
        "Error updating task:",
        error,
      );

      expect(isOpen.value).toBe(true);
      expect(isSaving.value).toBe(false);
      expect(callbacks.onUpdated).not.toHaveBeenCalled();

      consoleError.mockRestore();
    });

    it("prevents duplicate requests while saving", async () => {
      const {
        form,
        isSaving,
        editTask,
      } = setup();

      form.title = "Updated task";

      let resolveRequest!: () => void;

      const updateTask = vi.fn(
        () =>
          new Promise<void>((resolve) => {
            resolveRequest = resolve;
          }),
      );

      mocks.useTasksApi.mockReturnValue({
        updateTask,
      });

      const request = editTask();

      expect(isSaving.value).toBe(true);

      await editTask();

      expect(updateTask).toHaveBeenCalledOnce();

      resolveRequest();

      await request;

      expect(isSaving.value).toBe(false);
    });
  });
});
