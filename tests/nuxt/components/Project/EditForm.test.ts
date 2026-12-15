import { defineComponent, reactive, toRaw } from "vue";
import { mount } from "@vue/test-utils";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";
import type { EditProjectFormModel } from "~/composables/components/project/useProjectEdit";
import EditForm from "~/components/Project/EditForm.vue";

mockNuxtImport("useI18n", () => {
  return () => ({
    t: (key: string) => key,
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

const UTextareaStub = defineComponent({
  props: {
    modelValue: String,
    autoresize: Boolean,
  },
  emits: ["update:modelValue"],
  template: `
    <textarea
      :value="modelValue"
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
    modelValue: {
      type: Object,
      default: null,
    },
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
    size: String,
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
      :data-size="size"
      @click="$emit('click', $event)"
    >
      <slot />
    </button>
  `,
});

describe("Project/EditForm", () => {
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

  const mountComponent = (options: {
    form?: EditProjectFormModel;
    projectImage?: string | null;
    isImageRemoved?: boolean;
    isSaving?: boolean;
  } = {}) => {
    const form = reactive(options.form ?? createForm());

    const wrapper = mount(EditForm, {
      props: {
        form,
        schema: {} as any,
        projectStatuses,
        projectImage: options.projectImage ?? null,
        isImageRemoved: options.isImageRemoved ?? false,
        isOpen: true,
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

    expect(
      wrapper.findAll(".form-field-stub").map((field) =>
        field.attributes("data-name"),
      ),
    ).toEqual(["name", "description", "status", "image"]);
  });

  it("renders translated field labels", () => {
    const { wrapper } = mountComponent();

    expect(wrapper.text()).toContain("project.edit.name");
    expect(wrapper.text()).toContain("project.edit.descriptionField");
    expect(wrapper.text()).toContain("project.edit.status");
    expect(wrapper.text()).toContain("project.edit.image");
  });

  it("marks name and status fields as required", () => {
    const { wrapper } = mountComponent();

    const fields = wrapper.findAll(".form-field-stub");

    expect(fields[0].attributes("data-required")).toBe("true");
    expect(fields[1].attributes("data-required")).toBe("false");
    expect(fields[2].attributes("data-required")).toBe("true");
    expect(fields[3].attributes("data-required")).toBe("false");
  });

  it("initializes fields with provided form values", () => {
    const { wrapper } = mountComponent();

    expect(wrapper.find("input").element.value).toBe("Workly");

    expect(wrapper.find("textarea").element.value).toBe(
      "Project management application",
    );

    expect(wrapper.find("select").element.value).toBe("active");
  });

  it("updates project name when input changes", async () => {
    const { wrapper, form } = mountComponent();

    await wrapper.find("input").setValue("Updated project");

    expect(form.name).toBe("Updated project");
  });

  it("updates description when textarea changes", async () => {
    const { wrapper, form } = mountComponent();

    await wrapper.find("textarea").setValue("Updated description");

    expect(form.description).toBe("Updated description");
  });

  it("enables autoresize for description textarea", () => {
    const { wrapper } = mountComponent();

    expect(
      wrapper.find("textarea").attributes("data-autoresize"),
    ).toBe("true");
  });

  it("passes project statuses to select", () => {
    const { wrapper } = mountComponent();

    const select = wrapper.findComponent(USelectStub);

    expect(select.props("items")).toEqual(projectStatuses);
    expect(select.props("valueKey")).toBe("value");
    expect(select.props("labelKey")).toBe("label");
  });

  it("updates status when select changes", async () => {
    const { wrapper, form } = mountComponent();

    await wrapper.find("select").setValue("completed");

    expect(form.status).toBe("completed");
  });

  it("renders current project image when available", () => {
    const { wrapper } = mountComponent({
      projectImage: "/images/workly.png",
    });

    const image = wrapper.find("img");

    expect(image.exists()).toBe(true);
    expect(image.attributes("src")).toBe("/images/workly.png");
    expect(image.attributes("alt")).toBe("/images/workly.png");

    expect(wrapper.find(".file-upload-stub").exists()).toBe(false);
  });

  it("renders image upload when project image is missing", () => {
    const { wrapper } = mountComponent({
      projectImage: null,
    });

    expect(wrapper.find("img").exists()).toBe(false);
    expect(wrapper.find(".file-upload-stub").exists()).toBe(true);
  });

  it("renders image upload when current image has been removed", () => {
    const { wrapper } = mountComponent({
      projectImage: "/images/workly.png",
      isImageRemoved: true,
    });

    expect(wrapper.find("img").exists()).toBe(false);
    expect(wrapper.find(".file-upload-stub").exists()).toBe(true);
  });

  it("configures image upload correctly", () => {
    const { wrapper } = mountComponent();

    const upload = wrapper.find(".file-upload-stub");

    expect(upload.attributes("data-accept")).toBe(
      "image/png,image/jpeg,image/webp",
    );

    expect(upload.attributes("data-icon")).toBe("i-lucide-image");
    expect(upload.text()).toContain("project.edit.uploadImage");
    expect(upload.text()).toContain("project.edit.selectImage");
  });

  it("updates form image when file upload emits a new value", () => {
    const { wrapper, form } = mountComponent();

    const file = new File(["image"], "project.png", {
      type: "image/png",
    });

    wrapper
      .findComponent(UFileUploadStub)
      .vm.$emit("update:modelValue", file);

    expect(toRaw(form.image)).toBe(file);
  });

  it("emits removeImage when remove image button is clicked", async () => {
    const { wrapper } = mountComponent({
      projectImage: "/images/workly.png",
    });

    const removeButton = wrapper
      .findAll(".button-stub")
      .find((button) => button.text() === "project.edit.removeImage");

    expect(removeButton).toBeDefined();

    expect(removeButton!.attributes("data-icon")).toBe(
      "i-lucide-trash-2",
    );

    await removeButton!.trigger("click");

    expect(wrapper.emitted("removeImage")).toHaveLength(1);
  });

  it("emits closeModal when cancel button is clicked", async () => {
    const { wrapper } = mountComponent();

    const cancelButton = wrapper
      .findAll(".button-stub")
      .find((button) => button.text() === "project.edit.cancel");

    expect(cancelButton).toBeDefined();

    await cancelButton!.trigger("click");

    expect(wrapper.emitted("closeModal")).toHaveLength(1);
  });

  it("emits saveProject when form is submitted", async () => {
    const { wrapper } = mountComponent();

    await wrapper.find("form").trigger("submit");

    expect(wrapper.emitted("saveProject")).toHaveLength(1);
  });

  it("uses save icon for submit button", () => {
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