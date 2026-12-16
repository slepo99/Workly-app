import { defineComponent } from "vue";
import { mount } from "@vue/test-utils";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ProjectModel } from "~/composables/api/useProjectsApi/types";
import { formatDate } from "~/utils/date";
import ProjectsTable from "~/components/Projects/Table.vue";

const mocks = vi.hoisted(() => ({
  navigateTo: vi.fn(),
  getProjectStatusColor: vi.fn(() => "success"),
  getProjectStatusLabel: vi.fn(() => "Active"),
}));

mockNuxtImport("navigateTo", () => mocks.navigateTo);

vi.mock("~/composables/useStatuses", () => ({
  useStatuses: () => ({
    getProjectStatusColor: mocks.getProjectStatusColor,
    getProjectStatusLabel: mocks.getProjectStatusLabel,
  }),
}));

const UTableStub = defineComponent({
  props: {
    data: {
      type: Array,
      default: () => [],
    },
    columns: {
      type: Array,
      default: () => [],
    },
    sticky: Boolean,
    sorting: Array,
    ui: Object,
  },
  emits: ["update:sorting"],
  template: '<div class="table-stub" />',
});

const UButtonStub = defineComponent({
  props: {
    icon: String,
    label: String,
    color: String,
    variant: String,
    size: String,
  },
  template: '<button class="button-stub" />',
});

const UBadgeStub = defineComponent({
  props: {
    color: String,
  },
  template: '<span class="badge-stub"><slot /></span>',
});

const UIconStub = defineComponent({
  props: {
    name: String,
  },
  template: '<span class="icon-stub" :data-name="name" />',
});

describe("Projects/Table", () => {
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

  const mountComponent = (projects: ProjectModel[] = [createProject()]) =>
    mount(ProjectsTable, {
      props: {
        projects,
      },
      global: {
        stubs: {
          UTable: UTableStub,
          UButton: UButtonStub,
          UBadge: UBadgeStub,
          UIcon: UIconStub,
        },
      },
    });

  const getColumns = (wrapper: ReturnType<typeof mountComponent>) =>
    wrapper.findComponent(UTableStub).props("columns") as any[];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders table title", () => {
    const wrapper = mountComponent();

    expect(wrapper.text()).toContain("Projects list");
  });

  it("passes projects to UTable", () => {
    const projects = [
      createProject(),
      createProject({
        id: "project-2",
        name: "Another project",
      }),
    ];

    const wrapper = mountComponent(projects);
    const table = wrapper.findComponent(UTableStub);

    expect(table.props("data")).toEqual(projects);
    expect(table.props("sticky")).toBe(true);
  });

  it("defines all expected columns", () => {
    const wrapper = mountComponent();
    const columns = getColumns(wrapper);

    expect(columns).toHaveLength(6);

    expect(columns.map((column) => column.accessorKey)).toEqual([
      "id",
      "image",
      "name",
      "createdAt",
      "status",
      undefined,
    ]);

    expect(columns[5].id).toBe("actions");
    expect(columns[5].enableSorting).toBe(false);
  });

  it("renders project ID with hash prefix", () => {
    const wrapper = mountComponent();
    const idColumn = getColumns(wrapper)[0];

    const result = idColumn.cell({
      row: {
        original: createProject(),
      },
    });

    expect(result.children).toBe("#project-1");
    expect(result.props.title).toBe("project-1");
  });

  it("renders project image when image is provided", () => {
    const wrapper = mountComponent();
    const imageColumn = getColumns(wrapper)[1];

    const result = imageColumn.cell({
      row: {
        original: createProject(),
      },
    });

    expect(result.type).toBe("img");
    expect(result.props.src).toBe("/images/workly.png");
    expect(result.props.alt).toBe("Workly");
  });

  it("renders image placeholder when project has no image", () => {
    const wrapper = mountComponent();
    const imageColumn = getColumns(wrapper)[1];

    const result = imageColumn.cell({
      row: {
        original: createProject({
          image: "",
        }),
      },
    });

    expect(result.type).toBe("div");

    const icon = result.children[0];

    expect(icon.props.name).toBe("i-lucide-image");
  });

  it("renders project name", () => {
    const wrapper = mountComponent();
    const nameColumn = getColumns(wrapper)[2];

    const result = nameColumn.cell({
      row: {
        original: createProject(),
      },
    });

    expect(result.children).toBe("Workly");
    expect(result.props.title).toBe("Workly");
  });

  it("formats project creation date", () => {
    const wrapper = mountComponent();
    const dateColumn = getColumns(wrapper)[3];
    const project = createProject();

    const result = dateColumn.cell({
      row: {
        original: project,
      },
    });

    expect(result).toBe(formatDate(project.createdAt));
  });

  it("renders project status with corresponding color and label", () => {
    const wrapper = mountComponent();
    const statusColumn = getColumns(wrapper)[4];
    const project = createProject();

    const result = statusColumn.cell({
      row: {
        original: project,
      },
    });

    expect((result.type as { __name?: string }).__name).toBe("UBadge");
    expect(result.props.color).toBe("success");
    expect(result.children.default()).toBe("Active");

    expect(mocks.getProjectStatusColor).toHaveBeenCalledWith("active");
    expect(mocks.getProjectStatusLabel).toHaveBeenCalledWith("active");
  });

  it("renders sorting button for sortable columns", () => {
    const wrapper = mountComponent();
    const columns = getColumns(wrapper);

    const getIsSorted = vi.fn(() => false);
    const toggleSorting = vi.fn();

    const result = columns[0].header({
      column: {
        getIsSorted,
        toggleSorting,
      },
    });

    expect((result.type as { __name?: string }).__name).toBe("UButton");
    expect(result.props.label).toBe("ID");
    expect(result.props.icon).toBe("i-lucide-arrow-up-down");
    expect(result.props.color).toBe("neutral");
    expect(result.props.variant).toBe("ghost");
  });

  it("uses ascending or descending sort icon", () => {
    const wrapper = mountComponent();
    const columns = getColumns(wrapper);

    const getHeader = (sort: string) =>
      columns[0].header({
        column: {
          getIsSorted: () => sort,
          toggleSorting: vi.fn(),
        },
      });

    expect(getHeader("asc").props.icon).toBe("i-lucide-arrow-up");
    expect(getHeader("desc").props.icon).toBe("i-lucide-arrow-down");
  });

  it("toggles sorting when column header is clicked", () => {
    const wrapper = mountComponent();
    const columns = getColumns(wrapper);

    const toggleSorting = vi.fn();

    const result = columns[0].header({
      column: {
        getIsSorted: () => "asc",
        toggleSorting,
      },
    });

    result.props.onClick();

    expect(toggleSorting).toHaveBeenCalledWith(true);
  });

  it("navigates to project details when view button is clicked", () => {
    const wrapper = mountComponent();
    const actionsColumn = getColumns(wrapper)[5];

    const result = actionsColumn.cell({
      row: {
        original: createProject(),
      },
    });

    expect((result.type as { __name?: string }).__name).toBe("UButton");
    expect(result.props.icon).toBe("i-lucide-eye");

    result.props.onClick();

    expect(mocks.navigateTo).toHaveBeenCalledWith("/projects/project-1");
  });
});
