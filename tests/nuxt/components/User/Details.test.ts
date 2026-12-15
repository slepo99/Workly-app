import { defineComponent } from "vue";
import { mount } from "@vue/test-utils";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { describe, expect, it, vi } from "vitest";
import type { UserModel } from "~/composables/api/useUsersApi/types";
import { formatDate } from "~/utils/date";
import { ROLES } from "~/constants/roles";
import UserDetails from "~/components/User/Details.vue";

mockNuxtImport("useI18n", () => {
  return () => ({
    t: (key: string) => key,
  });
});

const USeparatorStub = defineComponent({
  props: {
    orientation: String,
    color: String,
  },
  template: '<div class="separator-stub" />',
});

const UIconStub = defineComponent({
  props: {
    name: String,
  },
  template: '<span class="icon-stub" :data-name="name" />',
});

describe("User/Details", () => {
  const createUser = (
    overrides: Partial<UserModel> = {},
  ): UserModel => ({
    id: "user-1",
    name: "John Doe",
    email: "john@example.com",
    role: ROLES.MANAGER,
    position: "Frontend Developer",
    avatar: "/avatars/john.png",
    createdAt: "2025-03-10T12:00:00.000Z",
    ...overrides,
  });

  const mountComponent = (user: UserModel = createUser()) =>
    mount(UserDetails, {
      props: {
        user,
      },
      global: {
        stubs: {
          USeparator: USeparatorStub,
          UIcon: UIconStub,
        },
      },
    });

  it("renders details heading", () => {
    const wrapper = mountComponent();

    expect(wrapper.text()).toContain("users.detail.details");
  });

  it("renders user role", () => {
    const wrapper = mountComponent();

    expect(wrapper.text()).toContain("users.detail.role");
    expect(wrapper.text()).toContain("users.roles.manager");
  });

  it("renders admin role", () => {
    const wrapper = mountComponent(
      createUser({
        role: ROLES.ADMIN,
      }),
    );

    expect(wrapper.text()).toContain("users.roles.admin");
  });

  it("renders superadmin role", () => {
    const wrapper = mountComponent(
      createUser({
        role: ROLES.SUPERADMIN,
      }),
    );

    expect(wrapper.text()).toContain("users.roles.superadmin");
  });

  it("renders user email", () => {
    const wrapper = mountComponent();

    expect(wrapper.text()).toContain("john@example.com");
    expect(wrapper.text()).toContain("users.detail.email");
  });

  it("renders user position", () => {
    const wrapper = mountComponent();

    expect(wrapper.text()).toContain("Frontend Developer");
    expect(wrapper.text()).toContain("users.detail.position");
  });

  it("renders fallback when user has no position", () => {
    const wrapper = mountComponent(
      createUser({
        position: null,
      }),
    );

    expect(wrapper.text()).toContain("users.detail.noPosition");
    expect(wrapper.text()).not.toContain("Frontend Developer");
  });

  it("renders formatted user creation date", () => {
    const user = createUser();
    const wrapper = mountComponent(user);

    expect(wrapper.text()).toContain(formatDate(user.createdAt));
    expect(wrapper.text()).toContain("users.detail.joinedAt");
  });

  it("renders all expected icons", () => {
    const wrapper = mountComponent();

    const icons = wrapper.findAll(".icon-stub");

    expect(icons).toHaveLength(4);

    expect(icons.map((icon) => icon.attributes("data-name"))).toEqual([
      "i-lucide-user",
      "i-lucide-mail",
      "i-lucide-user-shield",
      "i-lucide-calendar",
    ]);
  });

  it("renders separators between detail sections", () => {
    const wrapper = mountComponent();

    expect(wrapper.findAll(".separator-stub")).toHaveLength(5);
  });
});