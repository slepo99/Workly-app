import { defineComponent } from "vue";
import { mount } from "@vue/test-utils";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TasksModel } from "~/composables/api/useTasksApi/types";
import { formatDate } from "~/utils/date";
import TasksTable from "~/components/Tasks/Table.vue";

const mocks = vi.hoisted(() => ({
  isManagement: true,
  routerPush: vi.fn(),
  routerAfterEach: vi.fn(() => vi.fn()),
  routerBeforeResolve: vi.fn(() => vi.fn()),
  getTaskStatusColors: vi.fn(
    (status: string) => `task-status-${status}`,
  ),
}));

mockNuxtImport("useI18n", () => {
  return () => ({
    t: (key: string) => key,
  });
});

mockNuxtImport("useRouter", () => {
  return () => ({
    push: mocks.routerPush,
    afterEach: mocks.routerAfterEach,
    beforeResolve: mocks.routerBeforeResolve,
  });
});

mockNuxtImport("usePermissions", () => {
  return () => ({
    isManagement: {
      get value() {
        return mocks.isManagement;
      },
    },
  });
});

vi.mock("~/composables/useStatuses", () => ({
  useStatuses: () => ({
    getTaskStatuses: {
      value: [
        { label: "Cancelled", value: "cancelled" },
        { label: "Completed", value: "completed" },
        { label: "In progress", value: "in_progress" },
        { label: "Pending", value: "pending" },
      ],
    },
    getTaskStatusColors: mocks.getTaskStatusColors,
  }),
}));

const UTableStub = defineComponent({
  props: {
    data: Array,
    columns: Array,
    sticky: Boolean,
    sorting: Array,
    ui: Object,
  },
  emits: ["update:sorting"],
  template: `
    <div class="table-stub">
      <slot name="empty" />
    </div>
  `,
});

describe("Tasks/Table", () => {
  const createTask = (
    overrides: Partial<TasksModel> = {},
  ): TasksModel => ({
    id: "task-1",
    projectId: "project-1",
    title: "Implement dashboard",
    description: "Dashboard functionality",
    status: "in_progress",
    startDate: "2025-03-10T12:00:00.000Z",
    endDate: "2025-03-12T12:00:00.000Z",
    createdAt: "2025-03-01T12:00:00.000Z",
    updatedAt: "2025-03-05T12:00:00.000Z",
    assignees: [
      {
        id: "user-1",
        name: "John Doe",
        avatar: "/avatars/john.png",
      },
      {
        id: "user-2",
        name: "Jane Doe",
        avatar: null,
      },
    ],
    ...overrides,
  });

  const mountComponent = (
    tasks: TasksModel[] = [createTask()],
    viewMode = false,
  ) =>
    mount(TasksTable, {
      props: {
        tasks,
        viewMode,
      },
      global: {
        stubs: {
          UTable: UTableStub,
        },
      },
    });

  const getColumns = (wrapper: ReturnType<typeof mountComponent>) =>
    wrapper.findComponent(UTableStub).props("columns") as any[];

  const getVNodeName = (vnode: any) =>
    (vnode.type as { __name?: string }).__name;

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isManagement = true;

    mocks.getTaskStatusColors.mockImplementation(
      (status) => `task-status-${status}`,
    );
  });

  it("renders table title", () => {
    const wrapper = mountComponent();

    expect(wrapper.text()).toContain("tasks.table.title");
  });

  it("passes tasks and sticky option to UTable", () => {
    const tasks = [
      createTask(),
      createTask({
        id: "task-2",
        title: "Fix authentication",
      }),
    ];

    const wrapper = mountComponent(tasks);
    const table = wrapper.findComponent(UTableStub);

    expect(table.props("data")).toEqual(tasks);
    expect(table.props("sticky")).toBe(true);
  });

  it("renders empty slot when there are no tasks", () => {
    const wrapper = mountComponent([]);

    expect(wrapper.text()).toContain("tasks.table.empty");
  });

  it("defines expected columns when tasks have assignees", () => {
    const wrapper = mountComponent();
    const columns = getColumns(wrapper);

    expect(columns).toHaveLength(8);

    expect(columns.map((column) => column.accessorKey)).toEqual([
      "id",
      "title",
      "status",
      "startDate",
      "endDate",
      "assignees",
      "createdAt",
      undefined,
    ]);

    expect(columns[7].id).toBe("actions");
    expect(columns[7].enableSorting).toBe(false);
  });

  it("does not add assignees column when tasks have no assignees property", () => {
    const task = createTask();

    Reflect.deleteProperty(task, "assignees");

    const wrapper = mountComponent([task]);
    const columns = getColumns(wrapper);

    expect(columns).toHaveLength(7);
    expect(columns.some((column) => column.accessorKey === "assignees")).toBe(
      false,
    );
  });

  it("renders task ID with hash prefix", () => {
    const wrapper = mountComponent();
    const idColumn = getColumns(wrapper)[0];

    const result = idColumn.cell({
      row: {
        original: createTask(),
      },
    });

    expect(result.children).toBe("#task-1");
    expect(result.props.title).toBe("task-1");
  });

  it("renders task title", () => {
    const wrapper = mountComponent();
    const titleColumn = getColumns(wrapper)[1];

    const result = titleColumn.cell({
      row: {
        original: createTask(),
      },
    });

    expect(result.children).toBe("Implement dashboard");
    expect(result.props.title).toBe("Implement dashboard");
  });

  it("renders status select in normal mode", () => {
    const wrapper = mountComponent();
    const statusColumn = getColumns(wrapper)[2];

    const result = statusColumn.cell({
      row: {
        original: createTask(),
      },
    });

    expect(getVNodeName(result)).toBe("USelect");
    expect(result.props.modelValue).toBe("in_progress");
    expect(result.props.valueKey).toBe("value");
    expect(result.props.labelKey).toBe("label");
    expect(result.props.size).toBe("sm");
    expect(result.props.color).toBe("neutral");

    expect(result.props.items).toEqual([
      { label: "Cancelled", value: "cancelled" },
      { label: "Completed", value: "completed" },
      { label: "In progress", value: "in_progress" },
      { label: "Pending", value: "pending" },
    ]);
  });

  it("emits update-status when selected status changes", () => {
    const wrapper = mountComponent();
    const statusColumn = getColumns(wrapper)[2];

    const result = statusColumn.cell({
      row: {
        original: createTask(),
      },
    });

    result.props["onUpdate:modelValue"]("completed");

    expect(wrapper.emitted("update-status")).toEqual([
      ["task-1", "completed"],
    ]);
  });

  it("renders status as span in view mode", () => {
    const wrapper = mountComponent([createTask()], true);
    const statusColumn = getColumns(wrapper)[2];

    const result = statusColumn.cell({
      row: {
        original: createTask(),
      },
    });

    expect(result.type).toBe("span");
    expect(result.children).toBe("In progress");
    expect(result.props.class).toContain(
      "task-status-in_progress",
    );

    expect(mocks.getTaskStatusColors).toHaveBeenCalledWith("in_progress");
  });

  it("formats task start date", () => {
    const task = createTask();
    const wrapper = mountComponent();
    const startDateColumn = getColumns(wrapper)[3];

    const result = startDateColumn.cell({
      row: {
        original: task,
      },
    });

    expect(result).toBe(formatDate(task.startDate));
  });

  it("renders dash when start date is null", () => {
    const wrapper = mountComponent([
      createTask({
        startDate: null,
      }),
    ]);

    const result = getColumns(wrapper)[3].cell({
      row: {
        original: createTask({
          startDate: null,
        }),
      },
    });

    expect(result).toBe("—");
  });

  it("formats task end date", () => {
    const task = createTask();
    const wrapper = mountComponent();
    const endDateColumn = getColumns(wrapper)[4];

    const result = endDateColumn.cell({
      row: {
        original: task,
      },
    });

    expect(result).toBe(formatDate(task.endDate));
  });

  it("renders dash when end date is null", () => {
    const task = createTask({
      endDate: null,
    });

    const wrapper = mountComponent([task]);
    const result = getColumns(wrapper)[4].cell({
      row: {
        original: task,
      },
    });

    expect(result).toBe("—");
  });

  it("renders assignee avatars", () => {
    const wrapper = mountComponent();
    const assigneesColumn = getColumns(wrapper)[5];

    const result = assigneesColumn.cell({
      row: {
        original: createTask(),
      },
    });

    expect(getVNodeName(result)).toBe("UAvatarGroup");
    expect(result.props.max).toBe(3);

    const avatars = result.children.default();

    expect(avatars).toHaveLength(2);

    expect(getVNodeName(avatars[0])).toBe("UAvatar");
    expect(avatars[0].props.alt).toBe("John Doe");
    expect(avatars[0].props.src).toBe("/avatars/john.png");

    expect(getVNodeName(avatars[1])).toBe("UAvatar");
    expect(avatars[1].props.alt).toBe("Jane Doe");
    expect(avatars[1].props.src).toBeUndefined();
  });

  it("renders dash when task has no assignees", () => {
    const task = createTask({
      assignees: [],
    });

    const wrapper = mountComponent([task]);
    const assigneesColumn = getColumns(wrapper)[5];

    const result = assigneesColumn.cell({
      row: {
        original: task,
      },
    });

    expect(result.type).toBe("span");
    expect(result.children).toBe("—");
  });

  it("formats task creation date", () => {
    const task = createTask();
    const wrapper = mountComponent();
    const createdAtColumn = getColumns(wrapper)[6];

    const result = createdAtColumn.cell({
      row: {
        original: task,
      },
    });

    expect(result).toBe(formatDate(task.createdAt));
  });

  it("renders view, edit and delete buttons for management", () => {
    mocks.isManagement = true;

    const wrapper = mountComponent();
    const actionsColumn = getColumns(wrapper)[7];

    const result = actionsColumn.cell({
      row: {
        original: createTask(),
      },
    });

    const buttons = result.children as any[];

    expect(buttons).toHaveLength(3);

    expect(getVNodeName(buttons[0])).toBe("UButton");
    expect(buttons[0].props.icon).toBe("i-lucide-edit");
    expect(buttons[0].props["aria-label"]).toBe("tasks.table.editTask");

    expect(getVNodeName(buttons[1])).toBe("UButton");
    expect(buttons[1].props.icon).toBe("i-lucide-eye");

    expect(getVNodeName(buttons[2])).toBe("UButton");
    expect(buttons[2].props.icon).toBe("i-lucide-trash-2");
    expect(buttons[2].props["aria-label"]).toBe("tasks.table.deleteTask");
  });

  it("renders only view button for non-management users", () => {
    mocks.isManagement = false;

    const wrapper = mountComponent();
    const actionsColumn = getColumns(wrapper)[7];

    const result = actionsColumn.cell({
      row: {
        original: createTask(),
      },
    });

    const buttons = result.children as any[];

    expect(buttons).toHaveLength(1);
    expect(buttons[0].props.icon).toBe("i-lucide-eye");
  });

  it("renders only view button in view mode", () => {
    const wrapper = mountComponent([createTask()], true);
    const actionsColumn = getColumns(wrapper)[7];

    const result = actionsColumn.cell({
      row: {
        original: createTask(),
      },
    });

    const buttons = result.children as any[];

    expect(buttons).toHaveLength(1);
    expect(buttons[0].props.icon).toBe("i-lucide-eye");
  });

  it("emits edit-task when edit button is clicked", () => {
    const wrapper = mountComponent();
    const actionsColumn = getColumns(wrapper)[7];

    const result = actionsColumn.cell({
      row: {
        original: createTask(),
      },
    });

    const buttons = result.children as any[];

    buttons[0].props.onClick();

    expect(wrapper.emitted("edit-task")).toEqual([["task-1"]]);
  });

  it("navigates to task details when view button is clicked", () => {
    const wrapper = mountComponent();
    const actionsColumn = getColumns(wrapper)[7];

    const result = actionsColumn.cell({
      row: {
        original: createTask(),
      },
    });

    const buttons = result.children as any[];

    buttons[1].props.onClick();

    expect(mocks.routerPush).toHaveBeenCalledWith("/tasks/task-1");
  });

  it("emits delete when delete button is clicked", () => {
    const wrapper = mountComponent();
    const actionsColumn = getColumns(wrapper)[7];

    const result = actionsColumn.cell({
      row: {
        original: createTask(),
      },
    });

    const buttons = result.children as any[];

    buttons[2].props.onClick();

    expect(wrapper.emitted("delete")).toEqual([["task-1"]]);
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

    expect(getVNodeName(result)).toBe("UButton");
    expect(result.props.label).toBe("tasks.table.id");
    expect(result.props.icon).toBe("i-lucide-arrow-up-down");
    expect(result.props.color).toBe("neutral");
    expect(result.props.variant).toBe("ghost");
  });

  it("uses ascending and descending sort icons", () => {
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
});