
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ref } from "vue";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";

import { useTaskCreate } from "~/composables/components/task/useTaskCreate";

import { TASK_STATUSES } from "~/constants/taskStatuses";
import { ROLES } from "~/constants/roles";

import type { ProjectModel } from "~/composables/api/useProjectsApi/types";
import type { ProjectMemberModel } from "~/composables/api/useProjectMembersApi/types";

const mocks = vi.hoisted(() => ({
  useTasksApi: vi.fn(),
  useToast: vi.fn(),
  useI18n: vi.fn(),
  toastAdd: vi.fn(),
}));

mockNuxtImport("useTasksApi", () => mocks.useTasksApi);
mockNuxtImport("useToast", () => mocks.useToast);
mockNuxtImport("useI18n", () => mocks.useI18n);

function createProject(): ProjectModel {
  return {
    id: "project-1",
    name: "Workly",
    description: "Project management platform",
    status: "active",
    createdAt: "2026-01-01T10:00:00",
    updatedAt: "2026-01-05T10:00:00",
    completionPercent: 50,
    tasksCount: 10,
    image: "https://example.com/project.png",
  };
}

function createProjectMember(): ProjectMemberModel {
  return {
    id: "member-1",
    projectId: "project-1",
    role: "developer",
    createdAt: "2026-01-05T10:00:00",
    user: {
      id: "user-1",
      name: "Anna",
      email: "anna@example.com",
      role: ROLES.WORKER,
      position: "Developer",
      avatar: "https://example.com/avatar.png",
      createdAt: "2026-01-01T10:00:00",
    },
  };
}

describe("useTaskCreate", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mocks.useToast.mockReturnValue({
      add: mocks.toastAdd,
    });

    mocks.useI18n.mockReturnValue({
      t: (key: string) => key,
    });
  });

  function setup() {
    const projectMembers = ref<ProjectMemberModel[]>([
      createProjectMember(),
    ]);

    const project = ref(createProject());
    const isOpen = ref(true);

    const callbacks = {
      onUpdated: vi.fn(),
    };

    const composable = useTaskCreate(
      projectMembers,
      project,
      isOpen,
      callbacks,
    );

    return {
      ...composable,
      projectMembers,
      project,
      isOpen,
      callbacks,
    };
  }

  describe("initial state", () => {
    it("initializes form with default values", () => {
      const { form, isSaving } = setup();

      expect(form).toEqual({
        title: "",
        description: "",
        status: TASK_STATUSES.IN_PROGRESS,
        assigneeIds: [],
        startDate: "",
        endDate: "",
        projectId: "project-1",
      });

      expect(isSaving.value).toBe(false);
    });
  });

  describe("memberItems", () => {
    it("formats project members for select options", () => {
      const { memberItems } = setup();

      expect(memberItems.value).toEqual([
        {
          label: "Anna",
          value: "user-1",
          avatar: {
            src: "https://example.com/avatar.png",
            alt: "Anna",
          },
        },
      ]);
    });

    it("updates member options when project members change", () => {
      const { memberItems, projectMembers } = setup();

      projectMembers.value.push({
        ...createProjectMember(),
        id: "member-2",
        user: {
          ...createProjectMember().user,
          id: "user-2",
          name: "Max",
          avatar: null,
        },
      });

      expect(memberItems.value).toHaveLength(2);

      expect(memberItems.value[1]).toEqual({
        label: "Max",
        value: "user-2",
        avatar: undefined,
      });
    });
  });

  describe("resetForm", () => {
    it("resets form fields to their default values", () => {
      const { form, resetForm } = setup();

      form.title = "Implement authentication";
      form.description = "Task description";
      form.status = TASK_STATUSES.COMPLETED;
      form.assigneeIds = ["user-1"];
      form.startDate = "2026-01-05T10:00:00";
      form.endDate = "2026-01-10T10:00:00";

      resetForm();

      expect(form).toEqual({
        title: "",
        description: "",
        status: TASK_STATUSES.IN_PROGRESS,
        assigneeIds: [],
        startDate: "",
        endDate: "",
        projectId: "project-1",
      });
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
        start: "2026-01-05T10:00:00",
        end: "2026-01-10T10:00:00",
      };

      expect(form.startDate).toBe("2026-01-05T10:00:00");
      expect(form.endDate).toBe("2026-01-10T10:00:00");
    });
  });

  describe("schema", () => {
    it("validates required task fields", () => {
      const { form, schema } = setup();

      const invalidResult = schema.value.safeParse(form);

      expect(invalidResult.success).toBe(false);

      form.title = "Implement authentication";

      const validResult = schema.value.safeParse(form);

      expect(validResult.success).toBe(true);
    });
  });

  describe("createTask", () => {
    it("creates task, resets form and closes modal on success", async () => {
      const {
        form,
        isOpen,
        isSaving,
        createTask,
        callbacks,
      } = setup();

      form.title = "Implement authentication";
      form.description = "Authentication feature";
      form.assigneeIds = ["user-1"];
      form.startDate = "2026-01-05T10:00:00";
      form.endDate = "2026-01-10T10:00:00";

      let resolveRequest!: (value: unknown) => void;

      const postTask = vi.fn(
        () =>
          new Promise((resolve) => {
            resolveRequest = resolve;
          }),
      );

      mocks.useTasksApi.mockReturnValue({
        postTask,
      });

      const request = createTask();

      expect(isSaving.value).toBe(true);

      expect(postTask).toHaveBeenCalledWith(
        expect.objectContaining({
          title: "Implement authentication",
          description: "Authentication feature",
          status: TASK_STATUSES.IN_PROGRESS,
          assigneeIds: ["user-1"],
          projectId: "project-1",
        }),
      );

      resolveRequest({ id: "task-1" });

      await request;

      expect(form).toEqual({
        title: "",
        description: "",
        status: TASK_STATUSES.IN_PROGRESS,
        assigneeIds: [],
        startDate: "",
        endDate: "",
        projectId: "project-1",
      });

      expect(isOpen.value).toBe(false);
      expect(isSaving.value).toBe(false);

      expect(mocks.toastAdd).toHaveBeenCalledWith({
        title: "tasks.toast.created",
        description: "tasks.toast.createSuccess",
        color: "success",
      });

      expect(callbacks.onUpdated).toHaveBeenCalledOnce();
    });

    it("handles errors when task creation fails", async () => {
      const {
        form,
        isOpen,
        isSaving,
        createTask,
        callbacks,
      } = setup();

      const error = new Error("Failed to create task");

      form.title = "Implement authentication";

      const postTask = vi.fn().mockRejectedValue(error);

      mocks.useTasksApi.mockReturnValue({
        postTask,
      });

      const consoleError = vi
        .spyOn(console, "error")
        .mockImplementation(() => {});

      await createTask();

      expect(mocks.toastAdd).toHaveBeenCalledWith({
        title: "tasks.toast.createFailed",
        description: "tasks.toast.createFailedDescription",
        color: "error",
      });

      expect(form.title).toBe("Implement authentication");
      expect(isOpen.value).toBe(true);
      expect(isSaving.value).toBe(false);

      expect(callbacks.onUpdated).not.toHaveBeenCalled();

      expect(consoleError).toHaveBeenCalledWith(
        "Error creating task:",
        error,
      );

      consoleError.mockRestore();
    });
  });
});
