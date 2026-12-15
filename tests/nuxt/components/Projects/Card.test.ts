import { defineComponent } from "vue";
import { mount } from "@vue/test-utils";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ProjectModel } from "~/composables/api/useProjectsApi/types";
import Card from "~/components/Projects/Card.vue";

const mocks = vi.hoisted(() => ({
  navigateTo: vi.fn(),
  getProjectStatusColor: vi.fn(() => "success"),
  getProjectStatusLabel: vi.fn(() => "Active"),
  getProgressColor: vi.fn(() => "success"),
}));

mockNuxtImport("navigateTo", () => mocks.navigateTo);

mockNuxtImport("getProgressColor", () => mocks.getProgressColor);

vi.mock("~/composables/useStatuses", () => ({
  useStatuses: () => ({
    getProjectStatusColor: mocks.getProjectStatusColor,
    getProjectStatusLabel: mocks.getProjectStatusLabel,
  }),
}));

const UCardStub = defineComponent({
  props: {
    ui: Object,
  },
  emits: ["click"],
  template: `
    <div class="card-stub" @click="$emit('click', $event)">
      <header class="card-header">
        <slot name="header" />
      </header>

      <main class="card-body">
        <slot />
      </main>
    </div>
  `,
});

const UIconStub = defineComponent({
  props: {
    name: String,
  },
  template: '<span class="icon-stub" :data-name="name" />',
});

const UBadgeStub = defineComponent({
  props: {
    color: String,
  },
  template: `
    <span class="badge-stub" :data-color="color">
      <slot />
    </span>
  `,
});

const UProgressStub = defineComponent({
  props: {
    modelValue: Number,
    max: Number,
    color: String,
  },
  template: `
    <div
      class="progress-stub"
      :data-model-value="modelValue"
      :data-max="max"
      :data-color="color"
    />
  `,
});

describe("Projects/Card", () => {
  const createProject = (
    overrides: Partial<ProjectModel> = {},
  ): ProjectModel => ({
    id: "project-1",
    name: "Workly",
    description: "Project management application",
    status: "active",
    createdAt: "2025-03-01T12:00:00.000Z",
    completionPercent: 65,
    tasksCount: 12,
    image: "/images/workly.png",
    updatedAt: "2025-03-05T12:00:00.000Z",
    ...overrides,
  });

  const mountComponent = (project = createProject()) =>
    mount(Card, {
      props: {
        project,
      },
      global: {
        stubs: {
          UCard: UCardStub,
          UIcon: UIconStub,
          UBadge: UBadgeStub,
          UProgress: UProgressStub,
        },
      },
    });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders project name and description", () => {
    const wrapper = mountComponent();

    expect(wrapper.text()).toContain("Workly");
    expect(wrapper.text()).toContain(
      "Project management application",
    );
  });

  it("renders project image when image is provided", () => {
    const wrapper = mountComponent();

    const image = wrapper.find(".card-header img");

    expect(image.exists()).toBe(true);
    expect(image.attributes("src")).toBe("/images/workly.png");
    expect(image.attributes("alt")).toBe("Workly");
  });

  it("renders image placeholder when project has no image", () => {
    const wrapper = mountComponent(
      createProject({
        image: "",
      }),
    );

    expect(wrapper.find(".card-header img").exists()).toBe(false);

    expect(
      wrapper
        .find(".card-header .icon-stub")
        .attributes("data-name"),
    ).toBe("i-lucide-image");
  });

  it("renders project status label and color", () => {
    const wrapper = mountComponent();

    const badge = wrapper.find(".badge-stub");

    expect(badge.text()).toBe("Active");
    expect(badge.attributes("data-color")).toBe("success");

    expect(mocks.getProjectStatusColor).toHaveBeenCalledWith("active");
    expect(mocks.getProjectStatusLabel).toHaveBeenCalledWith("active");
  });

  it("renders project tasks count", () => {
    const wrapper = mountComponent();

    expect(wrapper.text()).toContain("12");

    expect(
      wrapper.find('[data-name="i-lucide-clipboard-check"]').exists(),
    ).toBe(true);
  });

  it("renders project completion percentage", () => {
    const wrapper = mountComponent();

    expect(wrapper.text()).toContain("65%");
  });

  it("passes completion percentage to UProgress", () => {
    const wrapper = mountComponent();

    const progress = wrapper.find(".progress-stub");

    expect(progress.attributes("data-model-value")).toBe("65");
    expect(progress.attributes("data-max")).toBe("100");
    expect(progress.attributes("data-color")).toBe("success");

    expect(mocks.getProgressColor).toHaveBeenCalledWith(65);
  });

  it("uses project ID to navigate when card is clicked", async () => {
    const wrapper = mountComponent();

    await wrapper.find(".card-stub").trigger("click");

    expect(mocks.navigateTo).toHaveBeenCalledWith("/projects/project-1");
  });
});