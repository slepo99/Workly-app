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

const PROJECTS_ENDPOINT = "/projects";

export function useProjectsApi() {
  const { $api } = useNuxtApp();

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
    return $api<ProjectsResponseModel>(PROJECTS_ENDPOINT, {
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
    return $api(PROJECTS_ENDPOINT, {
      method: "POST",
      body: data,
    });
  };

  const updateProject = (id: string, data: UpdateProjectModel) => {
    return $api(`${PROJECTS_ENDPOINT}/${id}`, {
      method: "PATCH",
      body: data,
    });
  };

  const deleteProject = (id: string) => {
    return $api(`${PROJECTS_ENDPOINT}/${id}`, {
      method: "DELETE",
    });
  };

  const getProjectById = (id: string) => {
    return $api<ProjectModel>(`${PROJECTS_ENDPOINT}/${id}`);
  };

  const getAvailableUsersForProject = (projectId: string) => {
    return $api<UserModel[]>(
      `${PROJECTS_ENDPOINT}/${projectId}/available-users`,
    );
  };

  const getAvailableProjects = () => {
    return $api<AvailableProjectsModel[]>(`${PROJECTS_ENDPOINT}/available`);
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
