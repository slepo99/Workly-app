
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { ref } from "vue";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";

import { useProjectAddMembers } from "~/composables/components/project/useProjectAddMembers";
import { useProjectStore } from "~/stores/project";
import { ROLES } from "~/constants/roles";

import type { UserModel } from "~/composables/api/useUsersApi/types";

const mocks = vi.hoisted(() => ({
  useProjectMembersApi: vi.fn(),
  useToast: vi.fn(),
  useI18n: vi.fn(),
  toastAdd: vi.fn(),
}));

mockNuxtImport("useProjectMembersApi", () => mocks.useProjectMembersApi);
mockNuxtImport("useToast", () => mocks.useToast);
mockNuxtImport("useI18n", () => mocks.useI18n);

function createUser(
  id = "user-1",
  name = "Anna",
  avatar: string | null = "https://example.com/avatar.png",
): UserModel {
  return {
    id,
    name,
    email: `${name.toLowerCase()}@example.com`,
    role: ROLES.WORKER,
    position: "Developer",
    avatar,
    createdAt: "2026-01-01T10:00:00",
  };
}

describe("useProjectAddMembers", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();

    mocks.useToast.mockReturnValue({
      add: mocks.toastAdd,
    });

    mocks.useI18n.mockReturnValue({
      t: (key: string) => key,
    });
  });

  function setup() {
    const projectId = ref("project-1");
    const projectStore = useProjectStore();

    const loadAvailableUsersForProject = vi
      .spyOn(projectStore, "loadAvailableUsersForProject")
      .mockResolvedValue(undefined);

    const loadProjectMembers = vi
      .spyOn(projectStore, "loadProjectMembers")
      .mockResolvedValue(undefined);

    const composable = useProjectAddMembers(projectId);

    return {
      ...composable,
      projectId,
      projectStore,
      loadAvailableUsersForProject,
      loadProjectMembers,
    };
  }

  describe("initial state", () => {
    it("initializes with default values", () => {
      const {
        isLoading,
        isOpen,
        isSaving,
        selectedUsers,
      } = setup();

      expect(isLoading.value).toBe(false);
      expect(isOpen.value).toBe(false);
      expect(isSaving.value).toBe(false);
      expect(selectedUsers.value).toEqual([]);
    });
  });

  describe("getUsersList", () => {
    it("formats available users for select options", () => {
      const {
        getUsersList,
        projectStore,
      } = setup();

      projectStore.availableUsers = [
        createUser(),
        createUser("user-2", "Max", null),
      ];

      expect(getUsersList.value).toEqual([
        {
          label: "Anna",
          value: "user-1",
          email: "anna@example.com",
          avatar: {
            src: "https://example.com/avatar.png",
            alt: "Anna",
            loading: "lazy",
          },
        },
        {
          label: "Max",
          value: "user-2",
          email: "max@example.com",
          avatar: {
            src: "",
            alt: "Max",
            loading: "lazy",
          },
        },
      ]);
    });

    it("updates the list when available users change", () => {
      const {
        getUsersList,
        projectStore,
      } = setup();

      projectStore.availableUsers = [createUser()];

      expect(getUsersList.value).toHaveLength(1);

      projectStore.availableUsers = [
        createUser(),
        createUser("user-2", "Max"),
      ];

      expect(getUsersList.value).toHaveLength(2);
      expect(getUsersList.value[1].label).toBe("Max");
    });
  });

  describe("loadUsers", () => {
    it("loads available users for the current project", async () => {
      const {
        loadUsers,
        isLoading,
        projectId,
        loadAvailableUsersForProject,
        projectStore,
      } = setup();

      const users = [createUser()];

      loadAvailableUsersForProject.mockImplementation(async (id) => {
        projectStore.availableUsers = users;
        expect(id).toBe("project-1");
      });

      await loadUsers();

      expect(loadAvailableUsersForProject).toHaveBeenCalledWith(
        "project-1",
      );

      expect(projectStore.availableUsers).toEqual(users);
      expect(isLoading.value).toBe(false);
    });

    it("uses the latest project ID when loading users", async () => {
      const {
        loadUsers,
        projectId,
        loadAvailableUsersForProject,
      } = setup();

      projectId.value = "project-2";

      await loadUsers();

      expect(loadAvailableUsersForProject).toHaveBeenCalledWith(
        "project-2",
      );
    });

    it("handles errors when loading users fails", async () => {
      const {
        loadUsers,
        isLoading,
        loadAvailableUsersForProject,
      } = setup();

      const error = new Error("Failed to load users");

      loadAvailableUsersForProject.mockRejectedValue(error);

      const consoleError = vi
        .spyOn(console, "error")
        .mockImplementation(() => {});

      await loadUsers();

      expect(mocks.toastAdd).toHaveBeenCalledWith({
        title: "project.toast.error",
        description: "project.members.toast.loadFailed",
        color: "error",
      });

      expect(consoleError).toHaveBeenCalledWith(
        "Error loading users:",
        error,
      );

      expect(isLoading.value).toBe(false);

      consoleError.mockRestore();
    });
  });

  describe("addMembersToProject", () => {
    it("adds selected users and reloads project members", async () => {
      const {
        addMembersToProject,
        selectedUsers,
        isSaving,
        isOpen,
        projectId,
        loadProjectMembers,
      } = setup();

      selectedUsers.value = ["user-1", "user-2"];
      isOpen.value = true;

      const addProjectMember = vi.fn().mockResolvedValue(undefined);

      mocks.useProjectMembersApi.mockReturnValue({
        addProjectMember,
      });

      await addMembersToProject();

      expect(addProjectMember).toHaveBeenCalledWith({
        projectId: "project-1",
        members: [
          {
            userId: "user-1",
            role: "developer",
          },
          {
            userId: "user-2",
            role: "developer",
          },
        ],
      });

      expect(loadProjectMembers).toHaveBeenCalledWith("project-1");

      expect(mocks.toastAdd).toHaveBeenCalledWith({
        title: "project.members.toast.added",
        description: "project.members.toast.addSuccess",
        color: "success",
      });

      expect(selectedUsers.value).toEqual([]);
      expect(isOpen.value).toBe(false);
      expect(isSaving.value).toBe(false);
    });

    it("uses the latest project ID when adding members", async () => {
      const {
        addMembersToProject,
        selectedUsers,
        projectId,
        loadProjectMembers,
      } = setup();

      projectId.value = "project-2";
      selectedUsers.value = ["user-1"];

      const addProjectMember = vi.fn().mockResolvedValue(undefined);

      mocks.useProjectMembersApi.mockReturnValue({
        addProjectMember,
      });

      await addMembersToProject();

      expect(addProjectMember).toHaveBeenCalledWith({
        projectId: "project-2",
        members: [
          {
            userId: "user-1",
            role: "developer",
          },
        ],
      });

      expect(loadProjectMembers).toHaveBeenCalledWith("project-2");
    });

    it("keeps selected users when adding members fails", async () => {
      const {
        addMembersToProject,
        selectedUsers,
        isSaving,
        isOpen,
        loadProjectMembers,
      } = setup();

      selectedUsers.value = ["user-1"];
      isOpen.value = true;

      const error = new Error("Failed to add members");

      const addProjectMember = vi.fn().mockRejectedValue(error);

      mocks.useProjectMembersApi.mockReturnValue({
        addProjectMember,
      });

      const consoleError = vi
        .spyOn(console, "error")
        .mockImplementation(() => {});

      await addMembersToProject();

      expect(mocks.toastAdd).toHaveBeenCalledWith({
        title: "project.members.toast.addFailed",
        description: "project.members.toast.addFailedDescription",
        color: "error",
      });

      expect(consoleError).toHaveBeenCalledWith(
        "Error adding members:",
        error,
      );

      expect(loadProjectMembers).not.toHaveBeenCalled();
      expect(selectedUsers.value).toEqual(["user-1"]);
      expect(isOpen.value).toBe(true);
      expect(isSaving.value).toBe(false);

      consoleError.mockRestore();
    });

    it("handles errors when reloading project members fails", async () => {
      const {
        addMembersToProject,
        selectedUsers,
        isSaving,
        isOpen,
        loadProjectMembers,
      } = setup();

      selectedUsers.value = ["user-1"];
      isOpen.value = true;

      const error = new Error("Failed to reload members");

      const addProjectMember = vi.fn().mockResolvedValue(undefined);

      mocks.useProjectMembersApi.mockReturnValue({
        addProjectMember,
      });

      loadProjectMembers.mockRejectedValue(error);

      const consoleError = vi
        .spyOn(console, "error")
        .mockImplementation(() => {});

      await addMembersToProject();

      expect(addProjectMember).toHaveBeenCalledOnce();
      expect(loadProjectMembers).toHaveBeenCalledWith("project-1");

      expect(mocks.toastAdd).toHaveBeenCalledWith({
        title: "project.members.toast.addFailed",
        description: "project.members.toast.addFailedDescription",
        color: "error",
      });

      expect(selectedUsers.value).toEqual(["user-1"]);
      expect(isOpen.value).toBe(true);
      expect(isSaving.value).toBe(false);

      consoleError.mockRestore();
    });
  });
});
