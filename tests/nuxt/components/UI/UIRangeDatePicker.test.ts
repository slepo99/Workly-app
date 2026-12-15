import { defineComponent } from "vue";
import { mount } from "@vue/test-utils";
import { parseDate } from "@internationalized/date";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";
import UIRangeDatePicker from "~/components/UI/UIRangeDatePicker.vue";

mockNuxtImport("useI18n", () => {
  return () => ({
    locale: { value: "en" },
    t: (key: string) => key,
  });
});

const UPopoverStub = defineComponent({
  template: `
    <div class="popover-stub">
      <slot />
      <div class="popover-content">
        <slot name="content" />
      </div>
    </div>
  `,
});

const UButtonStub = defineComponent({
  props: {
    icon: String,
  },
  template: `
    <button class="button-stub" :data-icon="icon">
      <slot />
    </button>
  `,
});

const UCalendarStub = defineComponent({
  props: {
    modelValue: Object,
    range: Boolean,
  },
  emits: ["update:modelValue"],
  template: `<div class="calendar-stub" />`,
});

const USelectStub = defineComponent({
  props: {
    modelValue: String,
    items: {
      type: Array,
      default: () => [],
    },
    disabled: Boolean,
  },
  emits: ["update:modelValue"],
  template: `
    <button
      class="select-stub"
      :disabled="disabled"
      :data-items-count="items.length"
    >
      {{ modelValue }}
    </button>
  `,
});

describe("UIRangeDatePicker", () => {
  const initialValue = {
    start: "2025-03-10T09:15:00.000Z",
    end: "2025-03-12T17:45:00.000Z",
  };

  const mountComponent = (
    modelValue = { start: "", end: "" },
  ) =>
    mount(UIRangeDatePicker, {
      props: {
        modelValue,
      },
      global: {
        stubs: {
          UPopover: UPopoverStub,
          UButton: UButtonStub,
          UCalendar: UCalendarStub,
          USelect: USelectStub,
        },
      },
    });

  it("renders placeholder when no date is selected", () => {
    const wrapper = mountComponent();

    expect(wrapper.find(".button-stub").text()).toBe(
      "UI.datePicker.placeholder",
    );
  });

  it("renders selected date range with times", () => {
    const wrapper = mountComponent(initialValue);
    const label = wrapper.find(".button-stub").text();

    expect(label).toContain("09:15");
    expect(label).toContain("17:45");
    expect(label).toContain("-");
  });

  it("renders only start date when end date is not selected", () => {
    const wrapper = mountComponent({
      start: initialValue.start,
      end: "",
    });

    const label = wrapper.find(".button-stub").text();

    expect(label).toContain("09:15");
    expect(label).not.toContain("-");
  });

  it("passes date range to UCalendar", () => {
    const wrapper = mountComponent(initialValue);
    const calendar = wrapper.findComponent(UCalendarStub);

    expect(calendar.props("range")).toBe(true);
    expect(calendar.props("modelValue")?.start?.toString()).toBe(
      "2025-03-10",
    );
    expect(calendar.props("modelValue")?.end?.toString()).toBe(
      "2025-03-12",
    );
  });

  it("provides 24 hour options and 60 minute options", () => {
    const wrapper = mountComponent(initialValue);
    const selects = wrapper.findAllComponents(USelectStub);

    expect(selects).toHaveLength(4);

    expect(selects[0].props("items")).toHaveLength(24);
    expect(selects[1].props("items")).toHaveLength(60);
    expect(selects[2].props("items")).toHaveLength(24);
    expect(selects[3].props("items")).toHaveLength(60);
  });

  it("disables time selection when corresponding date is missing", () => {
    const wrapper = mountComponent({
      start: initialValue.start,
      end: "",
    });

    const selects = wrapper.findAllComponents(USelectStub);

    expect(selects[0].props("disabled")).toBe(false);
    expect(selects[1].props("disabled")).toBe(false);
    expect(selects[2].props("disabled")).toBe(true);
    expect(selects[3].props("disabled")).toBe(true);
  });

  it("updates selected calendar dates and preserves existing times", async () => {
    const wrapper = mountComponent(initialValue);
    const calendar = wrapper.findComponent(UCalendarStub);

    calendar.vm.$emit("update:modelValue", {
      start: parseDate("2025-04-01"),
      end: parseDate("2025-04-05"),
    });

    expect(wrapper.emitted("update:modelValue")).toEqual([
      [
        {
          start: "2025-04-01T09:15:00.000Z",
          end: "2025-04-05T17:45:00.000Z",
        },
      ],
    ]);
  });

  it("clears dates when calendar selection is removed", () => {
    const wrapper = mountComponent(initialValue);
    const calendar = wrapper.findComponent(UCalendarStub);

    calendar.vm.$emit("update:modelValue", undefined);

    expect(wrapper.emitted("update:modelValue")).toEqual([
      [{ start: "", end: "" }],
    ]);
  });

  it("updates start hour while preserving minutes", () => {
    const wrapper = mountComponent(initialValue);
    const selects = wrapper.findAllComponents(USelectStub);

    selects[0].vm.$emit("update:modelValue", "14");

    expect(wrapper.emitted("update:modelValue")).toEqual([
      [
        {
          start: "2025-03-10T14:15:00.000Z",
          end: initialValue.end,
        },
      ],
    ]);
  });

  it("updates start minutes while preserving hours", () => {
    const wrapper = mountComponent(initialValue);
    const selects = wrapper.findAllComponents(USelectStub);

    selects[1].vm.$emit("update:modelValue", "30");

    expect(wrapper.emitted("update:modelValue")).toEqual([
      [
        {
          start: "2025-03-10T09:30:00.000Z",
          end: initialValue.end,
        },
      ],
    ]);
  });

  it("updates end hour while preserving minutes", () => {
    const wrapper = mountComponent(initialValue);
    const selects = wrapper.findAllComponents(USelectStub);

    selects[2].vm.$emit("update:modelValue", "20");

    expect(wrapper.emitted("update:modelValue")).toEqual([
      [
        {
          start: initialValue.start,
          end: "2025-03-12T20:45:00.000Z",
        },
      ],
    ]);
  });

  it("updates end minutes while preserving hours", () => {
    const wrapper = mountComponent(initialValue);
    const selects = wrapper.findAllComponents(USelectStub);

    selects[3].vm.$emit("update:modelValue", "30");

    expect(wrapper.emitted("update:modelValue")).toEqual([
      [
        {
          start: initialValue.start,
          end: "2025-03-12T17:30:00.000Z",
        },
      ],
    ]);
  });
});