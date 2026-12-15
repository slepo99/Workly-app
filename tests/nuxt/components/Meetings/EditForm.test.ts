import { defineComponent, reactive } from "vue";
import { mount } from "@vue/test-utils";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";
import type { MeetingUpdateModel } from "~/composables/api/useMeetingsApi/types";
import EditForm from "~/components/Meetings/EditForm.vue";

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
  },
  emits: ["click"],
  template: `
    <button
      class="button-stub"
      :type="type || 'button'"
      :data-icon="icon"
      :data-loading="String(loading)"
      :disabled="disabled"
      @click="$emit('click')"
    >
      <slot />
    </button>
  `,
});

describe("Meetings/EditForm", () => {
  const createForm = (): MeetingUpdateModel => ({
    title: "Weekly planning",
    description: "Discuss project progress",
    meetingUrl: "https://meet.example.com/weekly",
    status: "scheduled",
    assigneeIds: ["user-1"],
  });

  const meetingDates = {
    start: "2025-03-10T09:00:00.000Z",
    end: "2025-03-10T10:00:00.000Z",
  };

  const selectStatusItems = [
    { label: "Scheduled", value: "scheduled" as MeetingUpdateModel["status"] },
    { label: "Cancelled", value: "cancelled" as MeetingUpdateModel["status"] },
  ];

  const selectMembersItems = [
    { label: "John", value: "user-1" },
    { label: "Jane", value: "user-2" },
  ];

  const mountComponent = (options: {
    form?: MeetingUpdateModel;
    dates?: { start: string; end: string };
    isSaving?: boolean;
  } = {}) => {
    const form = reactive(options.form ?? createForm());

    const wrapper = mount(EditForm, {
      props: {
        form,
        schema: {} as any,
        meetingDates: options.dates ?? { ...meetingDates },
        selectStatusItems,
        selectMembersItems,
        isSaving: options.isSaving ?? false,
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
    ).toEqual([
      "title",
      "description",
      "meetingUrl",
      "dateRange",
      "status",
      "assigneeIds",
    ]);
  });

  it("renders translated field labels", () => {
    const { wrapper } = mountComponent();

    expect(wrapper.text()).toContain("meetings.form.title");
    expect(wrapper.text()).toContain("meetings.form.description");
    expect(wrapper.text()).toContain("meetings.form.url");
    expect(wrapper.text()).toContain("meetings.form.dateRange");
    expect(wrapper.text()).toContain("meetings.form.status");
    expect(wrapper.text()).toContain("meetings.form.assignees");
  });

  it("marks title, URL and status fields as required", () => {
    const { wrapper } = mountComponent();

    const fields = wrapper.findAll(".form-field-stub");

    expect(fields[0].attributes("data-required")).toBe("true");
    expect(fields[2].attributes("data-required")).toBe("true");
    expect(fields[4].attributes("data-required")).toBe("true");

    expect(fields[1].attributes("data-required")).toBe("false");
    expect(fields[3].attributes("data-required")).toBe("false");
    expect(fields[5].attributes("data-required")).toBe("false");
  });

  it("initializes fields with provided form values", () => {
    const { wrapper } = mountComponent();

    const inputs = wrapper.findAll("input");

    expect(inputs[0].element.value).toBe("Weekly planning");
    expect(inputs[1].element.value).toBe(
      "https://meet.example.com/weekly",
    );

    expect(wrapper.find("textarea").element.value).toBe(
      "Discuss project progress",
    );

    expect(wrapper.find("select").element.value).toBe("scheduled");
  });

  it("updates title when input changes", async () => {
    const { wrapper, form } = mountComponent();

    await wrapper.findAll("input")[0].setValue("New meeting");

    expect(form.title).toBe("New meeting");
  });

  it("updates description when textarea changes", async () => {
    const { wrapper, form } = mountComponent();

    await wrapper.find("textarea").setValue("New description");

    expect(form.description).toBe("New description");
  });

  it("enables autoresize for description textarea", () => {
    const { wrapper } = mountComponent();

    expect(
      wrapper.find("textarea").attributes("data-autoresize"),
    ).toBe("true");
  });

  it("updates meeting URL when input changes", async () => {
    const { wrapper, form } = mountComponent();

    await wrapper.findAll("input")[1].setValue(
      "https://meet.example.com/new",
    );

    expect(form.meetingUrl).toBe("https://meet.example.com/new");
  });

  it("passes meeting statuses to USelect", () => {
    const { wrapper } = mountComponent();

    const select = wrapper.findComponent(USelectStub);

    expect(select.props("items")).toEqual(selectStatusItems);
    expect(select.props("valueKey")).toBe("value");
    expect(select.props("labelKey")).toBe("label");
  });

  it("updates status when select changes", async () => {
    const { wrapper, form } = mountComponent();

    await wrapper.find("select").setValue("cancelled");

    expect(form.status).toBe("cancelled");
  });

  it("passes members to assignees select menu", () => {
    const { wrapper } = mountComponent();

    const selectMenu = wrapper.findComponent(USelectMenuStub);

    expect(selectMenu.props("items")).toEqual(selectMembersItems);
    expect(selectMenu.props("valueKey")).toBe("value");
    expect(selectMenu.props("labelKey")).toBe("label");
    expect(selectMenu.props("multiple")).toBe(true);
    expect(selectMenu.props("placeholder")).toBe(
      "meetings.form.selectAssignees",
    );
  });

  it("updates assignee IDs when selection changes", () => {
    const { wrapper, form } = mountComponent();

    wrapper
      .findComponent(USelectMenuStub)
      .vm.$emit("update:modelValue", ["user-1", "user-2"]);

    expect(form.assigneeIds).toEqual(["user-1", "user-2"]);
  });

  it("passes meeting dates to date picker", () => {
    const { wrapper } = mountComponent();

    expect(
      wrapper.findComponent(UIRangeDatePickerStub).props("modelValue"),
    ).toEqual(meetingDates);
  });

  it("emits updated meeting dates when date picker changes", () => {
    const { wrapper } = mountComponent();

    const updatedDates = {
      start: "2025-03-15T09:00:00.000Z",
      end: "2025-03-15T10:00:00.000Z",
    };

    wrapper
      .findComponent(UIRangeDatePickerStub)
      .vm.$emit("update:modelValue", updatedDates);

    expect(wrapper.emitted("update:meetingDates")).toEqual([
      [updatedDates],
    ]);
  });

  it("emits closeModal when cancel button is clicked", async () => {
    const { wrapper } = mountComponent();

    const cancelButton = wrapper
      .findAll(".button-stub")
      .find((button) => button.text() === "meetings.form.cancel");

    expect(cancelButton).toBeDefined();

    await cancelButton!.trigger("click");

    expect(wrapper.emitted("closeModal")).toHaveLength(1);
  });

  it("emits editMeeting when form is submitted", async () => {
    const { wrapper } = mountComponent();

    await wrapper.find("form").trigger("submit");

    expect(wrapper.emitted("editMeeting")).toHaveLength(1);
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
    const { wrapper } = mountComponent({ isSaving: true });

    const submitButton = wrapper
      .findAll(".button-stub")
      .find((button) => button.attributes("type") === "submit");

    expect(submitButton!.attributes("data-loading")).toBe("true");
    expect(submitButton!.attributes("disabled")).toBeDefined();
  });

  it("disables cancel button while saving", () => {
    const { wrapper } = mountComponent({ isSaving: true });

    const cancelButton = wrapper
      .findAll(".button-stub")
      .find((button) => button.text() === "meetings.form.cancel");

    expect(cancelButton!.attributes("disabled")).toBeDefined();
  });

  it("does not show loading state when not saving", () => {
    const { wrapper } = mountComponent({ isSaving: false });

    const submitButton = wrapper
      .findAll(".button-stub")
      .find((button) => button.attributes("type") === "submit");

    expect(submitButton!.attributes("data-loading")).toBe("false");
    expect(submitButton!.attributes("disabled")).toBeUndefined();
  });
});