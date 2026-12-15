
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";

import { useProjectsApi } from "~/composables/api/useProjectsApi";
import { PROJECTS_PAGINATION } from "~/constants/api";
import { PROJECT_STATUSES } from "~/constants/projectStatuses";

import type {
  CreateProjectModel,
  UpdateProjectModel,
  ProjectModel,
  ProjectsResponseModel,
  AvailableProjectsModel,
} from "~/composables/api/useProjectsApi/types";

import type { UserModel } from "~/composables/api/useUsersApi/types";

const mocks = vi.hoisted(() => {
  const $api = vi.fn();

  const $fetch = Object.assign(vi.fn(), {
    create: vi.fn(() => $api),
  });

  return {
    $api,
    $fetch,
  };
});

mockNuxtImport("$fetch", () => mocks.$fetch);

function createProject(): ProjectModel {
  return {
    id: "project-1",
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

function createUser(): UserModel {
  return {
    id: "user-1",
    name: "Anna",
    email: "anna@example.com",
    role: "worker",
    position: "Developer",
    avatar: "https://example.com/avatar.png",
    createdAt: "2026-01-01T10:00:00",
  };
}

describe("useProjectsApi", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("getProjects", () => {
    it("sends request with default pagination and filters", async () => {
      const response: ProjectsResponseModel = {
        page: 1,
        limit: PROJECTS_PAGINATION.LIMIT,
        total: 1,
        totalPages: 1,
        projects: [createProject()],
      };

      mocks.$api.mockResolvedValue(response);

      const { getProjects } = useProjectsApi();

      const result = await getProjects({});

      expect(mocks.$api).toHaveBeenCalledWith("/projects", {
        signal: undefined,
        query: {
          page: PROJECTS_PAGINATION.PAGE,
          limit: PROJECTS_PAGINATION.LIMIT,
          offset: undefined,
          search: "",
          status: [],
        },
      });

      expect(result).toEqual(response);
    });

    it("sends request with provided filters and pagination", async () => {
      const response: ProjectsResponseModel = {
        page: 2,
        limit: 10,
        total: 15,
        totalPages: 2,
        projects: [createProject()],
      };

      const controller = new AbortController();

      mocks.$api.mockResolvedValue(response);

      const { getProjects } = useProjectsApi();

      const result = await getProjects({
        page: 2,
        limit: 10,
        offset: 10,
        search: "Workly",
        statuses: [
          PROJECT_STATUSES.ACTIVE,
          PROJECT_STATUSES.COMPLETED,
        ],
        signal: controller.signal,
      });

      expect(mocks.$api).toHaveBeenCalledWith("/projects", {
        signal: controller.signal,
        query: {
          page: 2,
          limit: 10,
          offset: 10,
          search: "Workly",
          status: [
            PROJECT_STATUSES.ACTIVE,
            PROJECT_STATUSES.COMPLETED,
          ],
        },
      });

      expect(result).toEqual(response);
    });
  });

  describe("createProject", () => {
    it("sends POST request with project data", async () => {
      const data: CreateProjectModel = {
        name: "Workly",
        description: "Project management platform",
        status: PROJECT_STATUSES.ACTIVE,
        image: "https://example.com/project.png",
      };

      const project = createProject();

      mocks.$api.mockResolvedValue(project);

      const { createProject: create } = useProjectsApi();

      const result = await create(data);

      expect(mocks.$api).toHaveBeenCalledWith("/projects", {
        method: "POST",
        body: data,
      });

      expect(result).toEqual(project);
    });
  });

  describe("updateProject", () => {
    it("sends PATCH request with project ID and update data", async () => {
      const data: UpdateProjectModel = {
        name: "Updated Workly",
        status: PROJECT_STATUSES.COMPLETED,
      };

      const updatedProject = {
        ...createProject(),
        ...data,
      };

      mocks.$api.mockResolvedValue(updatedProject);

      const { updateProject } = useProjectsApi();

      const result = await updateProject("project-1", data);

      expect(mocks.$api).toHaveBeenCalledWith(
        "/projects/project-1",
        {
          method: "PATCH",
          body: data,
        },
      );

      expect(result).toEqual(updatedProject);
    });
  });

  describe("deleteProject", () => {
    it("sends DELETE request with project ID", async () => {
      mocks.$api.mockResolvedValue(undefined);

      const { deleteProject } = useProjectsApi();

      await deleteProject("project-1");

      expect(mocks.$api).toHaveBeenCalledWith(
        "/projects/project-1",
        {
          method: "DELETE",
        },
      );
    });
  });

  describe("getProjectById", () => {
    it("sends GET request for a specific project", async () => {
      const project = createProject();

      mocks.$api.mockResolvedValue(project);

      const { getProjectById } = useProjectsApi();

      const result = await getProjectById("project-1");

      expect(mocks.$api).toHaveBeenCalledWith(
        "/projects/project-1",
      );

      expect(result).toEqual(project);
    });
  });

  describe("getAvailableUsersForProject", () => {
    it("sends GET request for available project users", async () => {
      const users = [createUser()];

      mocks.$api.mockResolvedValue(users);

      const { getAvailableUsersForProject } = useProjectsApi();

      const result = await getAvailableUsersForProject("project-1");

      expect(mocks.$api).toHaveBeenCalledWith(
        "/projects/project-1/available-users",
      );

      expect(result).toEqual(users);
    });
  });

  describe("getAvailableProjects", () => {
    it("sends GET request for available projects", async () => {
      const projects: AvailableProjectsModel[] = [
        {
          id: "project-1",
          name: "Workly",
        },
        {
          id: "project-2",
          name: "Another project",
        },
      ];

      mocks.$api.mockResolvedValue(projects);

      const { getAvailableProjects } = useProjectsApi();

      const result = await getAvailableProjects();

      expect(mocks.$api).toHaveBeenCalledWith(
        "/projects/available",
      );

      expect(result).toEqual(projects);
    });
  });
});
