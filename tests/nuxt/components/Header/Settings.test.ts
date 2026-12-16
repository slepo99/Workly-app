import { defineComponent } from "vue";
import { mount } from "@vue/test-utils";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";
import HeaderSettings from "~/components/Header/Settings.vue";

const mocks = vi.hoisted(() => ({
  colorMode: {
    preference: "system" as string,
  },
  locale: "en",
  setLocale: vi.fn(),
  navigateTo: vi.fn(),
  authStore: {
    isAuthenticated: false,
    user: null as {
      id: string;
      name: string;
      avatar: string | null;
    } | null,
    logout: vi.fn(),
  },
}));

vi.mock("vue-i18n", () => ({
  useI18n: () => ({
    t: (key: string) => key,
    locale: mocks.locale,
    setLocale: mocks.setLocale,
  }),
}));

vi.mock("~/stores/auth", () => ({
  useAuthStore: () => mocks.authStore,
}));

mockNuxtImport("useColorMode", () => {
  return () => mocks.colorMode;
});

mockNuxtImport("navigateTo", () => mocks.navigateTo);

const UDropdownMenuStub = defineComponent({
  props: {
    items: {
      type: Array,
      default: () => [],
    },
    ui: Object,
  },
  template: `
    <div class="dropdown-stub">
      <slot />
      <slot name="theme" />
      <slot name="language" />
    </div>
  `,
});

const UButtonStub = defineComponent({
  props: {
    icon: String,
    variant: String,
    color: String,
    size: String,
  },
  emits: ["click"],
  template: `
    <button
      class="button-stub"
      :data-icon="icon"
      :data-variant="variant"
      :data-color="color"
      @click="$emit('click', $event)"
    >
      <slot />
    </button>
  `,
});

const UFieldGroupStub = defineComponent({
  template: `
    <div class="field-group-stub">
      <slot />
    </div>
  `,
});

describe("HeaderSettings", () => {
  const mountComponent = () =>
    mount(HeaderSettings, {
      global: {
        stubs: {
          UDropdownMenu: UDropdownMenuStub,
          UButton: UButtonStub,
          UFieldGroup: UFieldGroupStub,
        },
      },
    });

  beforeEach(() => {
    mocks.colorMode.preference = "system";
    mocks.locale = "en";

    mocks.setLocale.mockReset();
    mocks.navigateTo.mockReset();

    mocks.authStore.isAuthenticated = false;
    mocks.authStore.user = null;
    mocks.authStore.logout.mockReset();
  });

  it("renders settings dropdown", () => {
    const wrapper = mountComponent();

    expect(wrapper.find(".dropdown-stub").exists()).toBe(true);

    expect(wrapper.find('[data-icon="i-lucide-settings"]').exists()).toBe(true);
  });

  it("renders current theme", () => {
    const wrapper = mountComponent();

    expect(wrapper.text()).toContain("header.settings.theme.system");
  });

  it("uses correct variants for current theme", () => {
    const wrapper = mountComponent();

    expect(
      wrapper.find('[data-icon="i-lucide-moon"]').attributes("data-variant"),
    ).toBe("ghost");

    expect(
      wrapper.find('[data-icon="i-lucide-sun"]').attributes("data-variant"),
    ).toBe("ghost");

    expect(
      wrapper.find('[data-icon="i-lucide-monitor"]').attributes("data-variant"),
    ).toBe("solid");
  });

  it("changes theme to dark", async () => {
    const wrapper = mountComponent();

    await wrapper.find('[data-icon="i-lucide-moon"]').trigger("click");

    expect(mocks.colorMode.preference).toBe("dark");
  });

  it("changes theme to light", async () => {
    const wrapper = mountComponent();

    await wrapper.find('[data-icon="i-lucide-sun"]').trigger("click");

    expect(mocks.colorMode.preference).toBe("light");
  });

  it("changes theme to system", async () => {
    mocks.colorMode.preference = "dark";

    const wrapper = mountComponent();

    await wrapper.find('[data-icon="i-lucide-monitor"]').trigger("click");

    expect(mocks.colorMode.preference).toBe("system");
  });

  it("renders language selection buttons", () => {
    const wrapper = mountComponent();

    expect(wrapper.text()).toContain("UA");
    expect(wrapper.text()).toContain("EN");

    expect(wrapper.text()).toContain("header.settings.language");
  });

  it("sets Ukrainian locale when UA button is clicked", async () => {
    const wrapper = mountComponent();

    await wrapper
      .findAll("button")
      .find((button) => button.text() === "UA")!
      .trigger("click");

    expect(mocks.setLocale).toHaveBeenCalledWith("uk");
  });

  it("sets English locale when EN button is clicked", async () => {
    const wrapper = mountComponent();

    await wrapper
      .findAll("button")
      .find((button) => button.text() === "EN")!
      .trigger("click");

    expect(mocks.setLocale).toHaveBeenCalledWith("en");
  });

  it("does not render profile and logout items for unauthenticated users", () => {
    const wrapper = mountComponent();

    const items = wrapper
      .findComponent(UDropdownMenuStub)
      .props("items") as any[][];

    const labels = items.flat().map((item) => item.label);

    expect(labels).toContain("header.settings.theme.theme");
    expect(labels).toContain("header.settings.language");

    expect(labels).not.toContain("header.settings.logout");
    expect(labels).not.toContain("header.settings.profile");
  });

  it("renders profile and logout items for authenticated users", () => {
    mocks.authStore.isAuthenticated = true;
    mocks.authStore.user = {
      id: "user-1",
      name: "John Doe",
      avatar: "/avatars/john.png",
    };

    const wrapper = mountComponent();

    const items = wrapper
      .findComponent(UDropdownMenuStub)
      .props("items") as any[][];

    const profileItem = items[0][0];
    const logoutItem = items[2][0];

    expect(profileItem.label).toBe("John Doe");
    expect(profileItem.avatar.src).toBe("/avatars/john.png");

    expect(logoutItem.label).toBe("header.settings.logout");
    expect(logoutItem.color).toBe("error");
  });

  it("uses fallback profile label when user has no name", () => {
    mocks.authStore.isAuthenticated = true;
    mocks.authStore.user = {
      id: "user-1",
      name: "",
      avatar: null,
    };

    const wrapper = mountComponent();

    const items = wrapper
      .findComponent(UDropdownMenuStub)
      .props("items") as any[][];

    expect(items[0][0].label).toBe("header.settings.profile");
    expect(items[0][0].avatar.src).toBeUndefined();
  });

  it("navigates to user profile when profile item is selected", () => {
    mocks.authStore.isAuthenticated = true;
    mocks.authStore.user = {
      id: "user-1",
      name: "John Doe",
      avatar: null,
    };

    const wrapper = mountComponent();

    const items = wrapper
      .findComponent(UDropdownMenuStub)
      .props("items") as any[][];

    items[0][0].onSelect();

    expect(mocks.navigateTo).toHaveBeenCalledWith("/users/user-1");
  });

  it("logs out and navigates to login when logout item is selected", async () => {
    mocks.authStore.isAuthenticated = true;
    mocks.authStore.user = {
      id: "user-1",
      name: "John Doe",
      avatar: null,
    };

    mocks.authStore.logout.mockResolvedValue(undefined);

    const wrapper = mountComponent();

    const items = wrapper
      .findComponent(UDropdownMenuStub)
      .props("items") as any[][];

    await items[2][0].onSelect();

    expect(mocks.authStore.logout).toHaveBeenCalledTimes(1);
    expect(mocks.navigateTo).toHaveBeenCalledWith("/login");

    expect(mocks.authStore.logout.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.navigateTo.mock.invocationCallOrder[0],
    );
  });
});
