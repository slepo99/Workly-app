import { defineComponent, ref, nextTick } from "vue";
import { mount } from "@vue/test-utils";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AddMembersModal from "~/components/Project/AddMembersModal.vue";

const mocks = vi.hoisted(() => ({
  useProjectAddMembers: vi.fn(),
}));

vi.mock("~/composables/components/project/useProjectAddMembers", () => ({
  useProjectAddMembers: mocks.useProjectAddMembers,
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
      <button
        class="modal-trigger"
        @click="$emit('update:open', true)"
      >
        <slot />
      </button>

      <div class="modal-body">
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

const UListboxStub = defineComponent({
  props: {
    modelValue: {
      type: Array,
      default: () => [],
    },
    items: {
      type: Array,
      default: () => [],
    },
    loading: Boolean,
    valueKey: String,
    filterFields: Array,
    filter: Boolean,
    multiple: Boolean,
  },
  emits: ["update:modelValue"],
  template: `
    <div
      class="listbox-stub"
      :data-loading="String(loading)"
      :data-value-key="valueKey"
      :data-filter="String(filter)"
      :data-multiple="String(multiple)"
    >
      <button
        v-for="item in items"
        :key="item[valueKey]"
        class="user-option"
        @click="$emit('update:modelValue', [...modelValue, item[valueKey]])"
      >
        <slot name="item-label" :item="item" />
      </button>
    </div>
  `,
});

const UButtonStub = defineComponent({
  props: {
    label: String,
    icon: String,
    type: String,
    loading: Boolean,
    color: String,
    variant: String,
  },
  emits: ["click"],
  template: `
    <button
      class="button-stub"
      :type="type || 'button'"
      :data-label="label"
      :data-icon="icon"
      :data-loading="String(loading)"
      :data-color="color"
      :data-variant="variant"
      @click="$emit('click', $event)"
    >
      <slot>{{ label }}</slot>
    </button>
  `,
});

describe("Project/AddMembersModal", () => {
  const createComposableState = () => ({
    getUsersList: [
      {
        label: "John Doe",
        value: "user-1",
        email: "john@example.com",
        avatar: {
          src: "/avatars/john.png",
          alt: "John Doe",
        },
      },
      {
        label: "Jane Doe",
        value: "user-2",
        email: "jane@example.com",
        avatar: {
          src: "",
          alt: "Jane Doe",
        },
      },
    ],

    isLoading: ref(false),
    isOpen: ref(false),
    loadUsers: vi.fn(),
    isSaving: ref(false),
    selectedUsers: ref<string[]>([]),
    addMembersToProject: vi.fn(),
  });

  const mountComponent = (projectId = "project-1") => {
    const state = createComposableState();

    mocks.useProjectAddMembers.mockReturnValue(state);

    const wrapper = mount(AddMembersModal, {
      props: {
        projectId,
      },
      global: {
        stubs: {
          UModal: UModalStub,
          UListbox: UListboxStub,
          UButton: UButtonStub,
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
      "project.members.add.title",
    );
  });

  it("renders trigger button with correct label and icon", () => {
    const { wrapper } = mountComponent();

    const trigger = wrapper.find(".modal-trigger .button-stub");

    expect(trigger.text()).toBe("project.members.add.button");
    expect(trigger.attributes("data-icon")).toBe("i-lucide-plus");
  });

  it("passes project ID to useProjectAddMembers", () => {
    mountComponent("project-123");

    const projectIdRef = mocks.useProjectAddMembers.mock.calls[0][0];

    expect(projectIdRef.value).toBe("project-123");
  });

  it("keeps project ID reactive when prop changes", async () => {
    const { wrapper } = mountComponent("project-1");

    const projectIdRef = mocks.useProjectAddMembers.mock.calls[0][0];

    await wrapper.setProps({
      projectId: "project-2",
    });

    expect(projectIdRef.value).toBe("project-2");
  });

  it("renders modal closed by default", () => {
    const { wrapper, state } = mountComponent();

    expect(wrapper.find(".modal-stub").attributes("data-open")).toBe(
      "false",
    );

    expect(state.isOpen.value).toBe(false);
  });

  it("opens modal when trigger button is clicked", async () => {
    const { wrapper, state } = mountComponent();

    await wrapper.find(".modal-trigger").trigger("click");

    expect(state.isOpen.value).toBe(true);
    expect(wrapper.find(".modal-stub").attributes("data-open")).toBe(
      "true",
    );
  });

  it("calls loadUsers when modal is entered", async () => {
    const { wrapper, state } = mountComponent();

    await wrapper.find(".enter-button").trigger("click");

    expect(state.loadUsers).toHaveBeenCalledTimes(1);
  });

  it("passes users to UListbox", () => {
    const { wrapper, state } = mountComponent();

    const listbox = wrapper.findComponent(UListboxStub);

    expect(listbox.props("items")).toEqual(state.getUsersList);
    expect(listbox.props("valueKey")).toBe("value");
    expect(listbox.props("filterFields")).toEqual(["label", "email"]);
    expect(listbox.props("filter")).toBe(true);
    expect(listbox.props("multiple")).toBe(true);
  });

  it("renders user names and emails", () => {
    const { wrapper } = mountComponent();

    expect(wrapper.text()).toContain("John Doe");
    expect(wrapper.text()).toContain("john@example.com");
    expect(wrapper.text()).toContain("Jane Doe");
    expect(wrapper.text()).toContain("jane@example.com");
  });

  it("updates selected users when listbox selection changes", async () => {
    const { wrapper, state } = mountComponent();

    await wrapper.findAll(".user-option")[0].trigger("click");

    expect(state.selectedUsers.value).toEqual(["user-1"]);
  });

  it("passes loading state to UListbox", async () => {
    const { wrapper, state } = mountComponent();

    state.isLoading.value = true;
    await nextTick();

    expect(
      wrapper.find(".listbox-stub").attributes("data-loading"),
    ).toBe("true");
  });

  it("closes modal when cancel button is clicked", async () => {
    const { wrapper, state } = mountComponent();

    state.isOpen.value = true;
    await nextTick();

    const cancelButton = wrapper
      .findAll(".button-stub")
      .find((button) => button.text() === "project.members.add.cancel");

    expect(cancelButton).toBeDefined();

    await cancelButton!.trigger("click");

    expect(state.isOpen.value).toBe(false);
  });

  it("calls addMembersToProject when save button is clicked", async () => {
    const { wrapper, state } = mountComponent();

    const saveButton = wrapper
      .findAll(".button-stub")
      .find((button) => button.text() === "project.members.add.save");

    expect(saveButton).toBeDefined();

    await saveButton!.trigger("click");

    expect(state.addMembersToProject).toHaveBeenCalledTimes(1);
  });

  it("passes saving state to save button", async () => {
    const { wrapper, state } = mountComponent();

    state.isSaving.value = true;
    await nextTick();

    const saveButton = wrapper
      .findAll(".button-stub")
      .find((button) => button.text() === "project.members.add.save");

    expect(saveButton!.attributes("data-loading")).toBe("true");
  });
});