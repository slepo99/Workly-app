import type {
  UsersModelResponse,
  UsersStatsModel,
  UserModel,
  UserPersonalStatsModel,
  UserUpdateModel,
} from "./types";
import type { ROLE } from "~/constants/roles";
import { USERS_PAGINATION } from "~/constants/api";
export function useUsersApi() {
  const { $api } = useNuxtApp();

  enum API {
    GET_USERS = "/users",
    GET_USERS_STATS = "/users/stats",
  }

  const getUsers = ({
    page = USERS_PAGINATION.PAGE,
    limit = USERS_PAGINATION.LIMIT,
    search = "",
    signal,
  }: {
    page?: number;
    limit?: number;
    search?: string;
    signal?: AbortSignal;
  }) => {
    return $api<UsersModelResponse>(API.GET_USERS, {
      signal,
      query: {
        page,
        limit,
        search,
      },
    });
  };

  const deleteUser = (userId: string) => {
    return $api(`${API.GET_USERS}/${userId}`, {
      method: "DELETE",
    });
  };

  const getUsersStats = () => {
    return $api<UsersStatsModel>(API.GET_USERS_STATS);
  };

  const getUserById = (userId: string) => {
    return $api<UserModel>(`${API.GET_USERS}/${userId}`);
  };

  const getUserPersonalStats = (userId: string) => {
    return $api<UserPersonalStatsModel>(
      `${API.GET_USERS}/${userId}/personal-stats`,
    );
  };

  const updateUser = (userId: string, body: UserUpdateModel) => {
    return $api<UserModel>(`${API.GET_USERS}/${userId}`, {
      method: "PATCH",
      body,
    });
  };

  const updateUserRole = (userId: string, role: ROLE) => {
    return $api<UserModel>(`${API.GET_USERS}/${userId}/role`, {
      method: "PATCH",
      body: {
        role,
      },
    });
  };
  return {
    getUsers,
    deleteUser,
    getUsersStats,
    getUserById,
    getUserPersonalStats,
    updateUser,
    updateUserRole,
  };
}
