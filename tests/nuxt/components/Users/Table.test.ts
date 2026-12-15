import { defineComponent } from "vue";
import { mount } from "@vue/test-utils";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { UserModel } from "~/composables/api/useUsersApi/types";
import { formatDate } from "~/utils/date";
import { ROLES } from "~/constants/roles";
import UsersTable from "~/components/Users/Table.vue";

const mocks = vi.hoisted(() => ({
  isAdmin: true,
  navigateTo: vi.fn(),
}));

mockNuxtImport("useI18n", () => {
  return () => ({
    t: (key: string) => key,
  });
});

mockNuxtImport("navigateTo", () => mocks.navigateTo);

vi.mock("~/composables/usePermissions", () => ({
  usePermissions: () => ({
    isAdmin: {
      get value() {
        return mocks.isAdmin;
      },
    },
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
    sorting: {
      type: Array,
      default: () => [],
    },
  },
  emits: ["update:sorting"],
  template: '<div class="table-stub" />',
});

describe("Users/Table", () => {
  const createUser = (
    overrides: Partial<UserModel> = {},
  ): UserModel => ({
    id: "user-1",
    name: "John Doe",
    email: "john@example.com",
    role: ROLES.WORKER,
    position: "Frontend Developer",
    avatar: "/avatars/john.png",
    createdAt: "2025-03-10T12:00:00.000Z",
    ...overrides,
  });

  const mountComponent = (users: UserModel[] = [createUser()]) =>
    mount(UsersTable, {
      props: {
        users,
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
    mocks.isAdmin = true;
  });

  it("passes users to UTable", () => {
    const users = [
      createUser(),
      createUser({
        id: "user-2",
        name: "Jane Doe",
      }),
    ];

    const wrapper = mountComponent(users);

    expect(wrapper.findComponent(UTableStub).props("data")).toEqual(users);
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

  it("renders user avatar when available", () => {
    const user = createUser();
    const wrapper = mountComponent();
    const avatarColumn = getColumns(wrapper)[0];

    const result = avatarColumn.cell({
      row: {
        original: user,
      },
    });

    expect(getVNodeName(result)).toBe("UAvatar");
    expect(result.props.src).toBe("/avatars/john.png");
    expect(result.props.alt).toBe("John Doe");
    expect(result.props.class).toBe("size-10 shrink-0");
  });

  it("renders avatar placeholder when user has no avatar", () => {
    const user = createUser({
      avatar: null,
    });

    const wrapper = mountComponent();
    const avatarColumn = getColumns(wrapper)[0];

    const result = avatarColumn.cell({
      row: {
        original: user,
      },
    });

    expect(result.type).toBe("div");
    expect(result.props.role).toBe("img");
    expect(result.props["aria-label"]).toBe(
      "users.table.noAvatar",
    );
    expect(result.props.class).toContain("rounded-full");
  });

  it("renders user name", () => {
    const user = createUser();
    const wrapper = mountComponent();
    const nameColumn = getColumns(wrapper)[1];

    const result = nameColumn.cell({
      row: {
        original: user,
      },
    });

    expect(result.children).toBe("John Doe");
    expect(result.props.title).toBe("John Doe");
  });

  it("renders user email as mailto link", () => {
    const user = createUser();
    const wrapper = mountComponent();
    const emailColumn = getColumns(wrapper)[2];

    const result = emailColumn.cell({
      row: {
        original: user,
      },
    });

    expect(result.type).toBe("a");
    expect(result.props.href).toBe("mailto:john@example.com");
    expect(result.children).toBe("john@example.com");
    expect(result.props.title).toBe("john@example.com");
  });

  it("renders user position", () => {
    const user = createUser();
    const wrapper = mountComponent();
    const positionColumn = getColumns(wrapper)[3];

    const result = positionColumn.cell({
      row: {
        original: user,
      },
    });

    expect(result.children).toBe("Frontend Developer");
    expect(result.props.title).toBe("Frontend Developer");
  });

  it("renders dash when user has no position", () => {
    const user = createUser({
      position: null,
    });

    const wrapper = mountComponent();
    const positionColumn = getColumns(wrapper)[3];

    const result = positionColumn.cell({
      row: {
        original: user,
      },
    });

    expect(result.children).toBe("-");
    expect(result.props.title).toBe("-");
  });

  it("renders translated user role", () => {
    const wrapper = mountComponent();
    const roleColumn = getColumns(wrapper)[4];

    const result = roleColumn.cell({
      row: {
        original: createUser({
          role: ROLES.MANAGER,
        }),
      },
    });

    expect(result.children).toBe("users.roles.manager");
    expect(result.props.title).toBe("users.roles.manager");
  });

  it("renders superadmin role using the correct translation key", () => {
    const wrapper = mountComponent();
    const roleColumn = getColumns(wrapper)[4];

    const result = roleColumn.cell({
      row: {
        original: createUser({
          role: ROLES.SUPERADMIN,
        }),
      },
    });

    expect(result.children).toBe("users.roles.superadmin");
  });

  it("renders dash when user role is empty", () => {
    const wrapper = mountComponent();
    const roleColumn = getColumns(wrapper)[4];

    const result = roleColumn.cell({
      row: {
        original: createUser({
          role: null as any,
        }),
      },
    });

    expect(result.children).toBe("-");
    expect(result.props.title).toBe("-");
  });

  it("formats user creation date", () => {
    const user = createUser();
    const wrapper = mountComponent();
    const dateColumn = getColumns(wrapper)[5];

    const result = dateColumn.cell({
      row: {
        original: user,
      },
    });

    expect(result).toBe(formatDate(user.createdAt));
  });

  it("renders user ID inside tooltip", () => {
    const user = createUser();
    const wrapper = mountComponent();
    const idColumn = getColumns(wrapper)[6];

    const result = idColumn.cell({
      row: {
        original: user,
      },
    });

    expect(getVNodeName(result)).toBe("UTooltip");
    expect(result.props.text).toBe("user-1");
    expect(result.children.default().children).toBe("user-1");
  });

  it("renders view and remove buttons for admin", () => {
    mocks.isAdmin = true;

    const wrapper = mountComponent();
    const actionsColumn = getColumns(wrapper)[7];

    const result = actionsColumn.cell({
      row: {
        original: createUser(),
      },
    });

    expect(result.type).toBe("div");

    const buttons = result.children as any[];

    expect(buttons).toHaveLength(2);

    expect(getVNodeName(buttons[0])).toBe("UButton");
    expect(buttons[0].props.icon).toBe("i-lucide-eye");
    expect(buttons[0].props["aria-label"]).toBe("users.table.view");

    expect(getVNodeName(buttons[1])).toBe("UButton");
    expect(buttons[1].props.icon).toBe("i-lucide-trash-2");
    expect(buttons[1].props["aria-label"]).toBe("users.table.remove");
  });

  it("renders only view button for non-admin", () => {
    mocks.isAdmin = false;

    const wrapper = mountComponent();
    const actionsColumn = getColumns(wrapper)[7];

    const result = actionsColumn.cell({
      row: {
        original: createUser(),
      },
    });

    const buttons = result.children as any[];

    expect(buttons).toHaveLength(1);
    expect(buttons[0].props.icon).toBe("i-lucide-eye");
    expect(buttons[0].props["aria-label"]).toBe("users.table.view");
  });

  it("navigates to user details when view button is clicked", () => {
    const wrapper = mountComponent();
    const actionsColumn = getColumns(wrapper)[7];

    const result = actionsColumn.cell({
      row: {
        original: createUser(),
      },
    });

    const buttons = result.children as any[];

    buttons[0].props.onClick();

    expect(mocks.navigateTo).toHaveBeenCalledWith("/users/user-1");
  });

  it("emits remove when remove button is clicked", () => {
    const wrapper = mountComponent();
    const actionsColumn = getColumns(wrapper)[7];

    const result = actionsColumn.cell({
      row: {
        original: createUser(),
      },
    });

    const buttons = result.children as any[];

    buttons[1].props.onClick();

    expect(wrapper.emitted("remove")).toEqual([["user-1"]]);
  });

  it("renders sorting buttons for sortable columns", () => {
    const wrapper = mountComponent();
    const columns = getColumns(wrapper);

    const getIsSorted = vi.fn(() => false);
    const toggleSorting = vi.fn();

    const result = columns[1].header({
      column: {
        getIsSorted,
        toggleSorting,
      },
    });

    expect(getVNodeName(result)).toBe("UButton");
    expect(result.props.label).toBe("users.table.name");
    expect(result.props.icon).toBe("i-lucide-arrow-up-down");
    expect(result.props.color).toBe("neutral");
    expect(result.props.variant).toBe("ghost");
  });

  it("uses ascending and descending sort icons", () => {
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

  it("toggles sorting when column header is clicked", () => {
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

  it("updates sorting state when UTable emits update:sorting", async () => {
    const wrapper = mountComponent();
    const table = wrapper.findComponent(UTableStub);

    const sorting = [{ id: "name", desc: false }];

    await table.vm.$emit("update:sorting", sorting);

    expect(table.props("sorting")).toEqual(sorting);
  });
});