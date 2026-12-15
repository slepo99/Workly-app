import { defineComponent } from "vue";
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import AppLoginHeader from "~/components/Layout/AppLoginHeader.vue";

const UHeaderStub = defineComponent({
  template: `
    <header class="header-stub">
      <div class="header-left">
        <slot name="left" />
      </div>

      <div class="header-right">
        <slot name="right" />
      </div>
    </header>
  `,
});

const NuxtLinkStub = defineComponent({
  props: {
    to: String,
  },
  template: `
    <a class="nuxt-link-stub" :href="to">
      <slot />
    </a>
  `,
});

const HeaderSettingsStub = defineComponent({
  template: '<div class="settings-stub" />',
});

describe("AppLoginHeader", () => {
  const mountComponent = () =>
    mount(AppLoginHeader, {
      global: {
        stubs: {
          UHeader: UHeaderStub,
          NuxtLink: NuxtLinkStub,
          HeaderSettings: HeaderSettingsStub,
        },
        mocks: {
          $t: (key: string) => key,
        },
      },
    });

  it("renders header", () => {
    const wrapper = mountComponent();

    expect(wrapper.find(".header-stub").exists()).toBe(true);
  });

  it("renders logo", () => {
    const wrapper = mountComponent();
    const image = wrapper.find("img");

    expect(image.exists()).toBe(true);
    expect(image.attributes("alt")).toBe("Logo");
  });

  it("links logo to login page", () => {
    const wrapper = mountComponent();

    expect(wrapper.find(".nuxt-link-stub").attributes("href")).toBe(
      "/login",
    );
  });

  it("renders translated header title", () => {
    const wrapper = mountComponent();

    expect(wrapper.text()).toContain("header.title");
  });

  it("renders settings component in right slot", () => {
    const wrapper = mountComponent();

    expect(wrapper.find(".header-right .settings-stub").exists()).toBe(
      true,
    );
  });

  it("renders logo and title in left slot", () => {
    const wrapper = mountComponent();

    const leftSlot = wrapper.find(".header-left");

    expect(leftSlot.find("img").exists()).toBe(true);
    expect(leftSlot.text()).toContain("header.title");
  });
});