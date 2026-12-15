import { computed, defineComponent } from "vue";
import { mount } from "@vue/test-utils";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TasksModel } from "~/composables/api/useTasksApi/types";
import TaskCard from "~/components/Dashboard/TaskCard.vue";

const mocks = vi.hoisted(() => ({
  isManagement: true,
  navigateTo: vi.fn(),
  getTaskStatusLabel: vi.fn((status: string) => `status:${status}`),
  getTaskStatusColors: vi.fn(() => "status-color-class"),
  getTaskTermination: vi.fn(() => ({
    label: "medium",
    color: "warning",
  })),
}));

mockNuxtImport("useI18n", () => {
  return () => ({
    t: (key: string) => key,
  });
});

mockNuxtImport("navigateTo", () => mocks.navigateTo);

vi.mock("~/composables/useStatuses", () => ({
  useStatuses: () => ({
    getTaskStatusLabel: mocks.getTaskStatusLabel,
    getTaskStatusColors: mocks.getTaskStatusColors,
    getTaskTermination: mocks.getTaskTermination,
  }),
}));

vi.mock("~/composables/usePermissions", () => ({
  usePermissions: () => ({
    isManagement: {
      value: mocks.isManagement,
    },
  }),
}));

const UCardStub = defineComponent({
  template: `
    <div class="card-stub">
      <header class="card-header">
        <slot name="header" />
      </header>
      <main class="card-body">
        <slot />
      </main>
      <footer class="card-footer">
        <slot name="footer" />
      </footer>
    </div>
  `,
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

const UIconStub = defineComponent({
  props: {
    name: String,
  },
  template: '<span class="icon-stub" :data-name="name" />',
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

const UAvatarGroupStub = defineComponent({
  props: {
    max: Number,
  },
  template: '<div class="avatar-group-stub"><slot /></div>',
});

const UAvatarStub = defineComponent({
  props: {
    src: String,
    alt: String,
  },
  template: `
    <span
      class="avatar-stub"
      :data-src="src"
      :data-alt="alt"
    />
  `,
});

const UDropdownMenuStub = defineComponent({
  props: {
    items: {
      type: Array,
      default: () => [],
    },
  },
  setup(props) {
    const menuItems = computed(() => props.items.flat() as any[]);

    return {
      menuItems,
    };
  },
  template: `
    <div class="dropdown-stub">
      <slot />
      <div class="dropdown-items">
        <button
          v-for="item in menuItems"
          :key="item.label"
          class="dropdown-item"
          :data-label="item.label"
          @click="item.onSelect?.()"
        >
          {{ item.label }}
        </button>
      </div>
    </div>
  `,
});

describe("TaskCard", () => {
  const createTask = (
    overrides: Partial<TasksModel> = {},
  ): TasksModel => ({
    id: "task-1",
    projectId: "project-1",
    title: "Complete dashboard",
    description: "Finish dashboard implementation",
    status: "in_progress",
    startDate: null,
    endDate: "2025-03-10T12:00:00.000Z",
    createdAt: "2025-03-01T12:00:00.000Z",
    updatedAt: "2025-03-05T12:00:00.000Z",
    assignees: [
      {
        id: "user-1",
        name: "John",
        avatar: "/avatars/john.png",
      },
      {
        id: "user-2",
        name: "Jane",
        avatar: null,
      },
    ],
    ...overrides,
  });

  const mountComponent = (task = createTask()) =>
    mount(TaskCard, {
      props: {
        task,
      },
      global: {
        stubs: {
          UCard: UCardStub,
          UBadge: UBadgeStub,
          UIcon: UIconStub,
          UButton: UButtonStub,
          UAvatarGroup: UAvatarGroupStub,
          UAvatar: UAvatarStub,
          UDropdownMenu: UDropdownMenuStub,
        },
      },
    });

  beforeEach(() => {
    mocks.isManagement = true;

    vi.clearAllMocks();
  });

  it("renders task title and description", () => {
    const wrapper = mountComponent();

    expect(wrapper.text()).toContain("Complete dashboard");
    expect(wrapper.text()).toContain("Finish dashboard implementation");
  });

  it("renders task status label and colors", () => {
    const wrapper = mountComponent();

    expect(wrapper.text()).toContain("status:in_progress");
    expect(wrapper.find(".badge-stub").classes()).toContain(
      "status-color-class",
    );

    expect(mocks.getTaskStatusLabel).toHaveBeenCalledWith("in_progress");
    expect(mocks.getTaskStatusColors).toHaveBeenCalledWith("in_progress");
  });

  it("renders formatted deadline", () => {
    const wrapper = mountComponent();

    expect(wrapper.text()).toContain("2025/03/10");
  });

  it("renders fallback text when task has no deadline", () => {
    const wrapper = mountComponent(
      createTask({
        endDate: null,
      }),
    );

    expect(wrapper.text()).toContain(
      "dashboard.taskActivity.noDueDate",
    );
    expect(mocks.getTaskTermination).toHaveBeenCalledWith(null);
  });

  it("renders priority badge for incomplete tasks", () => {
    const wrapper = mountComponent();

    const badges = wrapper.findAll(".badge-stub");

    expect(badges).toHaveLength(2);
    expect(badges[1].attributes("data-color")).toBe("warning");

    expect(wrapper.text()).toContain(
      "dashboard.taskActivity.priority.medium",
    );
  });

  it("does not render priority badge for completed tasks", () => {
    const wrapper = mountComponent(
      createTask({
        status: "completed",
      }),
    );

    expect(wrapper.findAll(".badge-stub")).toHaveLength(1);
    expect(mocks.getTaskTermination).not.toHaveBeenCalled();
  });

  it("renders task assignees", () => {
    const wrapper = mountComponent();

    const avatars = wrapper.findAll(".avatar-stub");

    expect(avatars).toHaveLength(2);

    expect(avatars[0].attributes("data-src")).toBe(
      "/avatars/john.png",
    );
    expect(avatars[0].attributes("data-alt")).toBe("John");

    expect(avatars[1].attributes("data-src")).toBeUndefined();
    expect(avatars[1].attributes("data-alt")).toBe("Jane");
  });

  it("renders view details action for management users", () => {
    const wrapper = mountComponent();

    expect(wrapper.text()).toContain(
      "dashboard.taskActivity.actions.viewDetails",
    );
  });

  it("renders delete action for management users", () => {
    const wrapper = mountComponent();

    expect(wrapper.text()).toContain(
      "dashboard.taskActivity.actions.deleteTask",
    );
  });

  it("does not render delete action for non-management users", () => {
    mocks.isManagement = false;

    const wrapper = mountComponent();

    expect(wrapper.text()).toContain(
      "dashboard.taskActivity.actions.viewDetails",
    );

    expect(wrapper.text()).not.toContain(
      "dashboard.taskActivity.actions.deleteTask",
    );
  });

  it("navigates to task details when view details is selected", async () => {
    const wrapper = mountComponent();

    await wrapper
      .find('[data-label="dashboard.taskActivity.actions.viewDetails"]')
      .trigger("click");

    expect(mocks.navigateTo).toHaveBeenCalledWith("/tasks/task-1");
  });

  it("emits deleteTask with task ID when delete action is selected", async () => {
    const wrapper = mountComponent();

    await wrapper
      .find('[data-label="dashboard.taskActivity.actions.deleteTask"]')
      .trigger("click");

    expect(wrapper.emitted("deleteTask")).toEqual([["task-1"]]);
  });
});