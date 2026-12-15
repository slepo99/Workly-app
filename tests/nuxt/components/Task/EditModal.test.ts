import { defineComponent, ref } from "vue";
import { mount } from "@vue/test-utils";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TasksModel } from "~/composables/api/useTasksApi/types";
import EditModal from "~/components/Task/EditModal.vue";

const mocks = vi.hoisted(() => ({
  useTaskEdit: vi.fn(),
  resetForm: vi.fn(),
  editTask: vi.fn(),
  useTaskStore: vi.fn(),
}));

mockNuxtImport("useI18n", () => {
  return () => ({
    t: (key: string) => key,
  });
});

vi.mock("~/composables/components/task/useTaskEdit", () => ({
  useTaskEdit: mocks.useTaskEdit,
}));

vi.mock("~/stores/task", () => ({
  useTaskStore: mocks.useTaskStore,
}));

vi.mock("~/composables/useStatuses", () => ({
  useStatuses: () => ({
    getTaskStatuses: [
      { label: "In progress", value: "in_progress" },
      { label: "Completed", value: "completed" },
    ],
  }),
}));

const UModalStub = defineComponent({
  props: {
    open: Boolean,
    title: String,
  },
  emits: ["update:open", "enter"],
  template: `
    <div
      class="modal-stub"
      :data-open="String(open)"
      :data-title="title"
    >
      <slot />
      <slot name="body" />
    </div>
  `,
});

const TaskCreateFormStub = defineComponent({
  props: {
    form: Object,
    schema: Object,
    selectStatusItems: Array,
    selectMembersItems: Array,
    isSaving: Boolean,
    submitLabel: String,
    taskDates: Object,
  },
  emits: ["createTask", "closeModal", "update:taskDates"],
  template: '<div class="task-create-form-stub" />',
});

describe("Task/EditModal", () => {
  const members = [
    { label: "John Doe", value: "user-1" },
    { label: "Jane Doe", value: "user-2" },
  ];

  const createTask = (): TasksModel =>
    ({
      id: "task-1",
      projectId: "project-1",
      title: "Implement dashboard",
      description: "Dashboard functionality",
      status: "in_progress",
      startDate: "2025-03-10",
      endDate: "2025-03-12",
      createdAt: "2025-03-01",
      updatedAt: "2025-03-05",
      assignees: [],
    }) as TasksModel;

  const mountComponent = (
    options: {
      task?: TasksModel | null;
      open?: boolean;
    } = {},
  ) =>
    mount(EditModal, {
      props: {
        task: options.task ?? null,
        open: options.open ?? false,
      },
      slots: {
        trigger: '<button class="trigger">Edit task</button>',
      },
      global: {
        stubs: {
          UModal: UModalStub,
          TaskCreateForm: TaskCreateFormStub,
        },
      },
    });

  beforeEach(() => {
    vi.clearAllMocks();

    mocks.useTaskStore.mockReturnValue({
      getMembersForSelect: members,
    });

    mocks.useTaskEdit.mockReturnValue({
      form: { title: "Test task" },
      isSaving: ref(false),
      resetForm: mocks.resetForm,
      editTask: mocks.editTask,
      taskDates: ref({
        start: "2025-03-10",
        end: "2025-03-12",
      }),
      schema: {},
    });
  });

  it("renders the modal with the edit title", () => {
    const wrapper = mountComponent();

    expect(wrapper.find(".modal-stub").attributes("data-title")).toBe(
      "tasks.form.edit",
    );
  });

  it("renders the trigger slot", () => {
    const wrapper = mountComponent();

    expect(wrapper.find(".trigger").text()).toBe("Edit task");
  });

  it("passes form data and select options to TaskCreateForm", () => {
    const wrapper = mountComponent();

    const form = wrapper.findComponent(TaskCreateFormStub);

    expect(form.exists()).toBe(true);
    expect(form.props("form")).toEqual({ title: "Test task" });
    expect(form.props("schema")).toEqual({});
    expect(form.props("selectStatusItems")).toEqual([
      { label: "In progress", value: "in_progress" },
      { label: "Completed", value: "completed" },
    ]);
    expect(form.props("selectMembersItems")).toBe(members);
    expect(form.props("submitLabel")).toBe("tasks.form.edit");
    expect(form.props("isSaving")).toBe(false);
  });

  it("passes task and open model to useTaskEdit", () => {
    const task = createTask();

    mountComponent({
      task,
      open: true,
    });

    expect(mocks.useTaskEdit).toHaveBeenCalledWith(
      expect.objectContaining({ value: task }),
      expect.objectContaining({ value: true }),
      expect.objectContaining({
        onUpdated: expect.any(Function),
      }),
    );
  });

  it("calls resetForm when the modal is entered", async () => {
    const wrapper = mountComponent();

    await wrapper.findComponent(UModalStub).vm.$emit("enter");

    expect(mocks.resetForm).toHaveBeenCalledOnce();
  });

  it("calls editTask when the form emits createTask", async () => {
    const wrapper = mountComponent();

    await wrapper
      .findComponent(TaskCreateFormStub)
      .vm.$emit("createTask");

    expect(mocks.editTask).toHaveBeenCalledOnce();
  });

  it("closes the modal when the form emits closeModal", async () => {
    const wrapper = mountComponent({
      open: true,
    });

    await wrapper
      .findComponent(TaskCreateFormStub)
      .vm.$emit("closeModal");

    expect(wrapper.emitted("update:open")).toEqual([[false]]);
  });

  it("updates the open model when UModal changes its open state", async () => {
    const wrapper = mountComponent({
      open: true,
    });

    await wrapper
      .findComponent(UModalStub)
      .vm.$emit("update:open", false);

    expect(wrapper.emitted("update:open")).toEqual([[false]]);
  });

  it("emits updated when useTaskEdit invokes onUpdated", () => {
    const wrapper = mountComponent();

    const callbacks = mocks.useTaskEdit.mock.calls[0][2];

    callbacks.onUpdated();

    expect(wrapper.emitted("updated")).toHaveLength(1);
  });
});