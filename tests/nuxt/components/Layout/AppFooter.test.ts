import { defineComponent } from "vue";
import { mount } from "@vue/test-utils";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AppFooter from "~/components/Layout/AppFooter.vue";

const mocks = vi.hoisted(() => ({
  t: vi.fn(
    (key: string, params?: { year?: number }) =>
      params?.year ? `${key}:${params.year}` : key,
  ),
}));

mockNuxtImport("useI18n", () => {
  return () => ({
    t: mocks.t,
  });
});

const UFooterStub = defineComponent({
  template: `
    <footer class="footer-stub">
      <div class="footer-left">
        <slot name="left" />
      </div>

      <div class="footer-default">
        <slot />
      </div>

      <div class="footer-right">
        <slot name="right" />
      </div>
    </footer>
  `,
});

const UButtonStub = defineComponent({
  props: {
    icon: String,
    color: String,
    variant: String,
    to: String,
    target: String,
    ariaLabel: String,
  },
  template: `
    <a
      class="social-button"
      :data-icon="icon"
      :data-color="color"
      :data-variant="variant"
      :href="to"
      :target="target"
      :aria-label="ariaLabel"
    />
  `,
});

const UNavigationMenuStub = defineComponent({
  props: {
    items: {
      type: Array,
      default: () => [],
    },
    variant: String,
  },
  template: `
    <nav class="navigation-stub" :data-variant="variant">
      <a
        v-for="item in items"
        :key="item.to"
        class="navigation-link"
        :href="item.to"
      >
        {{ item.label }}
      </a>
    </nav>
  `,
});

describe("AppFooter", () => {
  const mountComponent = () =>
    mount(AppFooter, {
      global: {
        stubs: {
          UFooter: UFooterStub,
          UButton: UButtonStub,
          UNavigationMenu: UNavigationMenuStub,
        },
      },
    });

  beforeEach(() => {
    mocks.t.mockClear();
  });

  it("renders footer", () => {
    const wrapper = mountComponent();

    expect(wrapper.find(".footer-stub").exists()).toBe(true);
  });

  it("renders copyright with current year", () => {
    const wrapper = mountComponent();
    const currentYear = new Date().getFullYear();

    expect(wrapper.text()).toContain(
      `footer.copyright:${currentYear}`,
    );

    expect(mocks.t).toHaveBeenCalledWith("footer.copyright", {
      year: currentYear,
    });
  });

  it("renders tagline", () => {
    const wrapper = mountComponent();

    expect(wrapper.text()).toContain("footer.tagline");
  });

  it("renders all social links", () => {
    const wrapper = mountComponent();
    const buttons = wrapper.findAll(".social-button");

    expect(buttons).toHaveLength(3);

    expect(buttons[0].attributes("href")).toBe(
      "https://github.com/slepo99",
    );

    expect(buttons[1].attributes("href")).toBe(
      "https://www.linkedin.com/in/slepospb/",
    );

    expect(buttons[2].attributes("href")).toBe(
      "https://www.instagram.com/i.c.e._.c.o.l.d/",
    );
  });

  it("opens social links in a new tab", () => {
    const wrapper = mountComponent();
    const buttons = wrapper.findAll(".social-button");

    buttons.forEach((button) => {
      expect(button.attributes("target")).toBe("_blank");
    });
  });

  it("uses ghost neutral style for social links", () => {
    const wrapper = mountComponent();
    const buttons = wrapper.findAll(".social-button");

    buttons.forEach((button) => {
      expect(button.attributes("data-color")).toBe("neutral");
      expect(button.attributes("data-variant")).toBe("ghost");
    });
  });

  it("renders correct social icons", () => {
    const wrapper = mountComponent();
    const buttons = wrapper.findAll(".social-button");

    expect(buttons[0].attributes("data-icon")).toBe(
      "i-simple-icons-github",
    );

    expect(buttons[1].attributes("data-icon")).toBe(
      "i-simple-icons-linkedin",
    );

    expect(buttons[2].attributes("data-icon")).toBe(
      "i-simple-icons-instagram",
    );
  });

  it("renders social links with accessible labels", () => {
    const wrapper = mountComponent();
    const buttons = wrapper.findAll(".social-button");

    expect(buttons[0].attributes("aria-label")).toBe("GitHub");
    expect(buttons[1].attributes("aria-label")).toBe("LinkedIn");
    expect(buttons[2].attributes("aria-label")).toBe("Instagram");
  });

  it("renders navigation menu with link variant", () => {
    const wrapper = mountComponent();
    const navigation = wrapper.find(".navigation-stub");

    expect(navigation.exists()).toBe(true);
    expect(navigation.attributes("data-variant")).toBe("link");
  });

  it("renders all footer navigation links", () => {
    const wrapper = mountComponent();
    const links = wrapper.findAll(".navigation-link");

    expect(links).toHaveLength(3);

    expect(links[0].text()).toBe("footer.privacy");
    expect(links[0].attributes("href")).toBe("/privacy");

    expect(links[1].text()).toBe("footer.terms");
    expect(links[1].attributes("href")).toBe("/terms");

    expect(links[2].text()).toBe("footer.contact");
    expect(links[2].attributes("href")).toBe("/contact");
  });
});