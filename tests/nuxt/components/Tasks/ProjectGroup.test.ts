import { defineComponent } from "vue";
import { mount } from "@vue/test-utils";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type {
  TasksModel,
  GroupedTasksProjectModel,
} from "~/composables/api/useTasksApi/types";
import { formatDateShort } from "~/utils/date";
import ProjectGroup from "~/components/Tasks/ProjectGroup.vue";

const mocks = vi.hoisted(() => ({
  t: vi.fn((key: string, params?: Record<string, unknown>) =>
    params ? `${key}:${JSON.stringify(params)}` : key,
  ),
  navigateTo: vi.fn(),
  getProgressColor: vi.fn(() => "success"),
  getTaskStatusLabel: vi.fn((status: string) => `status:${status}`),
  getTaskStatusBageColor: vi.fn((status: string) => `color:${status}`),
  getTaskTermination: vi.fn(() => ({
    label: "medium",
    color: "warning",
  })),
}));

mockNuxtImport("useI18n", () => {
  return () => ({
    t: mocks.t,
  });
});

mockNuxtImport("navigateTo", () => mocks.navigateTo);
mockNuxtImport("getProgressColor", () => mocks.getProgressColor);

vi.mock("~/composables/useStatuses", () => ({
  useStatuses: () => ({
    getTaskStatusLabel: mocks.getTaskStatusLabel,
    getTaskStatusBageColor: mocks.getTaskStatusBageColor,
    getTaskTermination: mocks.getTaskTermination,
  }),
}));

const UCollapsibleStub = defineComponent({
  props: {
    open: Boolean,
  },
  emits: ["update:open"],
  template: `
    <div class="collapsible-stub" :data-open="open">
      <slot />
      <slot name="content" />
    </div>
  `,
});

const UIAppImageStub = defineComponent({
  props: {
    src: String,
    alt: String,
    imageSize: String,
    placeholderSize: String,
    iconSize: String,
    fallbackIcon: String,
    shape: String,
  },
  template: `
    <span
      class="app-image-stub"
      :data-src="src"
      :data-alt="alt"
      :data-fallback-icon="fallbackIcon"
      :data-shape="shape"
    />
  `,
});

const UProgressStub = defineComponent({
  props: {
    modelValue: Number,
    max: Number,
    color: String,
    size: String,
  },
  template: `
    <div
      class="progress-stub"
      :data-value="modelValue"
      :data-max="max"
      :data-color="color"
    >
      <slot name="status" :percent="modelValue" />
    </div>
  `,
});

const UButtonStub = defineComponent({
  props: {
    icon: String,
    variant: String,
    color: String,
  },
  template: `
    <button
      class="button-stub"
      :data-icon="icon"
      v-bind="$attrs"
    >
      <slot />
    </button>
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

const UIconStub = defineComponent({
  props: {
    name: String,
  },
  template: '<span class="icon-stub" :data-name="name" />',
});

describe("Tasks/ProjectGroup", () => {
  const createTask = (
    overrides: Partial<TasksModel> = {},
  ): TasksModel => ({
    id: "task-1",
    projectId: "project-1",
    title: "Implement dashboard",
    description: "Dashboard functionality",
    status: "in_progress",
    startDate: "2025-03-10T09:00:00.000Z",
    endDate: "2025-03-12T17:00:00.000Z",
    createdAt: "2025-03-01T12:00:00.000Z",
    updatedAt: "2025-03-05T12:00:00.000Z",
    assignees: [
      {
        id: "user-1",
        name: "John Doe",
        avatar: "/avatars/john.png",
      },
    ],
    ...overrides,
  });

  const createProjectGroup = (
    overrides: Partial<GroupedTasksProjectModel> = {},
  ): GroupedTasksProjectModel => ({
    id: "project-1",
    name: "Workly",
    description: "Project management application",
    status: "active",
    createdAt: "2025-03-01T12:00:00.000Z",
    updatedAt: "2025-03-05T12:00:00.000Z",
    image: "/images/workly.png",
    tasks: [
      createTask(),
      createTask({
        id: "task-2",
        title: "Fix authentication",
        status: "completed",
      }),
    ],
    ...overrides,
  });

  const mountComponent = (
    groupedTasks: GroupedTasksProjectModel = createProjectGroup(),
  ) =>
    mount(ProjectGroup, {
      props: {
        groupedTasks,
      },
      global: {
        stubs: {
          UCollapsible: UCollapsibleStub,
          UIAppImage: UIAppImageStub,
          UProgress: UProgressStub,
          UButton: UButtonStub,
          UBadge: UBadgeStub,
          UAvatarGroup: UAvatarGroupStub,
          UAvatar: UAvatarStub,
          UIcon: UIconStub,
        },
      },
    });

  beforeEach(() => {
    vi.clearAllMocks();

    mocks.getTaskStatusLabel.mockImplementation(
      (status) => `status:${status}`,
    );

    mocks.getTaskStatusBageColor.mockImplementation(
      (status) => `color:${status}`,
    );

    mocks.getProgressColor.mockReturnValue("success");

    mocks.getTaskTermination.mockReturnValue({
      label: "medium",
      color: "warning",
    });
  });

  it("renders project name", () => {
    const wrapper = mountComponent();

    expect(wrapper.text()).toContain("Workly");
  });

  it("passes project image data to UIAppImage", () => {
    const wrapper = mountComponent();

    const image = wrapper.findComponent(UIAppImageStub);

    expect(image.props("src")).toBe("/images/workly.png");
    expect(image.props("alt")).toBe("Workly");
    expect(image.props("fallbackIcon")).toBe("i-lucide-image");
    expect(image.props("shape")).toBe("rounded");
  });

  it("renders completed and total task counts", () => {
    const wrapper = mountComponent();

    expect(wrapper.text()).toContain(
      'tasks.group.progressCount:{"completed":1,"total":2}',
    );
  });

  it("calculates project completion percentage", () => {
    const wrapper = mountComponent();

    const progressBars = wrapper.findAll(".progress-stub");

    expect(progressBars).toHaveLength(2);

    for (const progress of progressBars) {
      expect(progress.attributes("data-value")).toBe("50");
      expect(progress.attributes("data-max")).toBe("100");
      expect(progress.attributes("data-color")).toBe("success");
    }

    expect(mocks.getProgressColor).toHaveBeenCalledWith(50);
  });

  it("renders zero progress when project has no tasks", () => {
    const wrapper = mountComponent(
      createProjectGroup({
        tasks: [],
      }),
    );

    const progressBars = wrapper.findAll(".progress-stub");

    expect(progressBars).toHaveLength(2);
    expect(progressBars[0].attributes("data-value")).toBe("0");
    expect(progressBars[1].attributes("data-value")).toBe("0");

    expect(wrapper.text()).toContain(
      'tasks.group.progressCount:{"completed":0,"total":0}',
    );
  });

  it("renders every task in the group", () => {
    const wrapper = mountComponent();

    expect(wrapper.text()).toContain("Implement dashboard");
    expect(wrapper.text()).toContain("Fix authentication");

    expect(wrapper.findAll(".transition-colors")).toHaveLength(2);
  });

  it("renders task status labels and colors", () => {
    const wrapper = mountComponent();

    const badges = wrapper.findAll(".badge-stub");

    expect(badges[0].text()).toBe("status:in_progress");
    expect(badges[0].attributes("data-color")).toBe("color:in_progress");

    expect(badges[2].text()).toBe("status:completed");
    expect(badges[2].attributes("data-color")).toBe("color:completed");

    expect(mocks.getTaskStatusLabel).toHaveBeenCalledWith("in_progress");
    expect(mocks.getTaskStatusLabel).toHaveBeenCalledWith("completed");
  });

  it("renders task deadline and termination label", () => {
    const task = createTask();

    const wrapper = mountComponent(
      createProjectGroup({
        tasks: [task],
      }),
    );

    expect(wrapper.text()).toContain(formatDateShort(task.endDate));
    expect(wrapper.text()).toContain("tasks.group.deadline.medium");

    expect(mocks.getTaskTermination).toHaveBeenCalledWith(task.endDate);

    const deadlineBadge = wrapper.findAll(".badge-stub")[1];

    expect(deadlineBadge.attributes("data-color")).toBe("warning");
  });

  it("does not render deadline when task has no end date", () => {
    const wrapper = mountComponent(
      createProjectGroup({
        tasks: [
          createTask({
            endDate: null,
          }),
        ],
      }),
    );

    expect(wrapper.text()).not.toContain("tasks.group.deadline.medium");
    expect(mocks.getTaskTermination).not.toHaveBeenCalled();

    expect(wrapper.findAll(".badge-stub")).toHaveLength(1);
  });

  it("renders assignee avatars", () => {
    const wrapper = mountComponent();

    const avatars = wrapper.findAll(".avatar-stub");

    expect(avatars).toHaveLength(2);
    expect(avatars[0].attributes("data-src")).toBe("/avatars/john.png");
    expect(avatars[0].attributes("data-alt")).toBe("John Doe");
  });

  it("renders an empty avatar group when task has no assignees", () => {
    const wrapper = mountComponent(
      createProjectGroup({
        tasks: [
          createTask({
            assignees: [],
          }),
        ],
      }),
    );

    expect(wrapper.find(".avatar-group-stub").exists()).toBe(true);
    expect(wrapper.findAll(".avatar-stub")).toHaveLength(0);
  });

  it("sets maximum visible assignee avatars", () => {
    const wrapper = mountComponent();

    const groups = wrapper.findAllComponents(UAvatarGroupStub);

    expect(groups).toHaveLength(2);
    expect(groups[0].props("max")).toBe(3);
  });

  it("renders collapsed state initially", () => {
    const wrapper = mountComponent();

    expect(wrapper.find(".collapsible-stub").attributes("data-open")).toBe(
      "false",
    );

    expect(
      wrapper.find('[data-icon="i-lucide-chevron-down"]').exists(),
    ).toBe(true);
  });

  it("navigates to task when task row is clicked", async () => {
    const wrapper = mountComponent();

    await wrapper.findAll(".transition-colors")[0].trigger("click");

    expect(mocks.navigateTo).toHaveBeenCalledWith("/tasks/task-1");
  });

  it("renders deadline icon when task has an end date", () => {
    const wrapper = mountComponent();

    expect(
      wrapper.find('[data-name="i-lucide-calendar-clock"]').exists(),
    ).toBe(true);
  });
});