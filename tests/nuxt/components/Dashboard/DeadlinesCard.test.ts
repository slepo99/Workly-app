import { defineComponent } from "vue";
import { mount } from "@vue/test-utils";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { describe, expect, it, vi } from "vitest";
import DeadlinesCard from "~/components/Dashboard/DeadlinesCard.vue";

const mocks = vi.hoisted(() => ({
  t: vi.fn((key: string) => key),
}));

mockNuxtImport("useI18n", () => {
  return () => ({
    t: mocks.t,
  });
});

const UCardStub = defineComponent({
  template: `
    <div class="card-stub">
      <div class="card-header">
        <slot name="header" />
      </div>
      <div class="card-body">
        <slot />
      </div>
    </div>
  `,
});

const UButtonStub = defineComponent({
  props: {
    icon: String,
    ariaLabel: String,
  },
  emits: ["click"],
  template: `
    <button
      class="button-stub"
      :data-icon="icon"
      :aria-label="ariaLabel"
      @click="$emit('click')"
    >
      <slot />
    </button>
  `,
});

const UIconStub = defineComponent({
  props: {
    name: String,
  },
  template: '<span class="icon-stub" :data-name="name" />',
});

describe("DeadlinesCard", () => {
  const createTask = (overrides = {}) => ({
    id: "task-1",
    projectId: "project-1",
    title: "Complete dashboard",
    description: "Finish dashboard implementation",
    status: "pending" as const,
    startDate: null,
    endDate: "2025-03-10T12:00:00.000Z" as string | null,
    createdAt: "2025-03-01T12:00:00.000Z",
    updatedAt: "2025-03-05T12:00:00.000Z",
    assignees: [],
    ...overrides,
  });

  const mountComponent = (tasks: ReturnType<typeof createTask>[] = []) =>
    mount(DeadlinesCard, {
      props: {
        tasks,
      },
      global: {
        stubs: {
          UCard: UCardStub,
          UButton: UButtonStub,
          UIcon: UIconStub,
        },
      },
    });

  it("renders card title", () => {
    const wrapper = mountComponent();

    expect(wrapper.text()).toContain("dashboard.upcomingDeadlines.title");
  });

  it("renders empty state when there are no tasks", () => {
    const wrapper = mountComponent();

    expect(wrapper.text()).toContain("dashboard.upcomingDeadlines.empty");
    expect(wrapper.find(".card-body").findAll(".rounded-lg")).toHaveLength(0);
  });

  it("renders all provided tasks", () => {
    const wrapper = mountComponent([
      createTask(),
      createTask({
        id: "task-2",
        title: "Fix authentication",
      }),
    ]);

    expect(wrapper.text()).toContain("Complete dashboard");
    expect(wrapper.text()).toContain("Fix authentication");
  });

  it("formats task deadline", () => {
    const wrapper = mountComponent([createTask()]);

    expect(wrapper.text()).toContain("2025/03/10");
  });

  it("does not render date when task has no endDate", () => {
    const wrapper = mountComponent([
      createTask({
        endDate: null,
      }),
    ]);

    expect(wrapper.text()).toContain("Complete dashboard");
    expect(wrapper.text()).not.toContain("2025/03/10");
  });

  it("emits scrollToTasks when header button is clicked", async () => {
    const wrapper = mountComponent();

    await wrapper.find(".card-header button").trigger("click");

    expect(wrapper.emitted("scrollToTasks")).toHaveLength(1);
  });
});
