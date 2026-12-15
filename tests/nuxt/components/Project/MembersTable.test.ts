import { ref, defineComponent } from "vue";
import { mount } from "@vue/test-utils";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ProjectMemberModel } from "~/composables/api/useProjectMembersApi/types";
import { PROJECT_ROLES } from "~/constants/projectRoles";
import { formatDate } from "~/utils/date";
import MembersTable from "~/components/Project/MembersTable.vue";

const mocks = vi.hoisted(() => ({
  t: vi.fn((key: string) => key),
}));

const isManagement = ref(true);

mockNuxtImport("useI18n", () => {
  return () => ({
    t: mocks.t,
  });
});

mockNuxtImport("usePermissions", () => {
  return () => ({
    isManagement,
  });
});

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

const ProjectAddMembersModalStub = defineComponent({
  props: {
    projectId: String,
  },
  template: `
    <div
      class="add-members-modal-stub"
      :data-project-id="projectId"
    />
  `,
});

describe("Project/MembersTable", () => {
  const createMember = (
    overrides: Partial<ProjectMemberModel> = {},
  ): ProjectMemberModel => ({
    id: "member-1",
    projectId: "project-1",
    role: PROJECT_ROLES.DEVELOPER,
    createdAt: "2025-03-01T12:00:00.000Z",
    user: {
      id: "user-1",
      name: "John Doe",
      email: "john@example.com",
      role: "worker" as any,
      position: "Frontend Developer",
      avatar: "/avatars/john.png",
      createdAt: "2025-02-01T12:00:00.000Z",
    },
    ...overrides,
  });

  const mountComponent = (
    members: ProjectMemberModel[] = [createMember()],
    projectId = "project-1",
  ) =>
    mount(MembersTable, {
      props: {
        members,
        projectId,
      },
      global: {
        stubs: {
          UTable: UTableStub,
          ProjectAddMembersModal: ProjectAddMembersModalStub,
        },
      },
    });

  const getColumns = (wrapper: ReturnType<typeof mountComponent>) =>
    wrapper.findComponent(UTableStub).props("columns") as any[];

  beforeEach(() => {
    isManagement.value = true;
    vi.clearAllMocks();
  });

  it("renders table title", () => {
    const wrapper = mountComponent();

    expect(wrapper.text()).toContain("project.members.title");
  });

  it("passes members to UTable", () => {
    const members = [
      createMember(),
      createMember({
        id: "member-2",
        user: {
          ...createMember().user,
          id: "user-2",
          name: "Jane Doe",
          email: "jane@example.com",
        },
      }),
    ];

    const wrapper = mountComponent(members);
    const table = wrapper.findComponent(UTableStub);

    expect(table.props("data")).toEqual(members);
    expect(table.props("sticky")).toBe(true);
  });

  it("renders add members modal for management users", () => {
    const wrapper = mountComponent();

    const modal = wrapper.find(".add-members-modal-stub");

    expect(modal.exists()).toBe(true);
    expect(modal.attributes("data-project-id")).toBe("project-1");
  });

  it("does not render add members modal for non-management users", () => {
    isManagement.value = false;

    const wrapper = mountComponent();

    expect(wrapper.find(".add-members-modal-stub").exists()).toBe(false);
  });

  it("defines all expected columns", () => {
    const wrapper = mountComponent();
    const columns = getColumns(wrapper);

    expect(columns).toHaveLength(8);

    expect(columns.map((column) => column.accessorKey)).toEqual([
      "avatar",
      "name",
      "email",
      "position",
      "role",
      "createdAt",
      undefined,
      undefined,
    ]);

    expect(columns[6].id).toBe("id");
    expect(columns[7].id).toBe("actions");

    expect(columns[0].enableSorting).toBe(false);
    expect(columns[7].enableSorting).toBe(false);
  });

  it("renders member avatar when available", () => {
    const wrapper = mountComponent();
    const avatarColumn = getColumns(wrapper)[0];

    const result = avatarColumn.cell({
      row: {
        original: createMember(),
      },
    });

    expect((result.type as { __name?: string }).__name).toBe("UAvatar");
    expect(result.props.src).toBe("/avatars/john.png");
    expect(result.props.alt).toBe("John Doe");
  });

  it("renders avatar placeholder when member has no avatar", () => {
    const wrapper = mountComponent();
    const avatarColumn = getColumns(wrapper)[0];

    const result = avatarColumn.cell({
      row: {
        original: createMember({
          user: {
            ...createMember().user,
            avatar: null,
          },
        }),
      },
    });

    expect(result.type).toBe("div");
    expect(result.props.role).toBe("img");
    expect(result.props["aria-label"]).toBe(
      "project.members.table.noAvatar",
    );
  });

  it("renders member name", () => {
    const wrapper = mountComponent();
    const nameColumn = getColumns(wrapper)[1];

    const result = nameColumn.cell({
      row: {
        original: createMember(),
      },
    });

    expect(result.type).toBe("div");
    expect(result.children).toBe("John Doe");
    expect(result.props.title).toBe("John Doe");
  });

  it("renders member email as mailto link", () => {
    const wrapper = mountComponent();
    const emailColumn = getColumns(wrapper)[2];

    const result = emailColumn.cell({
      row: {
        original: createMember(),
      },
    });

    expect(result.type).toBe("a");
    expect(result.props.href).toBe("mailto:john@example.com");
    expect(result.children).toBe("john@example.com");
  });

  it("renders member position", () => {
    const wrapper = mountComponent();
    const positionColumn = getColumns(wrapper)[3];

    const result = positionColumn.cell({
      row: {
        original: createMember(),
      },
    });

    expect(result.type).toBe("div");
    expect(result.children).toBe("Frontend Developer");
    expect(result.props.title).toBe("Frontend Developer");
  });

  it("renders placeholder when member has no position", () => {
    const wrapper = mountComponent();
    const positionColumn = getColumns(wrapper)[3];

    const result = positionColumn.cell({
      row: {
        original: createMember({
          user: {
            ...createMember().user,
            position: null,
          },
        }),
      },
    });

    expect(result.children).toBe("—");
    expect(result.props.title).toBeUndefined();
  });

  it("renders role as select for management users", () => {
    const wrapper = mountComponent();
    const roleColumn = getColumns(wrapper)[4];

    const result = roleColumn.cell({
      row: {
        original: createMember(),
      },
    });

    expect((result.type as { __name?: string }).__name).toBe("USelect");
    expect(result.props.modelValue).toBe(PROJECT_ROLES.DEVELOPER);
    expect(result.props.valueKey).toBe("value");
    expect(result.props.labelKey).toBe("label");
    expect(result.props.size).toBe("sm");

    expect(result.props.items).toEqual([
      {
        label: "project.members.roles.analyst",
        value: PROJECT_ROLES.ANALYST,
      },
      {
        label: "project.members.roles.designer",
        value: PROJECT_ROLES.DESIGNER,
      },
      {
        label: "project.members.roles.developer",
        value: PROJECT_ROLES.DEVELOPER,
      },
      {
        label: "project.members.roles.manager",
        value: PROJECT_ROLES.MANAGER,
      },
      {
        label: "project.members.roles.tester",
        value: PROJECT_ROLES.TESTER,
      },
    ]);
  });

  it("emits update-role with project, user and selected role", () => {
    const wrapper = mountComponent();
    const roleColumn = getColumns(wrapper)[4];

    const result = roleColumn.cell({
      row: {
        original: createMember(),
      },
    });

    result.props["onUpdate:modelValue"]("designer");

    expect(wrapper.emitted("update-role")).toEqual([
      [
        {
          projectId: "project-1",
          userId: "user-1",
          role: "designer",
        },
      ],
    ]);
  });

  it("renders role as plain text for non-management users", () => {
    isManagement.value = false;

    const wrapper = mountComponent();
    const roleColumn = getColumns(wrapper)[4];

    const result = roleColumn.cell({
      row: {
        original: createMember(),
      },
    });

    expect(result.type).toBe("span");
    expect(result.children).toBe(PROJECT_ROLES.DEVELOPER);
  });

  it("formats member joined date", () => {
    const wrapper = mountComponent();
    const dateColumn = getColumns(wrapper)[5];
    const member = createMember();

    const result = dateColumn.cell({
      row: {
        original: member,
      },
    });

    expect(result).toBe(formatDate(member.createdAt));
  });

  it("renders member ID inside tooltip", () => {
    const wrapper = mountComponent();
    const idColumn = getColumns(wrapper)[6];

    const result = idColumn.cell({
      row: {
        original: createMember(),
      },
    });

    expect((result.type as { __name?: string }).__name).toBe("UTooltip");
    expect(result.props.text).toBe("user-1");
    expect(result.children.default().children).toBe("user-1");
  });

  it("renders view and remove actions for management users", () => {
    const wrapper = mountComponent();
    const actionsColumn = getColumns(wrapper)[7];

    const result = actionsColumn.cell({
      row: {
        original: createMember(),
      },
    });

    expect(result.type).toBe("div");
    expect(result.children).toHaveLength(2);

    expect(
      (result.children[0].type as { __name?: string }).__name,
    ).toBe("UButton");

    expect(result.children[0].props.icon).toBe("i-lucide-eye");

    expect(
      (result.children[1].type as { __name?: string }).__name,
    ).toBe("UButton");

    expect(result.children[1].props.icon).toBe("i-lucide-trash-2");
  });

  it("opens user profile in new tab when view action is clicked", () => {
    const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);

    const wrapper = mountComponent();
    const actionsColumn = getColumns(wrapper)[7];

    const result = actionsColumn.cell({
      row: {
        original: createMember(),
      },
    });

    result.children[0].props.onClick();

    expect(openSpy).toHaveBeenCalledWith("/users/user-1", "_blank");

    openSpy.mockRestore();
  });

  it("emits remove with member ID when remove action is clicked", () => {
    const wrapper = mountComponent();
    const actionsColumn = getColumns(wrapper)[7];

    const result = actionsColumn.cell({
      row: {
        original: createMember(),
      },
    });

    result.children[1].props.onClick();

    expect(wrapper.emitted("remove")).toEqual([["member-1"]]);
  });

  it("renders only view action for non-management users", () => {
    isManagement.value = false;

    const wrapper = mountComponent();
    const actionsColumn = getColumns(wrapper)[7];

    const result = actionsColumn.cell({
      row: {
        original: createMember(),
      },
    });

    expect(result.children).toHaveLength(1);
    expect(result.children[0].props.icon).toBe("i-lucide-eye");
  });

  it("renders sorting button for sortable columns", () => {
    const wrapper = mountComponent();
    const columns = getColumns(wrapper);

    const toggleSorting = vi.fn();

    const result = columns[1].header({
      column: {
        getIsSorted: () => false,
        toggleSorting,
      },
    });

    expect((result.type as { __name?: string }).__name).toBe("UButton");
    expect(result.props.label).toBe("project.members.table.name");
    expect(result.props.icon).toBe("i-lucide-arrow-up-down");
  });

  it("uses ascending and descending sorting icons", () => {
    const wrapper = mountComponent();
    const columns = getColumns(wrapper);

    const getHeader = (sort: string) =>
      columns[1].header({
        column: {
          getIsSorted: () => sort,
          toggleSorting: vi.fn(),
        },
      });

    expect(getHeader("asc").props.icon).toBe("i-lucide-arrow-up");
    expect(getHeader("desc").props.icon).toBe("i-lucide-arrow-down");
  });

  it("toggles sorting when header button is clicked", () => {
    const wrapper = mountComponent();
    const columns = getColumns(wrapper);

    const toggleSorting = vi.fn();

    const result = columns[1].header({
      column: {
        getIsSorted: () => "asc",
        toggleSorting,
      },
    });

    result.props.onClick();

    expect(toggleSorting).toHaveBeenCalledWith(true);
  });
});