
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";

import { useAuthStore } from "~/stores/auth";
import { ROLES } from "~/constants/roles";

import type {
  AuthUser,
  Login,
  Register,
} from "~/composables/api/useAuthApi/types";

const mocks = vi.hoisted(() => ({
  useAuthApi: vi.fn(),
  resetAllStores: vi.fn(),
  postMessage: vi.fn(),
  close: vi.fn(),
}));

mockNuxtImport("useAuthApi", () => mocks.useAuthApi);

vi.mock("~/composables/useResetStores", () => ({
  useResetStores: () => ({
    resetAllStores: mocks.resetAllStores,
  }),
}));

class MockBroadcastChannel {
  constructor(public name: string) {}

  postMessage = mocks.postMessage;
  close = mocks.close;
}

function createUser(): AuthUser {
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

describe("useAuthStore", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();

    vi.stubGlobal(
      "BroadcastChannel",
      MockBroadcastChannel as unknown as typeof BroadcastChannel,
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe("initial state", () => {
    it("initializes with default values", () => {
      const store = useAuthStore();

      expect(store.user).toBeNull();
      expect(store.isLoading).toBe(false);
      expect(store.isInitialized).toBe(false);
      expect(store.registratedUser).toBeNull();
    });
  });

  describe("getters", () => {
    it("returns false when the user is not authenticated", () => {
      const store = useAuthStore();

      expect(store.isAuthenticated).toBe(false);
    });

    it("returns true when the user is authenticated", () => {
      const store = useAuthStore();

      store.user = createUser();

      expect(store.isAuthenticated).toBe(true);
    });

    it("returns false when there is no registered user", () => {
      const store = useAuthStore();

      expect(store.isRegistrated).toBe(false);
    });

    it("returns true when a user has been registered", () => {
      const store = useAuthStore();

      store.registratedUser = createUser();

      expect(store.isRegistrated).toBe(true);
    });
  });

  describe("login", () => {
    it("authenticates a user and updates the store", async () => {
      const store = useAuthStore();
      const user = createUser();

      const credentials: Login = {
        email: "anna@example.com",
        password: "password123",
      };

      const login = vi.fn().mockResolvedValue(user);

      mocks.useAuthApi.mockReturnValue({ login });

      let resolveLogin!: (value: AuthUser) => void;

      const pendingLogin = new Promise<AuthUser>((resolve) => {
        resolveLogin = resolve;
      });

      login.mockReturnValue(pendingLogin);

      const request = store.login(credentials);

      expect(store.isLoading).toBe(true);

      expect(login).toHaveBeenCalledWith(credentials);

      resolveLogin(user);

      await request;

      expect(store.user).toEqual(user);
      expect(store.isLoading).toBe(false);
    });

    it("resets loading state when login fails", async () => {
      const store = useAuthStore();
      const error = new Error("Invalid credentials");

      const login = vi.fn().mockRejectedValue(error);

      mocks.useAuthApi.mockReturnValue({ login });

      await expect(
        store.login({
          email: "anna@example.com",
          password: "wrong-password",
        }),
      ).rejects.toBe(error);

      expect(store.isLoading).toBe(false);
    });
  });

  describe("fetchMe", () => {
    it("loads the current user and marks initialization as complete", async () => {
      const store = useAuthStore();
      const user = createUser();

      const getMe = vi.fn().mockResolvedValue(user);

      mocks.useAuthApi.mockReturnValue({ getMe });

      await store.fetchMe();

      expect(getMe).toHaveBeenCalledOnce();
      expect(store.user).toEqual(user);
      expect(store.isInitialized).toBe(true);
    });

    it("sets user to null when fetching the current user fails", async () => {
      const store = useAuthStore();

      store.user = createUser();

      const getMe = vi.fn().mockRejectedValue(
        new Error("Unauthorized"),
      );

      mocks.useAuthApi.mockReturnValue({ getMe });

      await store.fetchMe();

      expect(store.user).toBeNull();
      expect(store.isInitialized).toBe(true);
    });

    it("does not fetch the user again after initialization", async () => {
      const store = useAuthStore();

      const user = createUser();

      store.user = user;
      store.isInitialized = true;

      await store.fetchMe();

      expect(mocks.useAuthApi).not.toHaveBeenCalled();
      expect(store.user).toEqual(user);
    });
  });

  describe("logout", () => {
    it("logs out and resets all stores", async () => {
      const store = useAuthStore();

      const logout = vi.fn().mockResolvedValue(undefined);

      mocks.useAuthApi.mockReturnValue({ logout });

      await store.logout();

      expect(logout).toHaveBeenCalledOnce();
      expect(mocks.resetAllStores).toHaveBeenCalledOnce();
    });

    it("broadcasts logout to other tabs on the client", async () => {
      const store = useAuthStore();

      const logout = vi.fn().mockResolvedValue(undefined);

      mocks.useAuthApi.mockReturnValue({ logout });

      await store.logout();

      if (typeof window !== "undefined") {
        expect(mocks.postMessage).toHaveBeenCalledWith({
          type: "logout",
        });

        expect(mocks.close).toHaveBeenCalledOnce();
      }
    });

    it("does not reset stores when the API logout fails", async () => {
      const store = useAuthStore();
      const error = new Error("Logout failed");

      const logout = vi.fn().mockRejectedValue(error);

      mocks.useAuthApi.mockReturnValue({ logout });

      await expect(store.logout()).rejects.toBe(error);

      expect(mocks.resetAllStores).not.toHaveBeenCalled();
      expect(mocks.postMessage).not.toHaveBeenCalled();
    });
  });

  describe("clearAuth", () => {
    it("clears the authenticated user and marks initialization as complete", () => {
      const store = useAuthStore();

      store.user = createUser();
      store.isInitialized = false;

      store.clearAuth();

      expect(store.user).toBeNull();
      expect(store.isInitialized).toBe(true);
    });
  });

  describe("register", () => {
    it("registers a user and updates the store", async () => {
      const store = useAuthStore();
      const user = createUser();

      const data: Register = {
        name: "Anna",
        email: "anna@example.com",
        password: "password123",
      };

      const register = vi.fn().mockResolvedValue(user);

      mocks.useAuthApi.mockReturnValue({ register });

      let resolveRegister!: (value: AuthUser) => void;

      const pendingRegister = new Promise<AuthUser>((resolve) => {
        resolveRegister = resolve;
      });

      register.mockReturnValue(pendingRegister);

      store.registratedUser = createUser();

      const request = store.register(data);

      expect(store.isLoading).toBe(true);
      expect(store.registratedUser).toBeNull();

      expect(register).toHaveBeenCalledWith(data);

      resolveRegister(user);

      await request;

      expect(store.registratedUser).toEqual(user);
      expect(store.isLoading).toBe(false);
    });

    it("resets loading state when registration fails", async () => {
      const store = useAuthStore();
      const error = new Error("Registration failed");

      const register = vi.fn().mockRejectedValue(error);

      mocks.useAuthApi.mockReturnValue({ register });

      store.registratedUser = createUser();

      await expect(
        store.register({
          name: "Anna",
          email: "anna@example.com",
          password: "password123",
        }),
      ).rejects.toBe(error);

      expect(store.registratedUser).toBeNull();
      expect(store.isLoading).toBe(false);
    });
  });
});
