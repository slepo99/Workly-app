
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { ref } from "vue";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";

import { useProjectsStore } from "~/stores/projects";
import { PROJECTS_PAGINATION } from "~/constants/api";
import { PROJECT_STATUSES } from "~/constants/projectStatuses";

import type {
  ProjectModel,
  ProjectsResponseModel,
} from "~/composables/api/useProjectsApi/types";

const mocks = vi.hoisted(() => ({
  useProjectsApi: vi.fn(),
  usePermissions: vi.fn(),
}));

mockNuxtImport("useProjectsApi", () => mocks.useProjectsApi);
mockNuxtImport("usePermissions", () => mocks.usePermissions);

function createProject(id = "project-1"): ProjectModel {
  return {
    id,
    name: "Workly",
    description: "Project management platform",
    status: PROJECT_STATUSES.ACTIVE,
    createdAt: "2026-01-01T10:00:00",
    updatedAt: "2026-01-05T10:00:00",
    completionPercent: 50,
    tasksCount: 10,
    image: "https://example.com/project.png",
  };
}

function createProjectsResponse(
  overrides: Partial<ProjectsResponseModel> = {},
): ProjectsResponseModel {
  return {
    page: 1,
    limit: PROJECTS_PAGINATION.LIMIT,
    total: 1,
    totalPages: 1,
    projects: [createProject()],
    ...overrides,
  };
}

describe("useProjectsStore", () => {
  beforeEach(() => {
    setActivePinia(createPinia());

    vi.clearAllMocks();

    mocks.usePermissions.mockReturnValue({
      isManagement: ref(true),
    });
  });

  describe("initial state", () => {
    it("initializes with default values", () => {
      const store = useProjectsStore();

      expect(store.projects).toEqual([]);
      expect(store.page).toBe(PROJECTS_PAGINATION.PAGE);
      expect(store.total).toBe(0);
      expect(store.totalPages).toBe(0);
      expect(store.search).toBe("");
      expect(store.selectedStatus).toEqual([]);
    });
  });

  describe("resetSearch", () => {
    it("resets search to an empty string", () => {
      const store = useProjectsStore();

      store.search = "Workly";

      store.resetSearch();

      expect(store.search).toBe("");
    });
  });

  describe("loadProjects", () => {
    it("loads projects for management users", async () => {
      const store = useProjectsStore();
      const response = createProjectsResponse();

      store.search = "Workly";
      store.selectedStatus = [PROJECT_STATUSES.ACTIVE];

      const getProjects = vi.fn().mockResolvedValue(response);

      mocks.useProjectsApi.mockReturnValue({ getProjects });

      await store.loadProjects();

      expect(getProjects).toHaveBeenCalledOnce();

      expect(getProjects).toHaveBeenCalledWith(
        expect.objectContaining({
          page: 1,
          limit: 11,
          offset: 0,
          search: "Workly",
          statuses: [PROJECT_STATUSES.ACTIVE],
          signal: expect.any(AbortSignal),
        }),
      );

      expect(store.projects).toEqual(response.projects);
      expect(store.page).toBe(response.page);
      expect(store.total).toBe(response.total);
      expect(store.totalPages).toBe(response.totalPages);
    });

    it("loads projects for non-management users", async () => {
      const store = useProjectsStore();

      mocks.usePermissions.mockReturnValue({
        isManagement: ref(false),
      });

      const getProjects = vi.fn().mockResolvedValue(
        createProjectsResponse(),
      );

      mocks.useProjectsApi.mockReturnValue({ getProjects });

      await store.loadProjects();

      expect(getProjects).toHaveBeenCalledWith(
        expect.objectContaining({
          page: PROJECTS_PAGINATION.PAGE,
          limit: PROJECTS_PAGINATION.LIMIT,
          offset: 0,
        }),
      );
    });

    it("calculates the offset when loading another page", async () => {
      const store = useProjectsStore();

      const getProjects = vi.fn().mockResolvedValue(
        createProjectsResponse({
          page: 2,
        }),
      );

      mocks.useProjectsApi.mockReturnValue({ getProjects });

      await store.loadProjects(2);

      expect(getProjects).toHaveBeenCalledWith(
        expect.objectContaining({
          page: 2,
          limit: PROJECTS_PAGINATION.LIMIT,
          offset: 11,
        }),
      );
    });

    it("propagates errors when the request fails", async () => {
      const store = useProjectsStore();
      const error = new Error("Failed to load projects");

      const getProjects = vi.fn().mockRejectedValue(error);

      mocks.useProjectsApi.mockReturnValue({ getProjects });

      await expect(store.loadProjects()).rejects.toBe(error);
    });

    it("does not update the store after cancelling a request", async () => {
      const store = useProjectsStore();

      let resolveRequest!: (value: ProjectsResponseModel) => void;

      const getProjects = vi.fn(
        (_params: { signal: AbortSignal }) =>
          new Promise<ProjectsResponseModel>((resolve) => {
            resolveRequest = resolve;
          }),
      );

      mocks.useProjectsApi.mockReturnValue({ getProjects });

      const request = store.loadProjects();

      const call = getProjects.mock.calls[0];
      expect(call).toBeDefined();

      const signal = call![0].signal;

      expect(signal.aborted).toBe(false);

      store.cancelProjectsLoad();

      expect(signal.aborted).toBe(true);

      resolveRequest(createProjectsResponse());

      await request;

      expect(store.projects).toEqual([]);
      expect(store.page).toBe(PROJECTS_PAGINATION.PAGE);
      expect(store.total).toBe(0);
      expect(store.totalPages).toBe(0);
    });

    it("does not propagate errors from cancelled requests", async () => {
      const store = useProjectsStore();
      const error = new Error("Request aborted");

      let rejectRequest!: (reason: Error) => void;

      const getProjects = vi.fn(
        () =>
          new Promise<ProjectsResponseModel>((_, reject) => {
            rejectRequest = reject;
          }),
      );

      mocks.useProjectsApi.mockReturnValue({ getProjects });

      const request = store.loadProjects();

      store.cancelProjectsLoad();

      rejectRequest(error);

      await expect(request).resolves.toBeUndefined();
    });

    it("cancels the previous request when loading projects again", async () => {
      const store = useProjectsStore();

      let resolveFirstRequest!: (
        value: ProjectsResponseModel,
      ) => void;

      const firstResponse = new Promise<ProjectsResponseModel>(
        (resolve) => {
          resolveFirstRequest = resolve;
        },
      );

      const secondResponse = createProjectsResponse({
        page: 2,
        total: 15,
        totalPages: 2,
        projects: [createProject("project-2")],
      });

      const getProjects = vi
        .fn()
        .mockReturnValueOnce(firstResponse)
        .mockResolvedValueOnce(secondResponse);

      mocks.useProjectsApi.mockReturnValue({ getProjects });

      const firstRequest = store.loadProjects(1);

      const firstSignal = getProjects.mock.calls[0][0].signal;

      const secondRequest = store.loadProjects(2);

      expect(firstSignal.aborted).toBe(true);

      await secondRequest;

      resolveFirstRequest(
        createProjectsResponse({
          projects: [createProject("outdated-project")],
        }),
      );

      await firstRequest;

      expect(store.projects).toEqual(secondResponse.projects);
      expect(store.page).toBe(2);
      expect(store.total).toBe(15);
      expect(store.totalPages).toBe(2);
    });
  });

  describe("cancelProjectsLoad", () => {
    it("does nothing when there is no active request", () => {
      const store = useProjectsStore();

      expect(() => store.cancelProjectsLoad()).not.toThrow();
    });
  });
});
