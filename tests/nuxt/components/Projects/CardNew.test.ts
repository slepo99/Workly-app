import { defineComponent } from "vue";
import { mount } from "@vue/test-utils";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { describe, expect, it, vi } from "vitest";
import CardNew from "~/components/Projects/CardNew.vue";

const mocks = vi.hoisted(() => ({
  t: vi.fn((key: string) => key),
}));

mockNuxtImport("useI18n", () => {
  return () => ({
    t: mocks.t,
  });
});

const UCardStub = defineComponent({
  props: {
    ui: Object,
  },
  template: `
    <div class="card-stub" :data-body-ui="ui?.body">
      <slot />
    </div>
  `,
});

const UIconStub = defineComponent({
  props: {
    name: String,
  },
  template: '<span class="icon-stub" :data-name="name" />',
});

describe("CardNew", () => {
  const mountComponent = () =>
    mount(CardNew, {
      global: {
        stubs: {
          UCard: UCardStub,
          UIcon: UIconStub,
        },
      },
    });

  it("renders the card", () => {
    const wrapper = mountComponent();

    expect(wrapper.find(".card-stub").exists()).toBe(true);
  });

  it("renders the add project title", () => {
    const wrapper = mountComponent();

    expect(wrapper.text()).toContain("projects.card.addTitle");
    expect(mocks.t).toHaveBeenCalledWith("projects.card.addTitle");
  });

  it("renders the add project description", () => {
    const wrapper = mountComponent();

    expect(wrapper.text()).toContain("projects.card.addDescription");
    expect(mocks.t).toHaveBeenCalledWith("projects.card.addDescription");
  });

  it("renders the plus icon", () => {
    const wrapper = mountComponent();

    expect(wrapper.find(".icon-stub").attributes("data-name")).toBe(
      "i-lucide-plus",
    );
  });

  it("uses the expected card body styles", () => {
    const wrapper = mountComponent();

    expect(wrapper.find(".card-stub").attributes("data-body-ui")).toBe(
      "flex min-h-64 items-center justify-center",
    );
  });
});
