import { defineComponent } from "vue";
import { mount } from "@vue/test-utils";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";
import StatCard from "~/components/Dashboard/StatCard.vue";

const mocks = vi.hoisted(() => ({
  t: vi.fn(
    (key: string, params?: { title: string }) =>
      `${key}:${params?.title ?? ""}`,
  ),
}));

mockNuxtImport("useI18n", () => {
  return () => ({
    t: mocks.t,
  });
});

const UCardStub = defineComponent({
  template: '<div class="card-stub"><slot /></div>',
});

const UIconStub = defineComponent({
  props: {
    name: String,
  },
  template: '<span class="icon-stub" :data-name="name" />',
});

const UButtonStub = defineComponent({
  props: {
    icon: String,
  },
  emits: ["click"],
  template: `
    <button
      class="button-stub"
      :data-icon="icon"
      @click="$emit('click')"
    />
  `,
});

describe("StatCard", () => {
  const mountComponent = () =>
    mount(StatCard, {
      props: {
        icon: "i-lucide-check-circle",
        title: "Completed tasks",
        value: 42,
      },
      global: {
        stubs: {
          UCard: UCardStub,
          UIcon: UIconStub,
          UButton: UButtonStub,
        },
      },
    });

  beforeEach(() => {
    mocks.t.mockClear();
  });

  it("renders card title and value", () => {
    const wrapper = mountComponent();

    expect(wrapper.text()).toContain("Completed tasks");
    expect(wrapper.text()).toContain("42");
  });

  it("renders the provided icon", () => {
    const wrapper = mountComponent();

    expect(wrapper.find(".icon-stub").attributes("data-name")).toBe(
      "i-lucide-check-circle",
    );
  });

  it("renders the details button with the correct icon", () => {
    const wrapper = mountComponent();

    expect(wrapper.find(".button-stub").attributes("data-icon")).toBe(
      "i-lucide-arrow-up-right",
    );
  });

  it("sets accessible button label using the card title", () => {
    const wrapper = mountComponent();

    expect(wrapper.find(".button-stub").attributes("aria-label")).toBe(
      "dashboard.viewStatDetails:Completed tasks",
    );

    expect(mocks.t).toHaveBeenCalledWith("dashboard.viewStatDetails", {
      title: "Completed tasks",
    });
  });

  it("emits viewDetails when the button is clicked", async () => {
    const wrapper = mountComponent();

    await wrapper.find(".button-stub").trigger("click");

    expect(wrapper.emitted("viewDetails")).toHaveLength(1);
  });
});
