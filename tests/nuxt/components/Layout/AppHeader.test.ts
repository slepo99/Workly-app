import { defineComponent, ref } from "vue";
import { mount } from "@vue/test-utils";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AppHeader from "~/components/Layout/AppHeader.vue";

const mocks = vi.hoisted(() => ({
  route: {
    path: "/",
  },
}));

mockNuxtImport("useRoute", () => {
  return () => mocks.route;
});

vi.mock("vue-i18n", () => ({
  useI18n: () => ({
    t: (key: string) => key,
  }),
}));

vi.mock("~/composables/usePermissions", () => ({
  usePermissions: () => ({
    isManagement: ref(true),
  }),
}));

const UHeaderStub = defineComponent({
  template: `
    <header class="header-stub">
      <div class="header-left">
        <slot name="left" />
      </div>

      <div class="header-default">
        <slot />
      </div>

      <div class="header-right">
        <slot name="right" />
      </div>

      <div class="header-body">
        <slot name="body" />
      </div>
    </header>
  `,
});

const UNavigationMenuStub = defineComponent({
  props: {
    items: {
      type: Array,
      default: () => [],
    },
    orientation: String,
  },
  template: `
    <nav
      class="navigation-stub"
      :data-orientation="orientation || 'horizontal'"
    >
      <a
        v-for="item in items"
        :key="item.to"
        class="navigation-link"
        :href="item.to"
        :data-active="String(item.active)"
      >
        {{ item.label }}
      </a>
    </nav>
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
  template: '<div class="header-settings-stub" />',
});

describe("AppHeader", () => {
  const mountComponent = () =>
    mount(AppHeader, {
      global: {
        stubs: {
          UHeader: UHeaderStub,
          UNavigationMenu: UNavigationMenuStub,
          NuxtLink: NuxtLinkStub,
          HeaderSettings: HeaderSettingsStub,
        },
        mocks: {
          $t: (key: string) => key,
        },
      },
    });

  beforeEach(() => {
    mocks.route.path = "/";
  });

  it("renders header", () => {
    const wrapper = mountComponent();

    expect(wrapper.find(".header-stub").exists()).toBe(true);
  });

  it("renders logo and links it to the homepage", () => {
    const wrapper = mountComponent();

    const logoLink = wrapper.find(".nuxt-link-stub");

    expect(logoLink.attributes("href")).toBe("/");
    expect(logoLink.find("img").attributes("alt")).toBe("Logo");
    expect(logoLink.text()).toContain("header.title");
  });

  it("renders settings component", () => {
    const wrapper = mountComponent();

    expect(wrapper.find(".header-settings-stub").exists()).toBe(true);
  });

  it("renders desktop and mobile navigation menus", () => {
    const wrapper = mountComponent();
    const navigationMenus = wrapper.findAll(".navigation-stub");

    expect(navigationMenus).toHaveLength(2);

    expect(navigationMenus[0].attributes("data-orientation")).toBe(
      "horizontal",
    );

    expect(navigationMenus[1].attributes("data-orientation")).toBe("vertical");
  });

  it("renders all navigation links", () => {
    const wrapper = mountComponent();
    const navigation = wrapper.find(".header-default");
    const links = navigation.findAll(".navigation-link");

    expect(links).toHaveLength(5);

    expect(links.map((link) => link.text())).toEqual([
      "navigation.dashboard",
      "navigation.projects",
      "navigation.tasks",
      "navigation.users",
      "navigation.meetings",
    ]);

    expect(links.map((link) => link.attributes("href"))).toEqual([
      "/",
      "/projects",
      "/tasks",
      "/users",
      "/meetings",
    ]);
  });

  it("marks dashboard as active on homepage", () => {
    mocks.route.path = "/";

    const wrapper = mountComponent();
    const links = wrapper.find(".header-default").findAll(".navigation-link");

    expect(links[0].attributes("data-active")).toBe("true");
    expect(
      links
        .slice(1)
        .every((link) => link.attributes("data-active") === "false"),
    ).toBe(true);
  });

  it.each([
    ["/projects", 1],
    ["/projects/project-1", 1],
    ["/tasks", 2],
    ["/tasks/task-1", 2],
    ["/users", 3],
    ["/users/user-1", 3],
    ["/meetings", 4],
    ["/meetings/meeting-1", 4],
  ])(
    "marks the corresponding navigation item as active for %s",
    (path, activeIndex) => {
      mocks.route.path = path;

      const wrapper = mountComponent();
      const links = wrapper.find(".header-default").findAll(".navigation-link");

      links.forEach((link, index) => {
        expect(link.attributes("data-active")).toBe(
          String(index === activeIndex),
        );
      });
    },
  );

  it("renders the same navigation links in mobile menu", () => {
    const wrapper = mountComponent();
    const navigationMenus = wrapper.findAll(".navigation-stub");

    const desktopLinks = navigationMenus[0]
      .findAll(".navigation-link")
      .map((link) => link.attributes("href"));

    const mobileLinks = navigationMenus[1]
      .findAll(".navigation-link")
      .map((link) => link.attributes("href"));

    expect(mobileLinks).toEqual(desktopLinks);
  });
});
