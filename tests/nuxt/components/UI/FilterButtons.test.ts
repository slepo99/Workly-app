import { defineComponent } from "vue";
import { mount } from "@vue/test-utils";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";
import FilterButtons from "~/components/FilterButtons.vue";

const mocks = vi.hoisted(() => ({
  t: vi.fn((key: string) => key),
}));

mockNuxtImport("useI18n", () => {
  return () => ({
    t: mocks.t,
  });
});

const UButtonStub = defineComponent({
  props: {
    label: String,
    variant: String,
    color: String,
  },
  emits: ["click"],
  template: `
    <button
      class="filter-button"
      :data-label="label"
      :data-variant="variant"
      :data-color="color"
      @click="$emit('click')"
    >
      {{ label }}
    </button>
  `,
});

describe("FilterButtons", () => {
  const filters = [
    { label: "Pending", value: "pending" },
    { label: "In progress", value: "in_progress" },
    { label: "Completed", value: "completed" },
  ];

  const mountComponent = (modelValue: string[] = []) =>
    mount(FilterButtons, {
      props: {
        filters,
        modelValue,
      },
      global: {
        stubs: {
          UButton: UButtonStub,
        },
      },
    });

  beforeEach(() => {
    mocks.t.mockClear();
  });

  it("renders all filters and the all button", () => {
    const wrapper = mountComponent();

    const buttons = wrapper.findAll("button");

    expect(buttons).toHaveLength(4);
    expect(buttons[0].text()).toBe("projects.filters.all");
    expect(buttons[1].text()).toBe("Pending");
    expect(buttons[2].text()).toBe("In progress");
    expect(buttons[3].text()).toBe("Completed");
  });

  it("uses solid primary style for all button when no filters are selected", () => {
    const wrapper = mountComponent();

    const allButton = wrapper.findAll("button")[0];

    expect(allButton.attributes("data-variant")).toBe("solid");
    expect(allButton.attributes("data-color")).toBe("primary");
  });

  it("uses outline neutral style for unselected filters", () => {
    const wrapper = mountComponent();

    const filterButton = wrapper.findAll("button")[1];

    expect(filterButton.attributes("data-variant")).toBe("outline");
    expect(filterButton.attributes("data-color")).toBe("neutral");
  });

  it("uses solid primary style for selected filters", () => {
    const wrapper = mountComponent(["pending"]);

    const filterButton = wrapper.findAll("button")[1];

    expect(filterButton.attributes("data-variant")).toBe("solid");
    expect(filterButton.attributes("data-color")).toBe("primary");
  });

  it("uses outline style for all button when filters are selected", () => {
    const wrapper = mountComponent(["pending"]);

    const allButton = wrapper.findAll("button")[0];

    expect(allButton.attributes("data-variant")).toBe("outline");
    expect(allButton.attributes("data-color")).toBe("neutral");
  });

  it("adds a filter to selectedStatus when clicked", async () => {
    const wrapper = mountComponent(["pending"]);

    await wrapper.findAll("button")[2].trigger("click");

    expect(wrapper.emitted("update:modelValue")).toEqual([
      [["pending", "in_progress"]],
    ]);

    expect(wrapper.emitted("change")).toEqual([
      [["pending", "in_progress"]],
    ]);
  });

  it("removes a filter from selectedStatus when clicked again", async () => {
    const wrapper = mountComponent(["pending", "completed"]);

    await wrapper.findAll("button")[1].trigger("click");

    expect(wrapper.emitted("update:modelValue")).toEqual([
      [["completed"]],
    ]);

    expect(wrapper.emitted("change")).toEqual([
      [["completed"]],
    ]);
  });

  it("clears all selected filters when all button is clicked", async () => {
    const wrapper = mountComponent(["pending", "completed"]);

    await wrapper.findAll("button")[0].trigger("click");

    expect(wrapper.emitted("update:modelValue")).toEqual([
      [[]],
    ]);

    expect(wrapper.emitted("change")).toEqual([
      [[]],
    ]);
  });

  it("does not add duplicate filters", async () => {
    const wrapper = mountComponent(["pending"]);

    await wrapper.findAll("button")[1].trigger("click");

    expect(wrapper.emitted("update:modelValue")).toEqual([
      [[]],
    ]);
  });
});