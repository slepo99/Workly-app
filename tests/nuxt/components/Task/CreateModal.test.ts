import { defineComponent, reactive, ref } from "vue";
import { mount } from "@vue/test-utils";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ProjectModel } from "~/composables/api/useProjectsApi/types";
import type { ProjectMemberModel } from "~/composables/api/useProjectMembersApi/types";
import CreateModal from "~/components/Task/CreateModal.vue";

const mocks = vi.hoisted(() => ({
  useTaskCreate: vi.fn(),
  taskStatuses: [
    { label: "Pending", value: "pending" },
    { label: "In progress", value: "in_progress" },
    { label: "Completed", value: "completed" },
    { label: "Cancelled", value: "cancelled" },
  ],
}));

vi.mock("~/composables/components/task/useTaskCreate", () => ({
  useTaskCreate: mocks.useTaskCreate,
}));

vi.mock("~/composables/useStatuses", () => ({
  useStatuses: () => ({
    getTaskStatuses: mocks.taskStatuses,
  }),
}));

mockNuxtImport("useI18n", () => {
  return () => ({
    t: (key: string) => key,
  });
});

const UModalStub = defineComponent({
  props: {
    open: Boolean,
    title: String,
  },
  emits: ["update:open", "after:leave"],
  template: `
    <div
      class="modal-stub"
      :data-open="String(open)"
      :data-title="title"
    >
      <slot />

      <div class="modal-body">
        <slot name="body" />
      </div>

      <button
        class="close-button"
        @click="$emit('update:open', false)"
      >
        Close
      </button>

      <button
        class="after-leave-button"
        @click="$emit('after:leave')"
      >
        After leave
      </button>
    </div>
  `,
});

const TaskCreateFormStub = defineComponent({
  props: {
    form: Object,
    schema: Object,
    taskDates: Object,
    selectStatusItems: Array,
    selectMembersItems: Array,
    isSaving: Boolean,
  },
  emits: [
    "createTask",
    "closeModal",
    "update:taskDates",
  ],
  template: `
    <div class="create-form-stub">
      <button
        class="create-task-button"
        @click="$emit('createTask')"
      >
        Create
      </button>

      <button
        class="close-form-button"
        @click="$emit('closeModal')"
      >
        Cancel
      </button>

      <button
        class="update-dates-button"
        @click="$emit('update:taskDates', {
          start: '2025-03-15T09:00:00.000Z',
          end: '2025-03-17T17:00:00.000Z'
        })"
      >
        Update dates
      </button>
    </div>
  `,
});

describe("Task/CreateModal", () => {
  const project = {
    id: "project-1",
    name: "Workly",
  } as ProjectModel;

  const projectMembers = [
    {
      id: "member-1",
      projectId: "project-1",
      role: "worker",
    },
  ] as ProjectMemberModel[];

  const createComposableState = () => ({
    form: reactive({
      title: "",
      description: "",
      status: "in_progress",
      assigneeIds: [] as string[],
      startDate: "",
      endDate: "",
      projectId: "project-1",
    }),
    schema: {},
    memberItems: ref([
      {
        label: "John Doe",
        value: "user-1",
      },
    ]),
    isSaving: ref(false),
    taskDates: ref({
      start: "",
      end: "",
    }),
    resetForm: vi.fn(),
    createTask: vi.fn(),
  });

  const mountComponent = (options: {
    open?: boolean;
    project?: ProjectModel;
    projectMembers?: ProjectMemberModel[];
  } = {}) => {
    const state = createComposableState();

    mocks.useTaskCreate.mockReturnValue(state);

    const wrapper = mount(CreateModal, {
      props: {
        open: options.open ?? false,
        project: options.project ?? project,
        projectMembers: options.projectMembers ?? projectMembers,
      },
      slots: {
        trigger: '<button class="trigger-button">Create task</button>',
      },
      global: {
        stubs: {
          UModal: UModalStub,
          TaskCreateForm: TaskCreateFormStub,
        },
      },
    });

    return { wrapper, state };
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders modal with translated title", () => {
    const { wrapper } = mountComponent();

    expect(wrapper.find(".modal-stub").attributes("data-title")).toBe(
      "tasks.form.create",
    );
  });

  it("passes initial open state to UModal", () => {
    const closed = mountComponent({ open: false });
    const opened = mountComponent({ open: true });

    expect(closed.wrapper.find(".modal-stub").attributes("data-open")).toBe(
      "false",
    );

    expect(opened.wrapper.find(".modal-stub").attributes("data-open")).toBe(
      "true",
    );
  });

  it("renders trigger slot", () => {
    const { wrapper } = mountComponent();

    expect(wrapper.find(".trigger-button").text()).toBe("Create task");
  });

  it("passes project members and project refs to useTaskCreate", () => {
    mountComponent();

    const [membersRef, projectRef, openRef] =
      mocks.useTaskCreate.mock.calls[0];

    expect(membersRef.value).toEqual(projectMembers);
    expect(projectRef.value).toEqual(project);
    expect(openRef.value).toBe(false);
  });

  it("keeps project and project members reactive", async () => {
    const { wrapper } = mountComponent();

    const [membersRef, projectRef] = mocks.useTaskCreate.mock.calls[0];

    const updatedProject = {
      ...project,
      id: "project-2",
      name: "Updated project",
    } as ProjectModel;

    const updatedMembers = [
      ...projectMembers,
      {
        id: "member-2",
        projectId: "project-2",
        role: "worker",
      },
    ] as ProjectMemberModel[];

    await wrapper.setProps({
      project: updatedProject,
      projectMembers: updatedMembers,
    });

    expect(projectRef.value).toEqual(updatedProject);
    expect(membersRef.value).toEqual(updatedMembers);
  });

  it("renders TaskCreateForm inside modal body", () => {
    const { wrapper } = mountComponent({ open: true });

    expect(
      wrapper.find(".modal-body .create-form-stub").exists(),
    ).toBe(true);
  });

  it("passes form and schema to TaskCreateForm", () => {
    const { wrapper, state } = mountComponent({ open: true });

    const form = wrapper.findComponent(TaskCreateFormStub);

    expect(form.props("form")).toBe(state.form);
    expect(form.props("schema")).toBe(state.schema);
  });

  it("passes task statuses to TaskCreateForm", () => {
    const { wrapper } = mountComponent({ open: true });

    const form = wrapper.findComponent(TaskCreateFormStub);

    expect(form.props("selectStatusItems")).toEqual(
      mocks.taskStatuses,
    );
  });

  it("passes member items to TaskCreateForm", () => {
    const { wrapper, state } = mountComponent({ open: true });

    const form = wrapper.findComponent(TaskCreateFormStub);

    expect(form.props("selectMembersItems")).toEqual(
      state.memberItems.value,
    );
  });

  it("passes task dates to TaskCreateForm", () => {
    const { wrapper, state } = mountComponent({ open: true });

    const form = wrapper.findComponent(TaskCreateFormStub);

    expect(form.props("taskDates")).toEqual({
      start: "",
      end: "",
    });
  });

  it("passes saving state to TaskCreateForm", async () => {
    const { wrapper, state } = mountComponent({ open: true });

    state.isSaving.value = true;

    await wrapper.vm.$nextTick();

    expect(
      wrapper.findComponent(TaskCreateFormStub).props("isSaving"),
    ).toBe(true);
  });

  it("calls resetForm after modal leaves", async () => {
    const { wrapper, state } = mountComponent();

    await wrapper.find(".after-leave-button").trigger("click");

    expect(state.resetForm).toHaveBeenCalledTimes(1);
  });

  it("calls createTask when form emits createTask", async () => {
    const { wrapper, state } = mountComponent({ open: true });

    await wrapper.find(".create-task-button").trigger("click");

    expect(state.createTask).toHaveBeenCalledTimes(1);
  });

  it("closes modal when form emits closeModal", async () => {
    const { wrapper } = mountComponent({ open: true });

    await wrapper.find(".close-form-button").trigger("click");

    expect(wrapper.emitted("update:open")).toEqual([[false]]);
  });

  it("forwards modal open updates to the parent", async () => {
    const { wrapper } = mountComponent({ open: true });

    await wrapper.find(".close-button").trigger("click");

    expect(wrapper.emitted("update:open")).toEqual([[false]]);
  });

  it("updates task dates when form emits update:taskDates", async () => {
    const { wrapper, state } = mountComponent({ open: true });

    await wrapper.find(".update-dates-button").trigger("click");

    expect(state.taskDates.value).toEqual({
      start: "2025-03-15T09:00:00.000Z",
      end: "2025-03-17T17:00:00.000Z",
    });
  });

  it("emits updated when useTaskCreate invokes onUpdated callback", () => {
    const { wrapper } = mountComponent();

    const [, , , callbacks] = mocks.useTaskCreate.mock.calls[0];

    callbacks.onUpdated();

    expect(wrapper.emitted("updated")).toHaveLength(1);
  });
});