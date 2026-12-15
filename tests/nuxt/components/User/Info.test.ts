import { computed, defineComponent, ref } from "vue";
import { mount } from "@vue/test-utils";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { UserModel } from "~/composables/api/useUsersApi/types";
import { ROLES } from "~/constants/roles";
import UserInfo from "~/components/User/Info.vue";

const mocks = vi.hoisted(() => ({
  isAdmin: true,
  authStore: {
    user: null as null | { id: string },
  },
  useUserInfo: vi.fn(),
  onRemoveUser: vi.fn(),
}));

mockNuxtImport("useI18n", () => {
  return () => ({
    t: (key: string) => key,
  });
});

mockNuxtImport("usePermissions", () => {
  return () => ({
    isAdmin: computed(() => mocks.isAdmin),
  });
});

vi.mock("~/stores/auth", () => ({
  useAuthStore: () => mocks.authStore,
}));

vi.mock("~/composables/components/user/useUserInfo", () => ({
  useUserInfo: mocks.useUserInfo,
}));

const UIAppImageStub = defineComponent({
  props: {
    src: String,
    alt: String,
  },
  template: `
    <span
      class="app-image-stub"
      :data-src="src"
      :data-alt="alt"
    />
  `,
});

const UButtonStub = defineComponent({
  props: {
    label: String,
    icon: String,
    color: String,
    variant: String,
    loading: Boolean,
    disabled: Boolean,
  },
  emits: ["click"],
  template: `
    <button
      class="button-stub"
      :data-icon="icon"
      :data-loading="String(loading)"
      :disabled="disabled"
      @click="$emit('click', $event)"
    >
      {{ label }}
      <slot />
    </button>
  `,
});

const UserEditStub = defineComponent({
  props: {
    user: Object,
  },
  emits: ["updated"],
  template: `
    <div class="user-edit-stub">
      <slot name="trigger" />
    </div>
  `,
});

const UDropdownMenuStub = defineComponent({
  props: {
    items: Array,
  },
  template: `
    <div class="dropdown-stub">
      <slot />
    </div>
  `,
});

const UModalStub = defineComponent({
  props: {
    open: Boolean,
    title: String,
    description: String,
    close: Boolean,
    dismissible: Boolean,
  },
  emits: ["update:open"],
  setup(_, { emit }) {
    const closeModal = () => {
      emit("update:open", false);
    };

    return {
      closeModal,
    };
  },
  template: `
    <div
      class="modal-stub"
      :data-open="String(open)"
      :data-title="title"
      :data-description="description"
      :data-close="String(close)"
      :data-dismissible="String(dismissible)"
    >
      <slot />

      <div class="modal-body">
        <slot name="body" :close="closeModal" />
      </div>
    </div>
  `,
});

describe("User/Info", () => {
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

  const mountComponent = (
    options: {
      user?: UserModel;
      authUserId?: string | null;
      isAdmin?: boolean;
      isRemoving?: boolean;
    } = {},
  ) => {
    const user = options.user ?? createUser();
    const isUserRemoveModalOpen = ref(false);
    const isUserRemoving = ref(options.isRemoving ?? false);

    mocks.isAdmin = options.isAdmin ?? true;

    mocks.authStore.user =
      options.authUserId === undefined
        ? { id: "admin-1" }
        : options.authUserId
          ? { id: options.authUserId }
          : null;

    let composableCallbacks: { onUpdated: () => void } | undefined;

    mocks.useUserInfo.mockImplementation(
      (_userRef: unknown, callbacks: { onUpdated: () => void }) => {
        composableCallbacks = callbacks;

        return {
          isUserRemoveModalOpen,
          isUserRemoving,
          onRemoveUser: mocks.onRemoveUser,
        };
      },
    );

    const wrapper = mount(UserInfo, {
      props: {
        user,
      },
      global: {
        stubs: {
          UIAppImage: UIAppImageStub,
          UButton: UButtonStub,
          UserEdit: UserEditStub,
          UDropdownMenu: UDropdownMenuStub,
          UModal: UModalStub,
        },
      },
    });

    return {
      wrapper,
      user,
      isUserRemoveModalOpen,
      isUserRemoving,
      getComposableCallbacks: () => composableCallbacks,
    };
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isAdmin = true;
    mocks.authStore.user = null;
  });

  it("renders user name", () => {
    const { wrapper } = mountComponent();

    expect(wrapper.text()).toContain("John Doe");
  });

  it("passes avatar data to UIAppImage", () => {
    const { wrapper } = mountComponent();

    const image = wrapper.findComponent(UIAppImageStub);

    expect(image.props("src")).toBe("/avatars/john.png");
    expect(image.props("alt")).toBe("John Doe");
  });

  it("passes user to UserEdit", () => {
    const user = createUser();
    const { wrapper } = mountComponent({ user });

    expect(
      wrapper.findComponent(UserEditStub).props("user"),
    ).toEqual(user);
  });

  it("renders edit action for admin", () => {
    const { wrapper } = mountComponent({
      isAdmin: true,
      authUserId: "admin-1",
    });

    expect(wrapper.findComponent(UserEditStub).exists()).toBe(true);
  });

  it("renders edit action for the user viewing their own profile", () => {
    const { wrapper } = mountComponent({
      isAdmin: false,
      authUserId: "user-1",
    });

    expect(wrapper.findComponent(UserEditStub).exists()).toBe(true);
  });

  it("hides edit action for another non-admin user", () => {
    const { wrapper } = mountComponent({
      isAdmin: false,
      authUserId: "user-2",
    });

    expect(wrapper.findComponent(UserEditStub).exists()).toBe(false);
  });

  it("hides edit action when there is no authenticated user", () => {
    const { wrapper } = mountComponent({
      isAdmin: false,
      authUserId: null,
    });

    expect(wrapper.findComponent(UserEditStub).exists()).toBe(false);
  });

  it("renders dropdown menu for admin", () => {
    const { wrapper } = mountComponent({
      isAdmin: true,
    });

    expect(wrapper.findComponent(UDropdownMenuStub).exists()).toBe(true);
  });

  it("hides dropdown menu for non-admin", () => {
    const { wrapper } = mountComponent({
      isAdmin: false,
    });

    expect(wrapper.findComponent(UDropdownMenuStub).exists()).toBe(false);
  });

  it("passes delete action to dropdown menu", () => {
    const { wrapper } = mountComponent();

    const items = wrapper.findComponent(UDropdownMenuStub).props("items") as any[][];

    expect(items[0][0].label).toBe("users.detail.actions.delete");
    expect(items[0][0].icon).toBe("i-lucide-trash-2");
    expect(items[0][0].color).toBe("error");
  });

  it("opens remove modal when dropdown delete action is selected", async () => {
    const { wrapper, isUserRemoveModalOpen } = mountComponent();

    const items = wrapper.findComponent(UDropdownMenuStub).props("items") as any[][];

    items[0][0].onSelect();

    await wrapper.vm.$nextTick();

    expect(isUserRemoveModalOpen.value).toBe(true);
    expect(wrapper.find(".modal-stub").attributes("data-open")).toBe("true");
  });

  it("renders remove modal with translated title and description", () => {
    const { wrapper } = mountComponent();

    const modal = wrapper.find(".modal-stub");

    expect(modal.attributes("data-title")).toBe("users.remove.title");
    expect(modal.attributes("data-description")).toBe(
      "users.remove.description",
    );
    expect(modal.attributes("data-close")).toBe("false");
  });

  it("sets modal dismissible when user is not being removed", () => {
    const { wrapper } = mountComponent({
      isRemoving: false,
    });

    expect(
      wrapper.find(".modal-stub").attributes("data-dismissible"),
    ).toBe("true");
  });

  it("disables modal dismissal while user is being removed", () => {
    const { wrapper } = mountComponent({
      isRemoving: true,
    });

    expect(
      wrapper.find(".modal-stub").attributes("data-dismissible"),
    ).toBe("false");
  });

  it("closes remove modal when cancel is clicked", async () => {
    const { wrapper, isUserRemoveModalOpen } = mountComponent();

    isUserRemoveModalOpen.value = true;
    await wrapper.vm.$nextTick();

    const cancelButton = wrapper
      .findAllComponents(UButtonStub)
      .find((button) => button.props("label") === "users.remove.cancel");

    expect(cancelButton).toBeDefined();

    await cancelButton!.trigger("click");

    expect(isUserRemoveModalOpen.value).toBe(false);
  });

  it("calls onRemoveUser when confirm is clicked", async () => {
    const { wrapper } = mountComponent();

    const confirmButton = wrapper
      .findAllComponents(UButtonStub)
      .find((button) => button.props("label") === "users.remove.confirm");

    expect(confirmButton).toBeDefined();

    await confirmButton!.trigger("click");

    expect(mocks.onRemoveUser).toHaveBeenCalledOnce();
  });

  it("passes removing state to confirm button", () => {
    const { wrapper } = mountComponent({
      isRemoving: true,
    });

    const confirmButton = wrapper
      .findAllComponents(UButtonStub)
      .find((button) => button.props("label") === "users.remove.confirm");

    expect(confirmButton).toBeDefined();
    expect(confirmButton!.props("loading")).toBe(true);
  });

  it("disables cancel button while user is being removed", () => {
    const { wrapper } = mountComponent({
      isRemoving: true,
    });

    const cancelButton = wrapper
      .findAllComponents(UButtonStub)
      .find((button) => button.props("label") === "users.remove.cancel");

    expect(cancelButton).toBeDefined();
    expect(cancelButton!.props("disabled")).toBe(true);
  });

  it("emits updated when UserEdit emits updated", async () => {
    const { wrapper } = mountComponent();

    await wrapper
      .findComponent(UserEditStub)
      .vm.$emit("updated");

    expect(wrapper.emitted("updated")).toHaveLength(1);
  });

  it("emits deleted when useUserInfo invokes onUpdated callback", () => {
    const { wrapper, getComposableCallbacks } = mountComponent();

    const callbacks = getComposableCallbacks();

    expect(callbacks).toBeDefined();

    callbacks!.onUpdated();

    expect(wrapper.emitted("deleted")).toHaveLength(1);
  });
});