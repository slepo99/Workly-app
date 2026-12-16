import { defineComponent } from "vue";
import { mount } from "@vue/test-utils";
import { parseDate } from "@internationalized/date";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";
import DatePicker from "~/components/UI/DatePicker.vue";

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
    color: String,
    variant: String,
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
    modelValue: {
      type: Object,
      default: undefined,
    },
  },
  emits: ["update:modelValue"],
  setup(_, { emit }) {
    return {
      selectDate: () => emit("update:modelValue", parseDate("2025-03-15")),
      clearDate: () => emit("update:modelValue", undefined),
    };
  },
  template: `
    <div class="calendar-stub">
      <button class="select-date" @click="selectDate">
        Select date
      </button>
      <button class="clear-date" @click="clearDate">
        Clear date
      </button>
    </div>
  `,
});

describe("DatePicker", () => {
  const mountComponent = (modelValue?: string) =>
    mount(DatePicker, {
      props: {
        modelValue,
      },
      global: {
        stubs: {
          UPopover: UPopoverStub,
          UButton: UButtonStub,
          UCalendar: UCalendarStub,
        },
      },
    });

  it("renders placeholder when no date is selected", () => {
    const wrapper = mountComponent();

    expect(wrapper.find(".button-stub").text()).toBe(
      "UI.datePicker.placeholder",
    );
  });

  it("renders formatted date when modelValue is provided", () => {
    const wrapper = mountComponent("2025-03-15T00:00:00.000Z");

    expect(wrapper.find(".button-stub").text()).toBe("Mar 15, 2025");
  });

  it("passes calendar icon to UButton", () => {
    const wrapper = mountComponent();

    expect(wrapper.find(".button-stub").attributes("data-icon")).toBe(
      "i-lucide-calendar",
    );
  });

  it("passes parsed date to UCalendar", () => {
    const wrapper = mountComponent("2025-03-15T00:00:00.000Z");
    const calendar = wrapper.findComponent(UCalendarStub);

    expect(calendar.props("modelValue")?.toString()).toBe("2025-03-15");
  });

  it("updates modelValue when calendar date changes", async () => {
    const wrapper = mountComponent();

    await wrapper.find(".select-date").trigger("click");

    expect(wrapper.emitted("update:modelValue")).toEqual([
      ["2025-03-15T00:00:00.000Z"],
    ]);
  });

  it("clears modelValue when calendar selection is cleared", async () => {
    const wrapper = mountComponent("2025-03-15T00:00:00.000Z");

    await wrapper.find(".clear-date").trigger("click");

    expect(wrapper.emitted("update:modelValue")).toEqual([[undefined]]);
  });
});
