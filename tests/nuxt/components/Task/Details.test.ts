import { defineComponent } from "vue";
import { mount } from "@vue/test-utils";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TasksModel } from "~/composables/api/useTasksApi/types";
import type { ProjectModel } from "~/composables/api/useProjectsApi/types";
import { formatDateShort } from "~/utils/date";
import Details from "~/components/Task/Details.vue";

const mocks = vi.hoisted(() => ({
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

vi.mock("~/composables/useStatuses", () => ({
  useStatuses: () => ({
    getTaskTermination: mocks.getTaskTermination,
  }),
}));

const UCardStub = defineComponent({
  template: '<div class="card-stub"><slot /></div>',
});

const USeparatorStub = defineComponent({
  template: '<div class="separator-stub" />',
});

const UIconStub = defineComponent({
  props: {
    name: String,
  },
  template: '<span class="icon-stub" :data-name="name" />',
});

const UAvatarStub = defineComponent({
  props: {
    src: String,
    alt: String,
    size: String,
  },
  template: `
    <span
      class="avatar-stub"
      :data-src="src"
      :data-alt="alt"
      :data-size="size"
    />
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

const UISmallStatStub = defineComponent({
  template: `
    <div class="small-stat-stub">
      <div class="stat-icon">
        <slot name="icon" />
      </div>
      <div class="stat-title">
        <slot name="title" />
      </div>
      <div class="stat-value">
        <slot name="value" />
      </div>
    </div>
  `,
});

describe("Task/Details", () => {
  const createTask = (
    overrides: Partial<TasksModel> = {},
  ): TasksModel => ({
    id: "task-1",
    projectId: "project-1",
    title: "Implement dashboard",
    description: "Complete dashboard functionality",
    status: "in_progress",
    startDate: "2025-03-10T09:00:00.000Z",
    endDate: "2025-03-12T17:00:00.000Z",
    createdAt: "2025-03-01T12:00:00.000Z",
    updatedAt: "2025-03-05T12:00:00.000Z",
    assignees: [
      {
        id: "user-1",
        name: "john doe",
        avatar: "/avatars/john.png",
      },
      {
        id: "user-2",
        name: "jane doe",
        avatar: null,
      },
    ],
    ...overrides,
  });

  const createProject = (
    overrides: Partial<ProjectModel> = {},
  ): ProjectModel => ({
    id: "project-1",
    name: "Workly",
    description: "Project management application",
    status: "active",
    createdAt: "2025-03-01T12:00:00.000Z",
    updatedAt: "2025-03-05T12:00:00.000Z",
    completionPercent: 65,
    tasksCount: 12,
    image: "/images/workly.png",
    ...overrides,
  });

  const mountComponent = (
    options: {
      task?: TasksModel;
      project?: ProjectModel | null;
    } = {},
  ) =>
    mount(Details, {
      props: {
        task: options.task ?? createTask(),
        project:
          options.project === undefined
            ? createProject()
            : options.project,
      },
      global: {
        stubs: {
          UCard: UCardStub,
          USeparator: USeparatorStub,
          UIcon: UIconStub,
          UAvatar: UAvatarStub,
          UBadge: UBadgeStub,
          UISmallStat: UISmallStatStub,
        },
      },
    });

  beforeEach(() => {
    vi.clearAllMocks();

    mocks.getTaskTermination.mockReturnValue({
      label: "medium",
      color: "warning",
    });
  });

  it("renders task description", () => {
    const wrapper = mountComponent();

    expect(wrapper.text()).toContain("Complete dashboard functionality");
    expect(wrapper.text()).toContain("tasks.detail.description");
  });

  it("does not render description when it is empty", () => {
    const wrapper = mountComponent({
      task: createTask({
        description: "",
      }),
    });

    expect(wrapper.text()).not.toContain(
      "Complete dashboard functionality",
    );
  });

  it("renders assignees with capitalized names", () => {
    const wrapper = mountComponent();

    expect(wrapper.text()).toContain("John Doe");
    expect(wrapper.text()).toContain("Jane Doe");

    const avatars = wrapper.findAll(".avatar-stub");

    expect(avatars).toHaveLength(2);

    expect(avatars[0].attributes("data-src")).toBe(
      "/avatars/john.png",
    );
    expect(avatars[0].attributes("data-alt")).toBe("john doe");
    expect(avatars[0].attributes("data-size")).toBe("lg");

    expect(avatars[1].attributes("data-src")).toBeUndefined();
  });

  it("renders empty assignees list", () => {
    const wrapper = mountComponent({
      task: createTask({
        assignees: [],
      }),
    });

    expect(wrapper.findAll(".avatar-stub")).toHaveLength(0);
  });

  it("emits navigateToUser when an assignee is clicked", async () => {
    const wrapper = mountComponent();

    const assignees = wrapper.findAll(".group");

    await assignees[0].trigger("click");

    expect(wrapper.emitted("navigateToUser")).toEqual([
      ["user-1"],
    ]);
  });

  it("renders project name and image", () => {
    const wrapper = mountComponent();

    const image = wrapper.find("img");

    expect(image.exists()).toBe(true);
    expect(image.attributes("src")).toBe("/images/workly.png");
    expect(image.attributes("alt")).toBe(
      "tasks.detail.projectImageAlt",
    );

    expect(wrapper.text()).toContain("Workly");
  });

  it("renders image placeholder when project has no image", () => {
    const wrapper = mountComponent({
      project: createProject({
        image: "",
      }),
    });

    expect(wrapper.find("img").exists()).toBe(false);

    expect(
      wrapper.find('[data-name="i-lucide-image"]').exists(),
    ).toBe(true);
  });

  it("does not render project when project is null", () => {
    const wrapper = mountComponent({
      project: null,
    });

    expect(wrapper.text()).toContain("tasks.detail.project");
    expect(wrapper.text()).not.toContain("Workly");
    expect(wrapper.find("img").exists()).toBe(false);
  });

  it("emits navigateToProject when project is clicked", async () => {
    const wrapper = mountComponent();

    const project = wrapper
      .findAll(".group")
      .find((element) => element.text().includes("Workly"));

    expect(project).toBeDefined();

    await project!.trigger("click");

    expect(wrapper.emitted("navigateToProject")).toEqual([
      ["project-1"],
    ]);
  });

  it("renders four date and priority statistics", () => {
    const wrapper = mountComponent();

    expect(wrapper.findAll(".small-stat-stub")).toHaveLength(4);

    expect(wrapper.text()).toContain("tasks.detail.createdAt");
    expect(wrapper.text()).toContain("tasks.detail.startDate");
    expect(wrapper.text()).toContain("tasks.detail.endDate");
    expect(wrapper.text()).toContain("tasks.detail.priority.title");
  });

  it("formats task creation date", () => {
    const task = createTask();
    const wrapper = mountComponent({ task });

    const stats = wrapper.findAll(".small-stat-stub");

    expect(stats[0].find(".stat-value").text()).toBe(
      formatDateShort(task.createdAt),
    );
  });

  it("formats task start date", () => {
    const task = createTask();
    const wrapper = mountComponent({ task });

    const stats = wrapper.findAll(".small-stat-stub");

    expect(stats[1].find(".stat-value").text()).toBe(
      formatDateShort(task.startDate),
    );
  });

  it("formats task end date", () => {
    const task = createTask();
    const wrapper = mountComponent({ task });

    const stats = wrapper.findAll(".small-stat-stub");

    expect(stats[2].find(".stat-value").text()).toBe(
      formatDateShort(task.endDate),
    );
  });

  it("renders empty date values when start and end dates are null", () => {
    const wrapper = mountComponent({
      task: createTask({
        startDate: null,
        endDate: null,
      }),
    });

    const stats = wrapper.findAll(".small-stat-stub");

    expect(stats[1].find(".stat-value").text()).toBe("");
    expect(stats[2].find(".stat-value").text()).toBe("");
  });

  it("renders task priority with corresponding color and label", () => {
    const task = createTask();
    const wrapper = mountComponent({ task });

    const badge = wrapper.find(".badge-stub");

    expect(badge.exists()).toBe(true);
    expect(badge.attributes("data-color")).toBe("warning");
    expect(badge.text()).toBe("tasks.detail.priority.medium");

    expect(mocks.getTaskTermination).toHaveBeenCalledWith(task.endDate);
  });

  it("uses low priority for a task without an end date", () => {
    mocks.getTaskTermination.mockReturnValue({
      label: "low",
      color: "success",
    });

    const task = createTask({
      endDate: null,
    });

    const wrapper = mountComponent({ task });

    expect(wrapper.find(".badge-stub").attributes("data-color")).toBe(
      "success",
    );

    expect(wrapper.find(".badge-stub").text()).toBe(
      "tasks.detail.priority.low",
    );

    expect(mocks.getTaskTermination).toHaveBeenCalledWith(null);
  });

  it("renders separators between detail sections", () => {
    const wrapper = mountComponent();

    expect(wrapper.findAll(".separator-stub")).toHaveLength(3);
  });
});