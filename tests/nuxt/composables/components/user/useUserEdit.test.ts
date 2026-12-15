
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { ref } from "vue";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";

import { useUserEdit } from "~/composables/components/user/useUserEdit";
import { ROLES } from "~/constants/roles";

import type { UserModel } from "~/composables/api/useUsersApi/types";

const mocks = vi.hoisted(() => ({
  useUsersApi: vi.fn(),
  useUploadsApi: vi.fn(),
  useToast: vi.fn(),
  useI18n: vi.fn(),
  toastAdd: vi.fn(),
}));

mockNuxtImport("useUsersApi", () => mocks.useUsersApi);
mockNuxtImport("useUploadsApi", () => mocks.useUploadsApi);
mockNuxtImport("useToast", () => mocks.useToast);
mockNuxtImport("useI18n", () => mocks.useI18n);

function createUser(
  overrides: Partial<UserModel> = {},
): UserModel {
  return {
    id: "user-1",
    name: "Anna",
    email: "anna@example.com",
    role: ROLES.WORKER,
    position: "Developer",
    avatar: "https://example.com/avatar.png",
    createdAt: "2026-01-01T10:00:00",
    ...overrides,
  };
}

describe("useUserEdit", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    mocks.useToast.mockReturnValue({
      add: mocks.toastAdd,
    });

    mocks.useI18n.mockReturnValue({
      t: (key: string) => key,
    });
  });

  function setup(selectedUser: UserModel = createUser()) {
    const user = ref(selectedUser);

    const callbacks = {
      onUpdated: vi.fn(),
      onError: vi.fn(),
      onClose: vi.fn(),
    };

    const composable = useUserEdit(user, callbacks);

    return {
      ...composable,
      user,
      callbacks,
    };
  }

  describe("initial state", () => {
    it("initializes form using user data", () => {
      const {
        form,
        isOpen,
        isSaving,
        isImageRemoved,
      } = setup();

      expect(form).toEqual({
        name: "Anna",
        email: "anna@example.com",
        avatar: null,
        position: "Developer",
        role: ROLES.WORKER,
      });

      expect(isOpen.value).toBe(false);
      expect(isSaving.value).toBe(false);
      expect(isImageRemoved.value).toBe(false);
    });

    it("uses an empty position when user position is null", () => {
      const { form } = setup(
        createUser({ position: null }),
      );

      expect(form.position).toBe("");
    });
  });

  describe("schema", () => {
    it("validates user form fields", () => {
      const { form, schema } = setup();

      expect(schema.value.safeParse(form).success).toBe(true);

      form.name = "";

      expect(schema.value.safeParse(form).success).toBe(false);

      form.name = "Anna";
      form.email = "";

      expect(schema.value.safeParse(form).success).toBe(false);
    });

    it("rejects invalid role and avatar values", () => {
      const { form, schema } = setup();

      form.role = "invalid-role" as UserModel["role"];

      expect(schema.value.safeParse(form).success).toBe(false);

      form.role = ROLES.WORKER;
      form.avatar = "invalid-file" as unknown as File;

      expect(schema.value.safeParse(form).success).toBe(false);
    });

    it("accepts valid avatar File", () => {
      const { form, schema } = setup();

      form.avatar = new File(["image"], "avatar.png", {
        type: "image/png",
      });

      expect(schema.value.safeParse(form).success).toBe(true);
    });
  });

  describe("resetForm", () => {
    it("restores form values from current user", () => {
      const {
        form,
        user,
        resetForm,
        isImageRemoved,
      } = setup();

      form.name = "Updated Anna";
      form.email = "updated@example.com";
      form.position = "Senior Developer";
      form.role = ROLES.MANAGER;
      form.avatar = new File(["image"], "new-avatar.png");

      isImageRemoved.value = true;

      user.value = createUser({
        name: "Max",
        email: "max@example.com",
        position: "Designer",
        role: ROLES.ADMIN,
        avatar: null,
      });

      resetForm();

      expect(form).toEqual({
        name: "Max",
        email: "max@example.com",
        avatar: null,
        position: "Designer",
        role: ROLES.ADMIN,
      });

      expect(isImageRemoved.value).toBe(false);
    });
  });

  describe("removeImage", () => {
    it("marks the current avatar for removal", () => {
      const {
        isImageRemoved,
        removeImage,
      } = setup();

      expect(isImageRemoved.value).toBe(false);

      removeImage();

      expect(isImageRemoved.value).toBe(true);
    });
  });

  describe("saveUser", () => {
    it("closes the modal without API requests when nothing changed", async () => {
      const {
        isOpen,
        saveUser,
      } = setup();

      isOpen.value = true;

      await saveUser();

      expect(mocks.useUploadsApi).not.toHaveBeenCalled();
      expect(mocks.useUsersApi).not.toHaveBeenCalled();

      expect(isOpen.value).toBe(false);
    });

    it("updates profile without changing user role", async () => {
      const {
        form,
        isOpen,
        saveUser,
        callbacks,
      } = setup();

      form.name = "Updated Anna";

      const updateUser = vi.fn().mockResolvedValue(undefined);
      const updateUserRole = vi.fn();
      const uploadFile = vi.fn();
      const deleteFile = vi.fn();

      mocks.useUsersApi.mockReturnValue({
        updateUser,
        updateUserRole,
      });

      mocks.useUploadsApi.mockReturnValue({
        uploadFile,
        deleteFile,
      });

      await saveUser();

      expect(updateUser).toHaveBeenCalledWith("user-1", {
        name: "Updated Anna",
        email: "anna@example.com",
        position: "Developer",
        avatar: "https://example.com/avatar.png",
      });

      expect(updateUserRole).not.toHaveBeenCalled();
      expect(uploadFile).not.toHaveBeenCalled();

      expect(isOpen.value).toBe(false);

      expect(callbacks.onUpdated).toHaveBeenCalledOnce();

      expect(mocks.toastAdd).toHaveBeenCalledWith({
        title: "users.detail.toast.userUpdated",
        description: "users.detail.toast.userUpdatedDescription",
        color: "success",
      });
    });

    it("updates user role without updating profile", async () => {
      const {
        form,
        saveUser,
        callbacks,
      } = setup();

      form.role = ROLES.MANAGER;

      const updateUser = vi.fn();
      const updateUserRole = vi.fn().mockResolvedValue(undefined);

      mocks.useUsersApi.mockReturnValue({
        updateUser,
        updateUserRole,
      });

      mocks.useUploadsApi.mockReturnValue({
        uploadFile: vi.fn(),
        deleteFile: vi.fn(),
      });

      await saveUser();

      expect(updateUserRole).toHaveBeenCalledWith(
        "user-1",
        ROLES.MANAGER,
      );

      expect(updateUser).not.toHaveBeenCalled();

      expect(callbacks.onUpdated).toHaveBeenCalledOnce();
    });

    it("uploads avatar and updates profile with uploaded URL", async () => {
      const {
        form,
        saveUser,
        callbacks,
      } = setup();

      const file = new File(["image"], "new-avatar.png", {
        type: "image/png",
      });

      form.avatar = file;

      const uploadFile = vi.fn().mockResolvedValue({
        url: "https://example.com/new-avatar.png",
        path: "uploads/new-avatar.png",
      });

      const updateUser = vi.fn().mockResolvedValue(undefined);
      const deleteFile = vi.fn();

      mocks.useUploadsApi.mockReturnValue({
        uploadFile,
        deleteFile,
      });

      mocks.useUsersApi.mockReturnValue({
        updateUser,
        updateUserRole: vi.fn(),
      });

      await saveUser();

      expect(uploadFile).toHaveBeenCalledWith(file);

      expect(updateUser).toHaveBeenCalledWith("user-1", {
        name: "Anna",
        email: "anna@example.com",
        position: "Developer",
        avatar: "https://example.com/new-avatar.png",
      });

      expect(
        uploadFile.mock.invocationCallOrder[0],
      ).toBeLessThan(
        updateUser.mock.invocationCallOrder[0],
      );

      expect(deleteFile).not.toHaveBeenCalled();

      expect(callbacks.onUpdated).toHaveBeenCalledOnce();
    });

    it("sets avatar to null when image is removed", async () => {
      const {
        removeImage,
        saveUser,
      } = setup();

      removeImage();

      const updateUser = vi.fn().mockResolvedValue(undefined);

      mocks.useUsersApi.mockReturnValue({
        updateUser,
        updateUserRole: vi.fn(),
      });

      mocks.useUploadsApi.mockReturnValue({
        uploadFile: vi.fn(),
        deleteFile: vi.fn(),
      });

      await saveUser();

      expect(updateUser).toHaveBeenCalledWith("user-1", {
        name: "Anna",
        email: "anna@example.com",
        position: "Developer",
        avatar: null,
      });
    });

    it("updates role before uploading avatar and updating profile", async () => {
      const {
        form,
        saveUser,
      } = setup();

      form.role = ROLES.MANAGER;
      form.avatar = new File(["image"], "avatar.png");

      const updateUserRole = vi.fn().mockResolvedValue(undefined);

      const uploadFile = vi.fn().mockResolvedValue({
        url: "https://example.com/new-avatar.png",
        path: "uploads/new-avatar.png",
      });

      const updateUser = vi.fn().mockResolvedValue(undefined);

      mocks.useUsersApi.mockReturnValue({
        updateUser,
        updateUserRole,
      });

      mocks.useUploadsApi.mockReturnValue({
        uploadFile,
        deleteFile: vi.fn(),
      });

      await saveUser();

      expect(updateUserRole).toHaveBeenCalledOnce();
      expect(uploadFile).toHaveBeenCalledOnce();
      expect(updateUser).toHaveBeenCalledOnce();

      expect(updateUserRole.mock.invocationCallOrder[0]).toBeLessThan(
        uploadFile.mock.invocationCallOrder[0],
      );

      expect(uploadFile.mock.invocationCallOrder[0]).toBeLessThan(
        updateUser.mock.invocationCallOrder[0],
      );
    });

    it("deletes uploaded avatar when profile update fails", async () => {
      const {
        form,
        isOpen,
        isSaving,
        saveUser,
        callbacks,
      } = setup();

      form.avatar = new File(["image"], "new-avatar.png");

      const error = new Error("Failed to update profile");

      const uploadFile = vi.fn().mockResolvedValue({
        url: "https://example.com/new-avatar.png",
        path: "uploads/new-avatar.png",
      });

      const deleteFile = vi.fn().mockResolvedValue(undefined);
      const updateUser = vi.fn().mockRejectedValue(error);

      mocks.useUploadsApi.mockReturnValue({
        uploadFile,
        deleteFile,
      });

      mocks.useUsersApi.mockReturnValue({
        updateUser,
        updateUserRole: vi.fn(),
      });

      const consoleError = vi
        .spyOn(console, "error")
        .mockImplementation(() => {});

      isOpen.value = true;

      await saveUser();

      expect(deleteFile).toHaveBeenCalledWith(
        "uploads/new-avatar.png",
      );

      expect(consoleError).toHaveBeenCalledWith(
        "Failed to update user:",
        error,
      );

      expect(mocks.toastAdd).toHaveBeenCalledWith({
        title: "users.detail.toast.updateFailed",
        description: "users.detail.toast.tryAgain",
        color: "error",
      });

      expect(isOpen.value).toBe(true);
      expect(isSaving.value).toBe(false);

      expect(callbacks.onUpdated).not.toHaveBeenCalled();

      consoleError.mockRestore();
    });

    it("continues handling the original error when avatar rollback fails", async () => {
      const {
        form,
        saveUser,
        isSaving,
      } = setup();

      form.avatar = new File(["image"], "new-avatar.png");

      const updateError = new Error("Profile update failed");
      const deleteError = new Error("Image deletion failed");

      const uploadFile = vi.fn().mockResolvedValue({
        url: "https://example.com/new-avatar.png",
        path: "uploads/new-avatar.png",
      });

      const deleteFile = vi.fn().mockRejectedValue(deleteError);
      const updateUser = vi.fn().mockRejectedValue(updateError);

      mocks.useUploadsApi.mockReturnValue({
        uploadFile,
        deleteFile,
      });

      mocks.useUsersApi.mockReturnValue({
        updateUser,
        updateUserRole: vi.fn(),
      });

      const consoleError = vi
        .spyOn(console, "error")
        .mockImplementation(() => {});

      await expect(saveUser()).resolves.toBeUndefined();

      expect(consoleError).toHaveBeenCalledWith(
        "Failed to delete uploaded image:",
        deleteError,
      );

      expect(consoleError).toHaveBeenCalledWith(
        "Failed to update user:",
        updateError,
      );

      expect(mocks.toastAdd).toHaveBeenCalledWith({
        title: "users.detail.toast.updateFailed",
        description: "users.detail.toast.tryAgain",
        color: "error",
      });

      expect(isSaving.value).toBe(false);

      consoleError.mockRestore();
    });

    it("does not update profile when role update fails", async () => {
      const {
        form,
        saveUser,
        callbacks,
      } = setup();

      form.role = ROLES.MANAGER;
      form.name = "Updated Anna";

      const error = new Error("Role update failed");

      const updateUserRole = vi.fn().mockRejectedValue(error);
      const updateUser = vi.fn();
      const uploadFile = vi.fn();
      const deleteFile = vi.fn();

      mocks.useUsersApi.mockReturnValue({
        updateUser,
        updateUserRole,
      });

      mocks.useUploadsApi.mockReturnValue({
        uploadFile,
        deleteFile,
      });

      const consoleError = vi
        .spyOn(console, "error")
        .mockImplementation(() => {});

      await saveUser();

      expect(updateUserRole).toHaveBeenCalledOnce();
      expect(updateUser).not.toHaveBeenCalled();
      expect(uploadFile).not.toHaveBeenCalled();

      expect(callbacks.onUpdated).not.toHaveBeenCalled();

      expect(mocks.toastAdd).toHaveBeenCalledWith({
        title: "users.detail.toast.updateFailed",
        description: "users.detail.toast.tryAgain",
        color: "error",
      });

      consoleError.mockRestore();
    });

    it("prevents duplicate requests while saving", async () => {
      const {
        form,
        isSaving,
        saveUser,
      } = setup();

      form.name = "Updated Anna";

      let resolveRequest!: () => void;

      const updateUser = vi.fn(
        () =>
          new Promise<void>((resolve) => {
            resolveRequest = resolve;
          }),
      );

      mocks.useUsersApi.mockReturnValue({
        updateUser,
        updateUserRole: vi.fn(),
      });

      mocks.useUploadsApi.mockReturnValue({
        uploadFile: vi.fn(),
        deleteFile: vi.fn(),
      });

      const firstRequest = saveUser();

      expect(isSaving.value).toBe(true);

      await saveUser();

      expect(updateUser).toHaveBeenCalledOnce();

      resolveRequest();

      await firstRequest;

      expect(isSaving.value).toBe(false);
    });
  });
});
