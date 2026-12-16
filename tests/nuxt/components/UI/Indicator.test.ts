import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import Indicator from "~/components/UI/Indicator.vue";

const UTooltipStub = {
  props: {
    text: {
      type: String,
      default: "",
    },
    delayDuration: {
      type: Number,
      default: 0,
    },
  },
  template: `
    <div
      class="tooltip-stub"
      :data-text="text"
      :data-delay-duration="delayDuration"
    >
      <slot />
    </div>
  `,
};

describe("Indicator", () => {
  const mountComponent = (props: { indicator?: boolean; tooltip: string }) =>
    mount(Indicator, {
      props: {
        indicator: props.indicator ?? true,
        tooltip: props.tooltip,
      },
      global: {
        stubs: {
          UTooltip: UTooltipStub,
        },
      },
    });

  it("renders green indicator when indicator is true", () => {
    const wrapper = mountComponent({
      indicator: true,
      tooltip: "Online",
    });

    const indicator = wrapper.find("span");

    expect(indicator.classes()).toContain("bg-green-300");
    expect(indicator.classes()).not.toContain("bg-red-500");
  });

  it("renders red indicator when indicator is false", () => {
    const wrapper = mountComponent({
      indicator: false,
      tooltip: "Offline",
    });

    const indicator = wrapper.find("span");

    expect(indicator.classes()).toContain("bg-red-500");
    expect(indicator.classes()).not.toContain("bg-green-300");
  });

  it("uses true as the default indicator value", () => {
    const wrapper = mountComponent({
      tooltip: "Online",
    });

    expect(wrapper.find("span").classes()).toContain("bg-green-300");
  });

  it("passes tooltip text to UTooltip", () => {
    const wrapper = mountComponent({
      indicator: true,
      tooltip: "User is online",
    });

    expect(wrapper.find(".tooltip-stub").attributes("data-text")).toBe(
      "User is online",
    );
  });

  it("passes zero delay duration to UTooltip", () => {
    const wrapper = mountComponent({
      indicator: true,
      tooltip: "Online",
    });

    expect(
      wrapper.find(".tooltip-stub").attributes("data-delay-duration"),
    ).toBe("0");
  });

  it("passes empty text when tooltip is empty", () => {
    const wrapper = mountComponent({
      indicator: true,
      tooltip: "",
    });

    expect(wrapper.find(".tooltip-stub").attributes("data-text")).toBe("");
  });
});
