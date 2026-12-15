import { defineComponent, reactive } from "vue";
import { mount } from "@vue/test-utils";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";
import type { TaskUpdateModel } from "~/composables/api/useTasksApi/types";
import CreateForm from "~/components/Task/CreateForm.vue";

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
    placeholder: String,
    autoresize: Boolean,
  },
  emits: ["update:modelValue"],
  template: `
    <textarea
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

const USelectMenuStub = defineComponent({
  props: {
    modelValue: {
      type: Array,
      default: () => [],
    },
    items: {
      type: Array,
      default: () => [],
    },
    multiple: Boolean,
    valueKey: String,
    labelKey: String,
    placeholder: String,
  },
  emits: ["update:modelValue"],
  template: `
    <div
      class="select-menu-stub"
      :data-multiple="String(multiple)"
    >
      <span>{{ placeholder }}</span>
    </div>
  `,
});

const UIRangeDatePickerStub = defineComponent({
  props: {
    modelValue: {
      type: Object,
      required: true,
    },
  },
  emits: ["update:modelValue"],
  template: '<div class="date-picker-stub" />',
});

const UButtonStub = defineComponent({
  props: {
    type: String,
    icon: String,
    loading: Boolean,
    disabled: Boolean,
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
      :disabled="disabled"
      @click="$emit('click', $event)"
    >
      <slot />
    </button>
  `,
});

describe("Task/CreateForm", () => {
  const createForm = (): TaskUpdateModel => ({
    title: "Implement dashboard",
    description: "Complete dashboard functionality",
    status: "in_progress",
    projectId: "project-1",
    assigneeIds: ["user-1"],
    startDate: "2025-03-10T09:00:00.000Z",
    endDate: "2025-03-12T17:00:00.000Z",
  });

  const taskDates = {
    start: "2025-03-10T09:00:00.000Z",
    end: "2025-03-12T17:00:00.000Z",
  };

  const selectStatusItems: { label: string; value: TaskUpdateModel["status"] }[] = [
    { label: "Pending", value: "pending" },
    { label: "In progress", value: "in_progress" },
    { label: "Completed", value: "completed" },
    { label: "Cancelled", value: "cancelled" },
  ];

  const selectMembersItems = [
    {
      label: "John Doe",
      value: "user-1",
      avatar: {
        src: "/avatars/john.png",
        alt: "John Doe",
      },
    },
    {
      label: "Jane Doe",
      value: "user-2",
      avatar: {
        src: "/avatars/jane.png",
        alt: "Jane Doe",
      },
    },
  ];

  const mountComponent = (options: {
    form?: TaskUpdateModel;
    dates?: { start: string; end: string };
    isSaving?: boolean;
    submitLabel?: string;
  } = {}) => {
    const form = reactive(options.form ?? createForm());
    const dates = options.dates ?? { ...taskDates };
    const schema = {};

    const wrapper = mount(CreateForm, {
      props: {
        form,
        schema: schema as any,
        taskDates: dates,
        selectStatusItems,
        selectMembersItems,
        isSaving: options.isSaving ?? false,
        submitLabel: options.submitLabel,
      },
      global: {
        stubs: {
          UForm: UFormStub,
          UFormField: UFormFieldStub,
          UInput: UInputStub,
          UTextarea: UTextareaStub,
          USelect: USelectStub,
          USelectMenu: USelectMenuStub,
          UIRangeDatePicker: UIRangeDatePickerStub,
          UButton: UButtonStub,
        },
      },
    });

    return { wrapper, form, dates, schema };
  };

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

  it("renders all form fields", () => {
    const { wrapper } = mountComponent();

    expect(
      wrapper.findAll(".form-field-stub").map((field) =>
        field.attributes("data-name"),
      ),
    ).toEqual([
      "title",
      "description",
      "status",
      "assigneeIds",
      "dateRange",
    ]);
  });

  it("renders translated field labels", () => {
    const { wrapper } = mountComponent();

    expect(wrapper.text()).toContain("tasks.form.title");
    expect(wrapper.text()).toContain("tasks.form.description");
    expect(wrapper.text()).toContain("tasks.form.status");
    expect(wrapper.text()).toContain("tasks.form.assignees");
    expect(wrapper.text()).toContain("tasks.form.dateRange");
  });

  it("marks title and status fields as required", () => {
    const { wrapper } = mountComponent();

    const fields = wrapper.findAll(".form-field-stub");

    expect(fields[0].attributes("data-required")).toBe("true");
    expect(fields[1].attributes("data-required")).toBe("false");
    expect(fields[2].attributes("data-required")).toBe("true");
    expect(fields[3].attributes("data-required")).toBe("false");
    expect(fields[4].attributes("data-required")).toBe("false");
  });

  it("initializes fields with provided form values", () => {
    const { wrapper } = mountComponent();

    expect(wrapper.find("input").element.value).toBe(
      "Implement dashboard",
    );

    expect(wrapper.find("textarea").element.value).toBe(
      "Complete dashboard functionality",
    );

    expect(wrapper.find("select").element.value).toBe("in_progress");
  });

  it("updates title when input changes", async () => {
    const { wrapper, form } = mountComponent();

    await wrapper.find("input").setValue("Updated task");

    expect(form.title).toBe("Updated task");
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

  it("passes task statuses to USelect", () => {
    const { wrapper } = mountComponent();

    const select = wrapper.findComponent(USelectStub);

    expect(select.props("items")).toEqual(selectStatusItems);
    expect(select.props("valueKey")).toBe("value");
    expect(select.props("labelKey")).toBe("label");
  });

  it("updates status when select changes", async () => {
    const { wrapper, form } = mountComponent();

    await wrapper.find("select").setValue("completed");

    expect(form.status).toBe("completed");
  });

  it("passes members to assignees select menu", () => {
    const { wrapper } = mountComponent();

    const selectMenu = wrapper.findComponent(USelectMenuStub);

    expect(selectMenu.props("items")).toEqual(selectMembersItems);
    expect(selectMenu.props("valueKey")).toBe("value");
    expect(selectMenu.props("labelKey")).toBe("label");
    expect(selectMenu.props("multiple")).toBe(true);
    expect(selectMenu.props("placeholder")).toBe(
      "tasks.form.selectAssignees",
    );
  });

  it("updates assignee IDs when selection changes", () => {
    const { wrapper, form } = mountComponent();

    wrapper
      .findComponent(USelectMenuStub)
      .vm.$emit("update:modelValue", ["user-1", "user-2"]);

    expect(form.assigneeIds).toEqual(["user-1", "user-2"]);
  });

  it("passes task dates to date picker", () => {
    const { wrapper, dates } = mountComponent();

    expect(
      wrapper.findComponent(UIRangeDatePickerStub).props("modelValue"),
    ).toEqual(dates);
  });

  it("updates task dates when date picker selection changes", () => {
    const { wrapper } = mountComponent();

    const updatedDates = {
      start: "2025-03-15T09:00:00.000Z",
      end: "2025-03-17T17:00:00.000Z",
    };

    wrapper
      .findComponent(UIRangeDatePickerStub)
      .vm.$emit("update:modelValue", updatedDates);

    expect(wrapper.emitted("update:taskDates")).toEqual([
      [updatedDates],
    ]);
  });

  it("emits closeModal when cancel button is clicked", async () => {
    const { wrapper } = mountComponent();

    const cancelButton = wrapper
      .findAll(".button-stub")
      .find((button) => button.text() === "tasks.form.cancel");

    expect(cancelButton).toBeDefined();

    await cancelButton!.trigger("click");

    expect(wrapper.emitted("closeModal")).toHaveLength(1);
  });

  it("emits createTask when form is submitted", async () => {
    const { wrapper } = mountComponent();

    await wrapper.find("form").trigger("submit");

    expect(wrapper.emitted("createTask")).toHaveLength(1);
  });

  it("uses translated create label by default", () => {
    const { wrapper } = mountComponent();

    const submitButton = wrapper
      .findAll(".button-stub")
      .find((button) => button.attributes("type") === "submit");

    expect(submitButton).toBeDefined();
    expect(submitButton!.text()).toBe("tasks.form.create");
  });

  it("uses custom submitLabel when provided", () => {
    const { wrapper } = mountComponent({
      submitLabel: "Save changes",
    });

    const submitButton = wrapper
      .findAll(".button-stub")
      .find((button) => button.attributes("type") === "submit");

    expect(submitButton!.text()).toBe("Save changes");
  });

  it("uses save icon for submit button", () => {
    const { wrapper } = mountComponent();

    const submitButton = wrapper
      .findAll(".button-stub")
      .find((button) => button.attributes("type") === "submit");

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
    expect(submitButton!.attributes("disabled")).toBeDefined();
  });

  it("disables cancel button while saving", () => {
    const { wrapper } = mountComponent({
      isSaving: true,
    });

    const cancelButton = wrapper
      .findAll(".button-stub")
      .find((button) => button.text() === "tasks.form.cancel");

    expect(cancelButton!.attributes("disabled")).toBeDefined();
  });

  it("does not show loading state when not saving", () => {
    const { wrapper } = mountComponent({
      isSaving: false,
    });

    const submitButton = wrapper
      .findAll(".button-stub")
      .find((button) => button.attributes("type") === "submit");

    expect(submitButton!.attributes("data-loading")).toBe("false");
    expect(submitButton!.attributes("disabled")).toBeUndefined();
  });
});