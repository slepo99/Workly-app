import { computed, defineComponent } from "vue";
import { mount } from "@vue/test-utils";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ProjectModel } from "~/composables/api/useProjectsApi/types";
import type { ProjectMemberModel } from "~/composables/api/useProjectMembersApi/types";
import type { TasksModel } from "~/composables/api/useTasksApi/types";
import Details from "~/components/Project/Details.vue";

const mocks = vi.hoisted(() => ({
  isManagement: true,
  getProjectStatusColor: vi.fn(() => "success"),
  getProjectStatusLabel: vi.fn(() => "Active"),
}));

mockNuxtImport("useI18n", () => {
  return () => ({
    t: (key: string) => key,
  });
});

mockNuxtImport("usePermissions", () => {
  return () => ({
    isManagement: computed(() => mocks.isManagement),
  });
});

vi.mock("~/composables/useStatuses", () => ({
  useStatuses: () => ({
    getProjectStatusColor: mocks.getProjectStatusColor,
    getProjectStatusLabel: mocks.getProjectStatusLabel,
  }),
}));

const UIconStub = defineComponent({
  props: {
    name: String,
  },
  template: '<span class="icon-stub" :data-name="name" />',
});

const UBadgeStub = defineComponent({
  props: {
    color: String,
    size: String,
  },
  template: `
    <span class="badge-stub" :data-color="color">
      <slot />
    </span>
  `,
});

const USeparatorStub = defineComponent({
  template: '<div class="separator-stub" />',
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

const UIRoundedProgressStub = defineComponent({
  props: {
    percent: Number,
    size: String,
  },
  template: `
    <span
      class="rounded-progress-stub"
      :data-percent="percent"
      :data-size="size"
    />
  `,
});

const UButtonStub = defineComponent({
  props: {
    label: String,
    icon: String,
    color: String,
    variant: String,
  },
  emits: ["click"],
  template: `
    <button
      class="button-stub"
      :data-label="label"
      :data-icon="icon"
      @click="$emit('click')"
    >
      <slot>{{ label }}</slot>
    </button>
  `,
});

const ProjectEditModalStub = defineComponent({
  props: {
    project: Object,
  },
  emits: ["updated"],
  template: `
    <div class="project-edit-modal-stub">
      <slot name="trigger" />

      <button
        class="project-updated-button"
        @click="$emit('updated')"
      >
        Updated
      </button>
    </div>
  `,
});

const TaskCreateModalStub = defineComponent({
  props: {
    project: Object,
    projectMembers: Array,
  },
  emits: ["updated"],
  template: `
    <div class="task-create-modal-stub">
      <slot name="trigger" />

      <button
        class="tasks-updated-button"
        @click="$emit('updated')"
      >
        Updated
      </button>
    </div>
  `,
});

describe("Project/Details", () => {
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

  const createMember = (
    id: string,
    name: string,
  ): ProjectMemberModel => ({
    id: `member-${id}`,
    projectId: "project-1",
    role: "worker",
    createdAt: "2025-03-01T12:00:00.000Z",
    user: {
      id,
      name,
      email: `${id}@example.com`,
      role: "worker" as any,
      position: null,
      avatar: null,
      createdAt: "2025-03-01T12:00:00.000Z",
    },
  });

  const createTask = (
    id: string,
    status: TasksModel["status"],
  ): TasksModel => ({
    id,
    projectId: "project-1",
    title: `Task ${id}`,
    description: "",
    status,
    startDate: null,
    endDate: null,
    createdAt: "2025-03-01T12:00:00.000Z",
    updatedAt: "2025-03-01T12:00:00.000Z",
    assignees: [],
  });

  const createProps = () => ({
    project: createProject(),
    members: [
      createMember("user-1", "John"),
      createMember("user-2", "Jane"),
    ],
    tasks: [
      createTask("task-1", "completed"),
      createTask("task-2", "completed"),
      createTask("task-3", "in_progress"),
    ],
  });

  const mountComponent = (
    props = createProps(),
  ) =>
    mount(Details, {
      props,
      global: {
        stubs: {
          UIcon: UIconStub,
          UBadge: UBadgeStub,
          USeparator: USeparatorStub,
          UISmallStat: UISmallStatStub,
          UIRoundedProgress: UIRoundedProgressStub,
          UButton: UButtonStub,
          ProjectEditModal: ProjectEditModalStub,
          TaskCreateModal: TaskCreateModalStub,
        },
      },
    });

  beforeEach(() => {
    mocks.isManagement = true;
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

    const image = wrapper.find("img");

    expect(image.exists()).toBe(true);
    expect(image.attributes("src")).toBe("/images/workly.png");
    expect(image.attributes("alt")).toBe("Workly");
  });

  it("renders image placeholder when project has no image", () => {
    const props = createProps();
    props.project.image = "";

    const wrapper = mountComponent(props);

    expect(wrapper.find("img").exists()).toBe(false);

    expect(
      wrapper.find('[data-name="i-lucide-image"]').exists(),
    ).toBe(true);
  });

  it("renders project status with corresponding color and label", () => {
    const wrapper = mountComponent();

    const badge = wrapper.find(".badge-stub");

    expect(badge.exists()).toBe(true);
    expect(badge.attributes("data-color")).toBe("success");
    expect(badge.text()).toBe("Active");

    expect(mocks.getProjectStatusColor).toHaveBeenCalledWith("active");
    expect(mocks.getProjectStatusLabel).toHaveBeenCalledWith("active");
  });

  it("renders project creation and update dates", () => {
    const wrapper = mountComponent();
    const stats = wrapper.findAll(".small-stat-stub");

    expect(stats[0].text()).toContain("project.details.createdAt");
    expect(stats[0].text()).toContain("Mar 1, 2025");

    expect(stats[1].text()).toContain("project.details.updatedAt");
    expect(stats[1].text()).toContain("Mar 5, 2025");
  });

  it("renders total task count", () => {
    const wrapper = mountComponent();
    const stats = wrapper.findAll(".small-stat-stub");

    expect(stats[2].text()).toContain("project.details.totalTasks");
    expect(stats[2].find(".stat-value").text()).toBe("3");
  });

  it("renders completed task count", () => {
    const wrapper = mountComponent();
    const stats = wrapper.findAll(".small-stat-stub");

    expect(stats[3].text()).toContain("project.details.completedTasks");
    expect(stats[3].find(".stat-value").text()).toBe("2");
  });

  it("calculates task completion rate", () => {
    const wrapper = mountComponent();
    const stats = wrapper.findAll(".small-stat-stub");

    expect(stats[4].text()).toContain("project.details.completionRate");
    expect(stats[4].find(".stat-value").text()).toBe("67%");
  });

  it("passes completion rate to UIRoundedProgress", () => {
    const wrapper = mountComponent();

    const progress = wrapper.findComponent(UIRoundedProgressStub);

    expect(progress.props("percent")).toBe(67);
    expect(progress.props("size")).toBe("24");
  });

  it("returns zero completion rate when there are no tasks", () => {
    const props = createProps();
    props.tasks = [];

    const wrapper = mountComponent(props);
    const stats = wrapper.findAll(".small-stat-stub");

    expect(stats[2].find(".stat-value").text()).toBe("0");
    expect(stats[3].find(".stat-value").text()).toBe("0");
    expect(stats[4].find(".stat-value").text()).toBe("0%");

    expect(
      wrapper.findComponent(UIRoundedProgressStub).props("percent"),
    ).toBe(0);
  });

  it("renders member count", () => {
    const wrapper = mountComponent();
    const stats = wrapper.findAll(".small-stat-stub");

    expect(stats[5].text()).toContain("project.details.members");
    expect(stats[5].find(".stat-value").text()).toBe("2");
  });

  it("renders management actions for management users", () => {
    const wrapper = mountComponent();

    expect(wrapper.find(".project-edit-modal-stub").exists()).toBe(true);
    expect(wrapper.find(".task-create-modal-stub").exists()).toBe(true);

    expect(wrapper.text()).toContain("project.actions.delete");
  });

  it("hides management actions for non-management users", () => {
    mocks.isManagement = false;

    const wrapper = mountComponent();

    expect(wrapper.find(".project-edit-modal-stub").exists()).toBe(false);
    expect(wrapper.find(".task-create-modal-stub").exists()).toBe(false);

    expect(wrapper.text()).not.toContain("project.actions.delete");
  });

  it("passes project to ProjectEditModal", () => {
    const props = createProps();
    const wrapper = mountComponent(props);

    const modal = wrapper.findComponent(ProjectEditModalStub);

    expect(modal.props("project")).toBe(props.project);
  });

  it("passes project and members to TaskCreateModal", () => {
    const props = createProps();
    const wrapper = mountComponent(props);

    const modal = wrapper.findComponent(TaskCreateModalStub);

    expect(modal.props("project")).toBe(props.project);
    expect(modal.props("projectMembers")).toBe(props.members);
  });

  it("emits projectUpdated when ProjectEditModal emits updated", async () => {
    const wrapper = mountComponent();

    await wrapper.find(".project-updated-button").trigger("click");

    expect(wrapper.emitted("projectUpdated")).toHaveLength(1);
  });

  it("emits tasksUpdated when TaskCreateModal emits updated", async () => {
    const wrapper = mountComponent();

    await wrapper.find(".tasks-updated-button").trigger("click");

    expect(wrapper.emitted("tasksUpdated")).toHaveLength(1);
  });

  it("emits deleteProject when delete button is clicked", async () => {
    const wrapper = mountComponent();

    const deleteButton = wrapper
      .findAll(".button-stub")
      .find((button) => button.attributes("data-label") === "project.actions.delete");

    expect(deleteButton).toBeDefined();

    await deleteButton!.trigger("click");

    expect(wrapper.emitted("deleteProject")).toHaveLength(1);
  });
});