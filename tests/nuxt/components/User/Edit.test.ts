import { defineComponent, reactive, ref } from "vue";
import { mount } from "@vue/test-utils";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { UserModel } from "~/composables/api/useUsersApi/types";
import { ROLES } from "~/constants/roles";
import Edit from "~/components/User/Edit.vue";

const mocks = vi.hoisted(() => ({
  useUserEdit: vi.fn(),
}));

mockNuxtImport("useI18n", () => {
  return () => ({
    t: (key: string) => key,
  });
});

vi.mock("~/composables/components/user/useUserEdit", () => ({
  useUserEdit: mocks.useUserEdit,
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

      <div class="modal-body">
        <slot name="body" />
      </div>

      <button class="enter-button" @click="$emit('enter')">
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

const UserFormStub = defineComponent({
  props: {
    form: Object,
    schema: Object,
    user: Object,
    isImageRemoved: Boolean,
    isSaving: Boolean,
  },
  emits: ["removeImage", "closeModal", "editUser"],
  template: `
    <div
      class="user-form-stub"
      :data-image-removed="String(isImageRemoved)"
      :data-saving="String(isSaving)"
    >
      <button class="remove-image-button" @click="$emit('removeImage')">
        Remove image
      </button>

      <button class="close-form-button" @click="$emit('closeModal')">
        Cancel
      </button>

      <button class="edit-user-button" @click="$emit('editUser')">
        Save
      </button>
    </div>
  `,
});

describe("User/Edit", () => {
  const createUser = (
    overrides: Partial<UserModel> = {},
  ): UserModel => ({
    id: "user-1",
    name: "John Doe",
    email: "john@example.com",
    role: ROLES.WORKER,
    position: "Frontend Developer",
    avatar: "/avatars/john.png",
    createdAt: "2025-03-10T12:00:00.000Z",
    ...overrides,
  });

  const createComposableState = (user: UserModel) => ({
    isOpen: ref(false),
    resetForm: vi.fn(),
    form: reactive({
      name: user.name,
      email: user.email,
      avatar: null,
      position: user.position ?? "",
      role: user.role,
    }),
    schema: { title: "user-schema" },
    isImageRemoved: ref(false),
    removeImage: vi.fn(),
    isSaving: ref(false),
    saveUser: vi.fn(),
  });

  const mountComponent = (
    user = createUser(),
    options: {
      isOpen?: boolean;
      isSaving?: boolean;
      isImageRemoved?: boolean;
    } = {},
  ) => {
    const state = createComposableState(user);

    state.isOpen.value = options.isOpen ?? false;
    state.isSaving.value = options.isSaving ?? false;
    state.isImageRemoved.value = options.isImageRemoved ?? false;

    let composableArgs: any[] = [];

    mocks.useUserEdit.mockImplementation((...args: any[]) => {
      composableArgs = args;

      return state;
    });

    const wrapper = mount(Edit, {
      props: {
        user,
      },
      global: {
        stubs: {
          UModal: UModalStub,
          UserForm: UserFormStub,
        },
      },
    });

    return {
      wrapper,
      state,
      user,
      getComposableArgs: () => composableArgs,
    };
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders modal with translated title", () => {
    const { wrapper } = mountComponent();

    expect(wrapper.find(".modal-stub").attributes("data-title")).toBe(
      "users.detail.edit.title",
    );
  });

  it("passes initial open state to modal", () => {
    const closed = mountComponent(createUser(), {
      isOpen: false,
    });

    const opened = mountComponent(createUser(), {
      isOpen: true,
    });

    expect(
      closed.wrapper.find(".modal-stub").attributes("data-open"),
    ).toBe("false");

    expect(
      opened.wrapper.find(".modal-stub").attributes("data-open"),
    ).toBe("true");
  });

  it("passes user reference and updated callback to useUserEdit", () => {
    const user = createUser();
    const { getComposableArgs } = mountComponent(user);

    const [userRef, callbacks] = getComposableArgs();

    expect(userRef.value).toEqual(user);
    expect(callbacks.onUpdated).toEqual(expect.any(Function));
  });

  it("keeps user reference reactive when user prop changes", async () => {
    const { wrapper, getComposableArgs } = mountComponent();

    const updatedUser = createUser({
      id: "user-2",
      name: "Jane Doe",
      email: "jane@example.com",
    });

    await wrapper.setProps({
      user: updatedUser,
    });

    const [userRef] = getComposableArgs();

    expect(userRef.value).toEqual(updatedUser);
  });

  it("renders UserForm inside modal body", () => {
    const { wrapper } = mountComponent();

    expect(
      wrapper.find(".modal-body .user-form-stub").exists(),
    ).toBe(true);
  });

  it("passes user and form data to UserForm", () => {
    const user = createUser();
    const { wrapper, state } = mountComponent(user);

    const form = wrapper.findComponent(UserFormStub);

    expect(form.props("user")).toEqual(user);
    expect(form.props("form")).toBe(state.form);
    expect(form.props("schema")).toBe(state.schema);
  });

  it("passes image removed state to UserForm", () => {
    const { wrapper } = mountComponent(createUser(), {
      isImageRemoved: true,
    });

    expect(
      wrapper.findComponent(UserFormStub).props("isImageRemoved"),
    ).toBe(true);
  });

  it("passes saving state to UserForm", () => {
    const { wrapper } = mountComponent(createUser(), {
      isSaving: true,
    });

    expect(
      wrapper.findComponent(UserFormStub).props("isSaving"),
    ).toBe(true);
  });

  it("calls resetForm when modal is entered", async () => {
    const { wrapper, state } = mountComponent();

    await wrapper.find(".enter-button").trigger("click");

    expect(state.resetForm).toHaveBeenCalledOnce();
  });

  it("calls removeImage when UserForm emits removeImage", async () => {
    const { wrapper, state } = mountComponent();

    await wrapper
      .findComponent(UserFormStub)
      .vm.$emit("removeImage");

    expect(state.removeImage).toHaveBeenCalledOnce();
  });

  it("calls saveUser when UserForm emits editUser", async () => {
    const { wrapper, state } = mountComponent();

    await wrapper
      .findComponent(UserFormStub)
      .vm.$emit("editUser");

    expect(state.saveUser).toHaveBeenCalledOnce();
  });

  it("closes modal when UserForm emits closeModal", async () => {
    const { wrapper, state } = mountComponent(
      createUser(),
      { isOpen: true },
    );

    await wrapper
      .findComponent(UserFormStub)
      .vm.$emit("closeModal");

    expect(state.isOpen.value).toBe(false);
  });

  it("updates open state when modal emits update:open", async () => {
    const { wrapper, state } = mountComponent(
      createUser(),
      { isOpen: true },
    );

    await wrapper
      .findComponent(UModalStub)
      .vm.$emit("update:open", false);

    expect(state.isOpen.value).toBe(false);
  });

  it("emits updated when useUserEdit invokes onUpdated", () => {
    const { wrapper, getComposableArgs } = mountComponent();

    const [, callbacks] = getComposableArgs();

    callbacks.onUpdated();

    expect(wrapper.emitted("updated")).toHaveLength(1);
  });
});