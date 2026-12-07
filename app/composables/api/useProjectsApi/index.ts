import type {
  CreateProjectModel,
  UpdateProjectModel,
  ProjectsResponseModel,
  ProjectModel,
  AvailableProjectsModel,
} from "./types";

import type { UserModel } from "~/composables/api/useUsersApi/types";
import { PROJECTS_PAGINATION } from "~/constants/api";
import type { ProjectStatus } from "~/constants/projectStatuses";

export function useProjectsApi() {
  const { $api } = useNuxtApp();

  enum API {
    GET_PROJECTS = "/projects",
    CREATE_PROJECT = "/projects",
    UPDATE_PROJECT = "/projects",
    DELETE_PROJECT = "/projects",
  }

  const getProjects = ({
    page = PROJECTS_PAGINATION.PAGE,
    limit = PROJECTS_PAGINATION.LIMIT,
    offset,
    search = "",
    statuses = [],
    signal,
  }: {
    page?: number;
    limit?: number;
    offset?: number;
    search?: string;
    statuses?: ProjectStatus[];
    signal?: AbortSignal;
  }) => {
    return $api<ProjectsResponseModel>(API.GET_PROJECTS, {
      signal,
      query: {
        page,
        limit,
        offset,
        search,
        status: statuses,
      },
    });
  };

  const createProject = (data: CreateProjectModel) => {
    return $api(API.CREATE_PROJECT, {
      method: "POST",
      body: data,
    });
  };

  const updateProject = (id: string, data: UpdateProjectModel) => {
    return $api(`${API.UPDATE_PROJECT}/${id}`, {
      method: "PATCH",
      body: data,
    });
  };

  const deleteProject = (id: string) => {
    return $api(API.DELETE_PROJECT, {
      method: "DELETE",
    });
  };

  const getProjectById = (id: string) => {
    return $api<ProjectModel>(`${API.GET_PROJECTS}/${id}`);
  };

  const getAvailableUsersForProject = (projectId: string) => {
    return $api<UserModel[]>(
      `${API.GET_PROJECTS}/${projectId}/available-users`,
    );
  };

  const getAvailableProjects = () => {
    return $api<AvailableProjectsModel[]>(`${API.CREATE_PROJECT}/available`);
  };

  return {
    getProjects,
    createProject,
    updateProject,
    deleteProject,
    getProjectById,
    getAvailableUsersForProject,
    getAvailableProjects,
  };
}
