
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { ref } from "vue";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";

import { useUserInfo } from "~/composables/components/user/useUserInfo";
import { ROLES } from "~/constants/roles";

import type { UserModel } from "~/composables/api/useUsersApi/types";

const mocks = vi.hoisted(() => ({
  useUsersApi: vi.fn(),
  useToast: vi.fn(),
  useI18n: vi.fn(),
  toastAdd: vi.fn(),
}));

mockNuxtImport("useUsersApi", () => mocks.useUsersApi);
mockNuxtImport("useToast", () => mocks.useToast);
mockNuxtImport("useI18n", () => mocks.useI18n);

function createUser(): UserModel {
  return {
    id: "user-1",
    name: "Anna",
    email: "anna@example.com",
    role: ROLES.WORKER,
    position: "Developer",
    avatar: "https://example.com/avatar.png",
    createdAt: "2026-01-01T10:00:00",
  };
}

describe("useUserInfo", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mocks.useToast.mockReturnValue({
      add: mocks.toastAdd,
    });

    mocks.useI18n.mockReturnValue({
      t: (key: string) => key,
    });
  });

  function setup() {
    const user = ref<UserModel>(createUser());

    const callbacks = {
      onUpdated: vi.fn(),
      onError: vi.fn(),
      onClose: vi.fn(),
    };

    const composable = useUserInfo(user, callbacks);

    return {
      ...composable,
      user,
      callbacks,
    };
  }

  describe("initial state", () => {
    it("initializes with default values", () => {
      const {
        isUserRemoveModalOpen,
        isUserRemoving,
      } = setup();

      expect(isUserRemoveModalOpen.value).toBe(false);
      expect(isUserRemoving.value).toBe(false);
    });
  });

  describe("onRemoveUser", () => {
    it("deletes user and calls onUpdated on success", async () => {
      const {
        user,
        isUserRemoving,
        isUserRemoveModalOpen,
        onRemoveUser,
        callbacks,
      } = setup();

      const deleteUser = vi.fn().mockResolvedValue(undefined);

      mocks.useUsersApi.mockReturnValue({
        deleteUser,
      });

      isUserRemoveModalOpen.value = true;

      await onRemoveUser();

      expect(deleteUser).toHaveBeenCalledWith("user-1");
      expect(deleteUser).toHaveBeenCalledOnce();

      expect(callbacks.onUpdated).toHaveBeenCalledOnce();

      expect(isUserRemoving.value).toBe(false);
      expect(isUserRemoveModalOpen.value).toBe(false);

      expect(mocks.toastAdd).not.toHaveBeenCalled();
    });

    it("sets loading state while deleting user", async () => {
      const {
        isUserRemoving,
        onRemoveUser,
      } = setup();

      let resolveRequest!: () => void;

      const deleteUser = vi.fn(
        () =>
          new Promise<void>((resolve) => {
            resolveRequest = resolve;
          }),
      );

      mocks.useUsersApi.mockReturnValue({
        deleteUser,
      });

      const request = onRemoveUser();

      expect(isUserRemoving.value).toBe(true);

      resolveRequest();

      await request;

      expect(isUserRemoving.value).toBe(false);
    });

    it("shows an error toast when deletion fails", async () => {
      const {
        isUserRemoving,
        isUserRemoveModalOpen,
        onRemoveUser,
        callbacks,
      } = setup();

      const error = new Error("Failed to delete user");

      const deleteUser = vi.fn().mockRejectedValue(error);

      mocks.useUsersApi.mockReturnValue({
        deleteUser,
      });

      isUserRemoveModalOpen.value = true;

      await onRemoveUser();

      expect(mocks.toastAdd).toHaveBeenCalledWith({
        title: "users.toast.deleteFailed",
        description: "Failed to delete user",
        color: "error",
      });

      expect(callbacks.onUpdated).not.toHaveBeenCalled();
      expect(callbacks.onError).not.toHaveBeenCalled();

      expect(isUserRemoving.value).toBe(false);
      expect(isUserRemoveModalOpen.value).toBe(false);
    });

    it("uses undefined description for non-Error rejections", async () => {
      const {
        onRemoveUser,
        callbacks,
      } = setup();

      const deleteUser = vi.fn().mockRejectedValue(
        "Unknown error",
      );

      mocks.useUsersApi.mockReturnValue({
        deleteUser,
      });

      await onRemoveUser();

      expect(mocks.toastAdd).toHaveBeenCalledWith({
        title: "users.toast.deleteFailed",
        description: undefined,
        color: "error",
      });

      expect(callbacks.onUpdated).not.toHaveBeenCalled();
    });
  });
});
