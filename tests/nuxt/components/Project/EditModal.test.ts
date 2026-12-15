import { defineComponent, reactive, ref } from "vue";
import { mount } from "@vue/test-utils";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ProjectModel } from "~/composables/api/useProjectsApi/types";
import EditModal from "~/components/Project/EditModal.vue";

const mocks = vi.hoisted(() => ({
  useProjectEdit: vi.fn(),
  projectStatuses: [
    { label: "Active", value: "active" },
    { label: "On hold", value: "on_hold" },
    { label: "Completed", value: "completed" },
    { label: "Cancelled", value: "cancelled" },
  ],
}));

vi.mock("~/composables/components/project/useProjectEdit", () => ({
  useProjectEdit: mocks.useProjectEdit,
}));

vi.mock("~/composables/useStatuses", () => ({
  useStatuses: () => ({
    getProjectStatuses: mocks.projectStatuses,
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
    description: String,
  },
  emits: ["update:open", "after:leave"],
  template: `
    <div
      class="modal-stub"
      :data-open="String(open)"
      :data-title="title"
      :data-description="description"
    >
      <slot />

      <div class="modal-body">
        <slot name="body" />
      </div>

      <button
        class="open-modal"
        @click="$emit('update:open', true)"
      >
        Open
      </button>

      <button
        class="close-modal"
        @click="$emit('update:open', false)"
      >
        Close
      </button>

      <button
        class="after-leave"
        @click="$emit('after:leave')"
      >
        After leave
      </button>
    </div>
  `,
});

const ProjectEditFormStub = defineComponent({
  props: {
    form: Object,
    schema: Object,
    projectStatuses: Array,
    projectImage: String,
    isImageRemoved: Boolean,
    isOpen: Boolean,
    isSaving: Boolean,
  },
  emits: ["saveProject", "closeModal", "removeImage"],
  template: `
    <div
      class="edit-form-stub"
      :data-open="String(isOpen)"
      :data-saving="String(isSaving)"
      :data-image-removed="String(isImageRemoved)"
    >
      <button
        class="save-project"
        @click="$emit('saveProject')"
      >
        Save
      </button>

      <button
        class="close-form"
        @click="$emit('closeModal')"
      >
        Cancel
      </button>

      <button
        class="remove-image"
        @click="$emit('removeImage')"
      >
        Remove image
      </button>
    </div>
  `,
});

describe("Project/EditModal", () => {
  const createProject = (
    overrides: Partial<ProjectModel> = {},
  ): ProjectModel => ({
    id: "project-1",
    name: "Workly",
    description: "Project management application",
    status: "active",
    createdAt: "2025-03-01T12:00:00.000Z",
    completionPercent: 65,
    tasksCount: 12,
    image: "/images/workly.png",
    updatedAt: "2025-03-05T12:00:00.000Z",
    ...overrides,
  });

  const createComposableState = () => ({
    isOpen: ref(false),
    isSaving: ref(false),
    isImageRemoved: ref(false),
    form: reactive({
      name: "Workly",
      description: "Project management application",
      status: "active",
      image: null,
    }),
    resetForm: vi.fn(),
    saveProject: vi.fn(),
    schema: {},
  });

  const mountComponent = (project = createProject()) => {
    const state = createComposableState();

    mocks.useProjectEdit.mockReturnValue(state);

    const wrapper = mount(EditModal, {
      props: {
        project,
      },
      slots: {
        trigger: '<button class="trigger-button">Edit project</button>',
      },
      global: {
        stubs: {
          UModal: UModalStub,
          ProjectEditForm: ProjectEditFormStub,
        },
      },
    });

    return { wrapper, state, project };
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders modal with translated title and description", () => {
    const { wrapper } = mountComponent();

    const modal = wrapper.find(".modal-stub");

    expect(modal.attributes("data-title")).toBe("project.edit.title");
    expect(modal.attributes("data-description")).toBe(
      "project.edit.description",
    );
  });

  it("renders trigger slot", () => {
    const { wrapper } = mountComponent();

    expect(wrapper.find(".trigger-button").text()).toBe("Edit project");
  });

  it("initializes modal as closed", () => {
    const { wrapper, state } = mountComponent();

    expect(state.isOpen.value).toBe(false);
    expect(wrapper.find(".modal-stub").attributes("data-open")).toBe(
      "false",
    );
  });

  it("passes project reference to useProjectEdit", () => {
    const project = createProject();

    mountComponent(project);

    const [projectRef] = mocks.useProjectEdit.mock.calls[0];

    expect(projectRef.value).toEqual(project);
  });

  it("keeps project reference reactive when project prop changes", async () => {
    const { wrapper } = mountComponent();

    const [projectRef] = mocks.useProjectEdit.mock.calls[0];

    const updatedProject = createProject({
      id: "project-2",
      name: "Updated project",
      image: "/images/updated.png",
    });

    await wrapper.setProps({
      project: updatedProject,
    });

    expect(projectRef.value).toEqual(updatedProject);
  });

  it("passes form and schema to ProjectEditForm", () => {
    const { wrapper, state } = mountComponent();

    const form = wrapper.findComponent(ProjectEditFormStub);

    expect(form.props("form")).toBe(state.form);
    expect(form.props("schema")).toBe(state.schema);
  });

  it("passes project statuses to ProjectEditForm", () => {
    const { wrapper } = mountComponent();

    const form = wrapper.findComponent(ProjectEditFormStub);

    expect(form.props("projectStatuses")).toEqual(
      mocks.projectStatuses,
    );
  });

  it("passes project image to ProjectEditForm", () => {
    const project = createProject();
    const { wrapper } = mountComponent(project);

    const form = wrapper.findComponent(ProjectEditFormStub);

    expect(form.props("projectImage")).toBe(project.image);
  });

  it("passes saving and modal states to ProjectEditForm", () => {
    const { wrapper, state } = mountComponent();

    state.isOpen.value = true;
    state.isSaving.value = true;

    return wrapper.vm.$nextTick().then(() => {
      const form = wrapper.findComponent(ProjectEditFormStub);

      expect(form.props("isOpen")).toBe(true);
      expect(form.props("isSaving")).toBe(true);
    });
  });

  it("opens modal when UModal updates open state", async () => {
    const { wrapper, state } = mountComponent();

    await wrapper.find(".open-modal").trigger("click");

    expect(state.isOpen.value).toBe(true);
    expect(wrapper.find(".modal-stub").attributes("data-open")).toBe(
      "true",
    );
  });

  it("closes modal when UModal updates open state", async () => {
    const { wrapper, state } = mountComponent();

    state.isOpen.value = true;

    await wrapper.vm.$nextTick();
    await wrapper.find(".close-modal").trigger("click");

    expect(state.isOpen.value).toBe(false);
  });

  it("calls resetForm after modal leaves", async () => {
    const { wrapper, state } = mountComponent();

    await wrapper.find(".after-leave").trigger("click");

    expect(state.resetForm).toHaveBeenCalledTimes(1);
  });

  it("calls saveProject when form emits saveProject", async () => {
    const { wrapper, state } = mountComponent();

    await wrapper.find(".save-project").trigger("click");

    expect(state.saveProject).toHaveBeenCalledTimes(1);
  });

  it("closes modal when form emits closeModal", async () => {
    const { wrapper, state } = mountComponent();

    state.isOpen.value = true;
    await wrapper.vm.$nextTick();

    await wrapper.find(".close-form").trigger("click");

    expect(state.isOpen.value).toBe(false);
  });

  it("marks image as removed when form emits removeImage", async () => {
    const { wrapper, state } = mountComponent();

    await wrapper.find(".remove-image").trigger("click");

    expect(state.isImageRemoved.value).toBe(true);

    expect(
      wrapper
        .find(".edit-form-stub")
        .attributes("data-image-removed"),
    ).toBe("true");
  });

  it("emits updated when useProjectEdit invokes onUpdated callback", () => {
    const { wrapper } = mountComponent();

    const [, callbacks] = mocks.useProjectEdit.mock.calls[0];

    callbacks.onUpdated();

    expect(wrapper.emitted("updated")).toHaveLength(1);
  });
});