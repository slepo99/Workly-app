import { defineComponent } from "vue";
import { mount } from "@vue/test-utils";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CreateModal from "~/components/Projects/CreateModal.vue";

const mocks = vi.hoisted(() => ({
  resetForm: vi.fn(),
  saveProject: vi.fn(),
  isSaving: false,
  form: {
    name: "Workly",
    description: "Project management application",
    status: "active",
    image: null,
  },
  schema: {},
  projectStatuses: [
    { label: "Active", value: "active" },
    { label: "On hold", value: "on_hold" },
    { label: "Completed", value: "completed" },
    { label: "Cancelled", value: "cancelled" },
  ],
}));

vi.mock("~/composables/components/projects/useProjectCreate", () => ({
  useProjectCreate: () => ({
    resetForm: mocks.resetForm,
    saveProject: mocks.saveProject,
    isSaving: mocks.isSaving,
    form: mocks.form,
    schema: mocks.schema,
  }),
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
  },
  emits: ["update:open", "enter"],
  template: `
    <div
      class="modal-stub"
      :data-open="String(open)"
      :data-title="title"
    >
      <div class="trigger-slot">
        <slot />
      </div>

      <div class="body-slot">
        <slot name="body" />
      </div>

      <button
        class="enter-button"
        @click="$emit('enter')"
      >
        Enter
      </button>

      <button
        class="close-button"
        @click="$emit('update:open', false)"
      >
        Close
      </button>
    </div>
  `,
});

const ProjectsCreateFormStub = defineComponent({
  props: {
    form: Object,
    schema: Object,
    projectStatuses: Array,
    isOpen: Boolean,
    isSaving: Boolean,
  },
  emits: ["saveProject", "closeModal"],
  template: `
    <div
      class="create-form-stub"
      :data-open="String(isOpen)"
      :data-saving="String(isSaving)"
    >
      <button
        class="save-button"
        @click="$emit('saveProject')"
      >
        Save
      </button>

      <button
        class="cancel-button"
        @click="$emit('closeModal')"
      >
        Cancel
      </button>
    </div>
  `,
});

describe("Projects/CreateModal", () => {
  const mountComponent = (open = false) =>
    mount(CreateModal, {
      props: {
        open,
      },
      slots: {
        trigger: '<button class="trigger-button">Create project</button>',
      },
      global: {
        stubs: {
          UModal: UModalStub,
          ProjectsCreateForm: ProjectsCreateFormStub,
        },
      },
    });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders modal with translated title", () => {
    const wrapper = mountComponent();

    const modal = wrapper.find(".modal-stub");

    expect(modal.exists()).toBe(true);
    expect(modal.attributes("data-title")).toBe("projects.create.title");
  });

  it("passes initial open state to UModal", () => {
    const closedWrapper = mountComponent(false);
    const openWrapper = mountComponent(true);

    expect(
      closedWrapper.find(".modal-stub").attributes("data-open"),
    ).toBe("false");

    expect(
      openWrapper.find(".modal-stub").attributes("data-open"),
    ).toBe("true");
  });

  it("renders trigger slot", () => {
    const wrapper = mountComponent();

    expect(wrapper.find(".trigger-button").text()).toBe(
      "Create project",
    );
  });

  it("renders ProjectsCreateForm inside modal body", () => {
    const wrapper = mountComponent(true);

    expect(wrapper.find(".body-slot .create-form-stub").exists()).toBe(
      true,
    );
  });

  it("passes form data and schema to ProjectsCreateForm", () => {
    const wrapper = mountComponent(true);

    const form = wrapper.findComponent(ProjectsCreateFormStub);

    expect(form.props("form")).toBe(mocks.form);
    expect(form.props("schema")).toBe(mocks.schema);
  });

  it("passes project statuses to ProjectsCreateForm", () => {
    const wrapper = mountComponent(true);

    const form = wrapper.findComponent(ProjectsCreateFormStub);

    expect(form.props("projectStatuses")).toEqual(
      mocks.projectStatuses,
    );
  });

  it("passes open and saving states to ProjectsCreateForm", () => {
    const wrapper = mountComponent(true);

    const form = wrapper.findComponent(ProjectsCreateFormStub);

    expect(form.props("isOpen")).toBe(true);
    expect(form.props("isSaving")).toBe(false);
  });

  it("calls resetForm when modal is entered", async () => {
    const wrapper = mountComponent(true);

    await wrapper.find(".enter-button").trigger("click");

    expect(mocks.resetForm).toHaveBeenCalledTimes(1);
  });

  it("calls saveProject when form emits saveProject", async () => {
    const wrapper = mountComponent(true);

    await wrapper.find(".save-button").trigger("click");

    expect(mocks.saveProject).toHaveBeenCalledTimes(1);
  });

  it("closes modal when form emits closeModal", async () => {
    const wrapper = mountComponent(true);

    await wrapper.find(".cancel-button").trigger("click");

    expect(wrapper.emitted("update:open")).toEqual([[false]]);
  });

  it("forwards modal open updates to the parent", async () => {
    const wrapper = mountComponent(true);

    await wrapper.find(".close-button").trigger("click");

    expect(wrapper.emitted("update:open")).toEqual([[false]]);
  });
});