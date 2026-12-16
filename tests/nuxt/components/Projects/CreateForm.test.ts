import { defineComponent, reactive, toRaw } from "vue";
import { mount } from "@vue/test-utils";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { describe, expect, it, vi } from "vitest";
import type { EditProjectFormModel } from "~/composables/components/project/useProjectEdit";
import CreateForm from "~/components/Projects/CreateForm.vue";

const mocks = vi.hoisted(() => ({
  t: vi.fn((key: string) => key),
}));

mockNuxtImport("useI18n", () => {
  return () => ({
    t: mocks.t,
  });
});

const UFormStub = defineComponent({
  props: {
    state: Object,
    schema: Object,
  },
  emits: ["submit"],
  template: `
    <form
      class="form-stub"
      @submit.prevent="$emit('submit', $event)"
    >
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
      class="input-stub"
      :value="modelValue"
      :placeholder="placeholder"
      @input="$emit('update:modelValue', $event.target.value)"
    />
  `,
});

const UTextareaStub = defineComponent({
  props: {
    modelValue: String,
    placeholder: String,
    autoresize: Boolean,
  },
  emits: ["update:modelValue"],
  template: `
    <textarea
      class="textarea-stub"
      :value="modelValue"
      :placeholder="placeholder"
      :data-autoresize="String(autoresize)"
      @input="$emit('update:modelValue', $event.target.value)"
    />
  `,
});

const USelectStub = defineComponent({
  props: {
    modelValue: String,
    items: {
      type: Array,
      default: () => [],
    },
    valueKey: String,
    labelKey: String,
  },
  emits: ["update:modelValue"],
  template: `
    <select
      class="select-stub"
      :value="modelValue"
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
  template: `
    <div
      class="file-upload-stub"
      :data-accept="accept"
      :data-icon="icon"
    >
      <span>{{ label }}</span>
      <span>{{ description }}</span>
    </div>
  `,
});

const UButtonStub = defineComponent({
  props: {
    type: String,
    icon: String,
    loading: Boolean,
    color: String,
    variant: String,
  },
  emits: ["click"],
  template: `
    <button
      class="button-stub"
      :type="type || 'button'"
      :data-icon="icon"
      :data-loading="String(loading)"
      :data-color="color"
      :data-variant="variant"
      @click="$emit('click', $event)"
    >
      <slot />
    </button>
  `,
});

describe("Projects/CreateForm", () => {
  const createForm = (): EditProjectFormModel => ({
    name: "Workly",
    description: "Project management application",
    status: "active",
    image: null,
  });

  const projectStatuses = [
    { label: "Active", value: "active" },
    { label: "On hold", value: "on_hold" },
    { label: "Completed", value: "completed" },
    { label: "Cancelled", value: "cancelled" },
  ];

  const mountComponent = (
    options: {
      form?: EditProjectFormModel;
      isOpen?: boolean;
      isSaving?: boolean;
    } = {},
  ) => {
    const form = reactive(options.form ?? createForm());

    const wrapper = mount(CreateForm, {
      props: {
        form,
        schema: {} as any,
        projectStatuses,
        isOpen: options.isOpen ?? true,
        isSaving: options.isSaving ?? false,
      },
      global: {
        stubs: {
          UForm: UFormStub,
          UFormField: UFormFieldStub,
          UInput: UInputStub,
          UTextarea: UTextareaStub,
          USelect: USelectStub,
          UFileUpload: UFileUploadStub,
          UButton: UButtonStub,
        },
      },
    });

    return { wrapper, form };
  };

  it("renders the form", () => {
    const { wrapper } = mountComponent();

    expect(wrapper.find(".form-stub").exists()).toBe(true);
  });

  it("renders all form fields", () => {
    const { wrapper } = mountComponent();

    const fields = wrapper.findAll(".form-field-stub");

    expect(fields).toHaveLength(4);

    expect(fields.map((field) => field.attributes("data-name"))).toEqual([
      "name",
      "description",
      "status",
      "image",
    ]);
  });

  it("renders translated field labels", () => {
    const { wrapper } = mountComponent();

    expect(wrapper.text()).toContain("projects.create.projectName");
    expect(wrapper.text()).toContain("projects.create.description");
    expect(wrapper.text()).toContain("projects.create.status");
    expect(wrapper.text()).toContain("projects.create.image");
  });

  it("marks project name and status fields as required", () => {
    const { wrapper } = mountComponent();

    const nameField = wrapper.find('[data-name="name"]');
    const descriptionField = wrapper.find('[data-name="description"]');
    const statusField = wrapper.find('[data-name="status"]');
    const imageField = wrapper.find('[data-name="image"]');

    expect(nameField.attributes("data-required")).toBe("true");
    expect(statusField.attributes("data-required")).toBe("true");
    expect(descriptionField.attributes("data-required")).toBe("false");
    expect(imageField.attributes("data-required")).toBe("false");
  });

  it("initializes fields with provided form values", () => {
    const { wrapper } = mountComponent();

    expect(wrapper.find("input").element.value).toBe("Workly");

    expect(wrapper.find("textarea").element.value).toBe(
      "Project management application",
    );

    expect(wrapper.find("select").element.value).toBe("active");
  });

  it("updates form name when input changes", async () => {
    const { wrapper, form } = mountComponent();

    await wrapper.find("input").setValue("New project");

    expect(form.name).toBe("New project");
  });

  it("updates form description when textarea changes", async () => {
    const { wrapper, form } = mountComponent();

    await wrapper.find("textarea").setValue("New description");

    expect(form.description).toBe("New description");
  });

  it("updates form status when select changes", async () => {
    const { wrapper, form } = mountComponent();

    await wrapper.find("select").setValue("completed");

    expect(form.status).toBe("completed");
  });

  it("passes project statuses to select", () => {
    const { wrapper } = mountComponent();

    const select = wrapper.findComponent(USelectStub);

    expect(select.props("items")).toEqual(projectStatuses);
    expect(select.props("valueKey")).toBe("value");
    expect(select.props("labelKey")).toBe("label");
  });

  it("configures image upload correctly", () => {
    const { wrapper } = mountComponent();

    const fileUpload = wrapper.find(".file-upload-stub");

    expect(fileUpload.attributes("data-accept")).toBe(
      "image/png,image/jpeg,image/webp",
    );

    expect(fileUpload.attributes("data-icon")).toBe("i-lucide-image");

    expect(fileUpload.text()).toContain("projects.create.imageUploadLabel");

    expect(fileUpload.text()).toContain(
      "projects.create.imageUploadDescription",
    );
  });

  it("updates form image when file upload emits a new value", () => {
    const { wrapper, form } = mountComponent();

    const file = new File(["image"], "project.png", {
      type: "image/png",
    });

    wrapper.findComponent(UFileUploadStub).vm.$emit("update:modelValue", file);

    expect(toRaw(form.image)).toBe(file);
  });

  it("emits closeModal when cancel button is clicked", async () => {
    const { wrapper } = mountComponent();

    const cancelButton = wrapper
      .findAll(".button-stub")
      .find((button) => button.text() === "projects.create.cancel");

    expect(cancelButton).toBeDefined();

    await cancelButton!.trigger("click");

    expect(wrapper.emitted("closeModal")).toHaveLength(1);
  });

  it("emits saveProject when form is submitted", async () => {
    const { wrapper } = mountComponent();

    await wrapper.find("form").trigger("submit");

    expect(wrapper.emitted("saveProject")).toHaveLength(1);
  });

  it("renders submit button with save icon", () => {
    const { wrapper } = mountComponent();

    const submitButton = wrapper
      .findAll(".button-stub")
      .find((button) => button.attributes("type") === "submit");

    expect(submitButton).toBeDefined();
    expect(submitButton!.attributes("data-icon")).toBe("i-lucide-save");
  });

  it("passes saving state to submit button", () => {
    const { wrapper } = mountComponent({
      isSaving: true,
    });

    const submitButton = wrapper
      .findAll(".button-stub")
      .find((button) => button.attributes("type") === "submit");

    expect(submitButton!.attributes("data-loading")).toBe("true");
  });

  it("does not show loading state when not saving", () => {
    const { wrapper } = mountComponent({
      isSaving: false,
    });

    const submitButton = wrapper
      .findAll(".button-stub")
      .find((button) => button.attributes("type") === "submit");

    expect(submitButton!.attributes("data-loading")).toBe("false");
  });
});
