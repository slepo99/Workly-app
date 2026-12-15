import { computed, defineComponent, reactive } from "vue";
import { mount } from "@vue/test-utils";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type {
  UserModel,
  UserUpdateFormModel,
} from "~/composables/api/useUsersApi/types";
import { ROLES } from "~/constants/roles";
import UserForm from "~/components/User/Form.vue";

const mocks = vi.hoisted(() => ({
  isAdmin: true,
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

const UFormStub = defineComponent({
  props: {
    state: Object,
    schema: Object,
  },
  emits: ["submit"],
  template: `
    <form class="form-stub" @submit.prevent="$emit('submit')">
      <slot />
    </form>
  `,
});

const UFormFieldStub = defineComponent({
  props: {
    label: String,
    name: String,
    required: Boolean,
  },
  template: `
    <div
      class="form-field-stub"
      :data-name="name"
      :data-required="String(required)"
    >
      <label>{{ label }}</label>
      <slot />
    </div>
  `,
});

const UInputStub = defineComponent({
  props: {
    modelValue: String,
    placeholder: String,
  },
  emits: ["update:modelValue"],
  template: `
    <input
      :value="modelValue"
      :placeholder="placeholder"
      @input="$emit('update:modelValue', $event.target.value)"
    />
  `,
});

const USelectStub = defineComponent({
  props: {
    modelValue: String,
    items: Array,
    disabled: Boolean,
    valueKey: String,
    labelKey: String,
  },
  emits: ["update:modelValue"],
  template: `
    <select
      :value="modelValue"
      :disabled="disabled"
      @change="$emit('update:modelValue', $event.target.value)"
    >
      <option
        v-for="item in items"
        :key="item[valueKey]"
        :value="item[valueKey]"
      >
        {{ item[labelKey] }}
      </option>
    </select>
  `,
});

const UFileUploadStub = defineComponent({
  props: {
    modelValue: Object,
    accept: String,
    icon: String,
    label: String,
    description: String,
  },
  emits: ["update:modelValue"],
  template: '<div class="file-upload-stub" />',
});

const UButtonStub = defineComponent({
  props: {
    type: String,
    icon: String,
    loading: Boolean,
    color: String,
    variant: String,
    size: String,
  },
  emits: ["click"],
  template: `
    <button
      class="button-stub"
      :type="type || 'button'"
      :data-icon="icon"
      :data-loading="String(loading)"
      v-bind="$attrs"
      @click="$emit('click', $event)"
    >
      <slot />
    </button>
  `,
});

describe("User/Form", () => {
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

  const createForm = (
    overrides: Partial<UserUpdateFormModel> = {},
  ): UserUpdateFormModel => ({
    name: "John Doe",
    email: "john@example.com",
    position: "Frontend Developer",
    role: ROLES.WORKER,
    avatar: null,
    ...overrides,
  });

  const mountComponent = (options: {
    user?: UserModel;
    form?: UserUpdateFormModel;
    isImageRemoved?: boolean;
    isSaving?: boolean;
  } = {}) => {
    const user = options.user ?? createUser();
    const form = reactive(options.form ?? createForm());
    const schema = {} as any;

    const wrapper = mount(UserForm, {
      props: {
        user,
        form,
        schema,
        isImageRemoved: options.isImageRemoved ?? false,
        isSaving: options.isSaving ?? false,
      },
      global: {
        stubs: {
          UForm: UFormStub,
          UFormField: UFormFieldStub,
          UInput: UInputStub,
          USelect: USelectStub,
          UFileUpload: UFileUploadStub,
          UButton: UButtonStub,
        },
      },
    });

    return {
      wrapper,
      user,
      form,
      schema,
    };
  };

  beforeEach(() => {
    mocks.isAdmin = true;
  });

  it("renders the form", () => {
    const { wrapper } = mountComponent();

    expect(wrapper.find(".form-stub").exists()).toBe(true);
  });

  it("passes form state and schema to UForm", () => {
    const { wrapper, form, schema } = mountComponent();

    const formComponent = wrapper.findComponent(UFormStub);

    expect(formComponent.props("state")).toBe(form);
    expect(formComponent.props("schema")).toBe(schema);
  });

  it("renders all expected fields", () => {
    const { wrapper } = mountComponent();

    expect(
      wrapper.findAll(".form-field-stub").map((field) =>
        field.attributes("data-name"),
      ),
    ).toEqual([
      "avatar",
      "name",
      "email",
      "position",
      "role",
    ]);
  });

  it("renders translated field labels", () => {
    const { wrapper } = mountComponent();

    expect(wrapper.text()).toContain("users.detail.form.avatar");
    expect(wrapper.text()).toContain("users.detail.form.name");
    expect(wrapper.text()).toContain("users.detail.form.email");
    expect(wrapper.text()).toContain("users.detail.form.position");
    expect(wrapper.text()).toContain("users.detail.form.role");
  });

  it("marks name, email, position and role as required", () => {
    const { wrapper } = mountComponent();

    const fields = wrapper.findAll(".form-field-stub");

    expect(fields[0].attributes("data-required")).toBe("false");
    expect(fields[1].attributes("data-required")).toBe("true");
    expect(fields[2].attributes("data-required")).toBe("true");
    expect(fields[3].attributes("data-required")).toBe("true");
    expect(fields[4].attributes("data-required")).toBe("true");
  });

  it("renders user avatar when available", () => {
    const { wrapper } = mountComponent();

    const image = wrapper.find("img");

    expect(image.exists()).toBe(true);
    expect(image.attributes("src")).toBe("/avatars/john.png");
    expect(image.attributes("alt")).toBe("John Doe");
  });

  it("renders file upload when user has no avatar", () => {
    const { wrapper } = mountComponent({
      user: createUser({
        avatar: null,
      }),
    });

    expect(wrapper.find("img").exists()).toBe(false);
    expect(wrapper.find(".file-upload-stub").exists()).toBe(true);
  });

  it("renders file upload when image was removed", () => {
    const { wrapper } = mountComponent({
      isImageRemoved: true,
    });

    expect(wrapper.find("img").exists()).toBe(false);
    expect(wrapper.find(".file-upload-stub").exists()).toBe(true);
  });

  it("renders remove avatar button when avatar exists", () => {
    const { wrapper } = mountComponent();

    expect(
      wrapper.find('[aria-label="users.detail.form.removeAvatar"]').exists(),
    ).toBe(true);
  });

  it("does not render remove avatar button when image was removed", () => {
    const { wrapper } = mountComponent({
      isImageRemoved: true,
    });

    expect(
      wrapper.find('[aria-label="users.detail.form.removeAvatar"]').exists(),
    ).toBe(false);
  });

  it("passes accepted image formats to file upload", () => {
    const { wrapper } = mountComponent({
      user: createUser({
        avatar: null,
      }),
    });

    const fileUpload = wrapper.findComponent(UFileUploadStub);

    expect(fileUpload.props("accept")).toBe(
      "image/png,image/jpeg,image/webp",
    );
    expect(fileUpload.props("icon")).toBe("i-lucide-user-round");
  });

  it("initializes text inputs with form values", () => {
    const { wrapper } = mountComponent();

    const inputs = wrapper.findAll("input");

    expect(inputs[0].element.value).toBe("John Doe");
    expect(inputs[1].element.value).toBe("john@example.com");
    expect(inputs[2].element.value).toBe("Frontend Developer");
  });

  it("updates name when input changes", async () => {
    const { wrapper, form } = mountComponent();

    await wrapper.findAll("input")[0].setValue("Jane Doe");

    expect(form.name).toBe("Jane Doe");
  });

  it("updates email when input changes", async () => {
    const { wrapper, form } = mountComponent();

    await wrapper.findAll("input")[1].setValue("jane@example.com");

    expect(form.email).toBe("jane@example.com");
  });

  it("updates position when input changes", async () => {
    const { wrapper, form } = mountComponent();

    await wrapper.findAll("input")[2].setValue("Backend Developer");

    expect(form.position).toBe("Backend Developer");
  });

  it("passes all available user roles to select", () => {
    const { wrapper } = mountComponent();

    const select = wrapper.findComponent(USelectStub);

    expect(select.props("items")).toEqual([
      {
        label: "users.roles.worker",
        value: ROLES.WORKER,
      },
      {
        label: "users.roles.admin",
        value: ROLES.ADMIN,
      },
      {
        label: "users.roles.manager",
        value: ROLES.MANAGER,
      },
      {
        label: "users.roles.superadmin",
        value: ROLES.SUPERADMIN,
      },
    ]);

    expect(select.props("valueKey")).toBe("value");
    expect(select.props("labelKey")).toBe("label");
  });

  it("enables role selection for admin", () => {
    mocks.isAdmin = true;

    const { wrapper } = mountComponent();

    expect(
      wrapper.findComponent(USelectStub).props("disabled"),
    ).toBe(false);
  });

  it("disables role selection for non-admin", () => {
    mocks.isAdmin = false;

    const { wrapper } = mountComponent();

    expect(
      wrapper.findComponent(USelectStub).props("disabled"),
    ).toBe(true);
  });

  it("updates role when select changes", async () => {
    const { wrapper, form } = mountComponent();

    await wrapper.find("select").setValue(ROLES.MANAGER);

    expect(form.role).toBe(ROLES.MANAGER);
  });

  it("emits removeImage when remove avatar button is clicked", async () => {
    const { wrapper } = mountComponent();

    await wrapper
      .find('[aria-label="users.detail.form.removeAvatar"]')
      .trigger("click");

    expect(wrapper.emitted("removeImage")).toHaveLength(1);
  });

  it("emits closeModal when cancel button is clicked", async () => {
    const { wrapper } = mountComponent();

    const cancelButton = wrapper
      .findAll(".button-stub")
      .find((button) => button.text() === "users.detail.form.cancel");

    expect(cancelButton).toBeDefined();

    await cancelButton!.trigger("click");

    expect(wrapper.emitted("closeModal")).toHaveLength(1);
  });

  it("emits editUser when form is submitted", async () => {
    const { wrapper } = mountComponent();

    await wrapper.find("form").trigger("submit");

    expect(wrapper.emitted("editUser")).toHaveLength(1);
  });

  it("passes saving state to submit button", () => {
    const { wrapper } = mountComponent({
      isSaving: true,
    });

    const submitButton = wrapper
      .findAll(".button-stub")
      .find((button) => button.attributes("type") === "submit");

    expect(submitButton).toBeDefined();
    expect(submitButton!.attributes("data-loading")).toBe("true");
  });

  it("uses save icon for submit button", () => {
    const { wrapper } = mountComponent();

    const submitButton = wrapper
      .findAll(".button-stub")
      .find((button) => button.attributes("type") === "submit");

    expect(submitButton!.attributes("data-icon")).toBe("i-lucide-save");
  });
});