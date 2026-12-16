import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import SmallStat from "~/components/UI/SmallStat.vue";

const UCardStub = {
  props: {
    ui: {
      type: Object,
      default: () => ({}),
    },
  },
  template: `
    <div class="card-stub" :data-body-ui="ui.body">
      <slot />
    </div>
  `,
};

describe("SmallStat", () => {
  const mountComponent = (slots = {}) =>
    mount(SmallStat, {
      slots,
      global: {
        stubs: {
          UCard: UCardStub,
        },
      },
    });

  it("renders the card", () => {
    const wrapper = mountComponent();

    expect(wrapper.find(".card-stub").exists()).toBe(true);
  });

  it("renders the icon slot", () => {
    const wrapper = mountComponent({
      icon: '<span class="test-icon">Icon</span>',
    });

    expect(wrapper.find(".test-icon").exists()).toBe(true);
    expect(wrapper.find(".test-icon").text()).toBe("Icon");
  });

  it("renders the title slot", () => {
    const wrapper = mountComponent({
      title: "Active tasks",
    });

    expect(wrapper.text()).toContain("Active tasks");
  });

  it("renders the value slot", () => {
    const wrapper = mountComponent({
      value: "12",
    });

    expect(wrapper.text()).toContain("12");
  });

  it("renders all slots together", () => {
    const wrapper = mountComponent({
      icon: '<span class="test-icon">Icon</span>',
      title: "Active tasks",
      value: "12",
    });

    expect(wrapper.find(".test-icon").exists()).toBe(true);
    expect(wrapper.text()).toContain("Active tasks");
    expect(wrapper.text()).toContain("12");
  });

  it("passes card body styles to UCard", () => {
    const wrapper = mountComponent();

    expect(wrapper.find(".card-stub").attributes("data-body-ui")).toBe(
      "py-1 sm:py-2 px-2 sm:px-3",
    );
  });
});
