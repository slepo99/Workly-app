import type { ROLE } from "~/constants/roles";
export interface UserModel {
  id: string;
  name: string;
  email: string;
  role: ROLE;
  position: string | null;
  avatar: string | null;
  createdAt: string;
}

export interface UsersModelResponse {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  users: UserModel[];
}

export interface UsersStatsModel {
  totalUsers: number;
  totalAdmins: number;
  totalManagers: number;
  totalWorkers: number;
}

export interface UserPersonalStatsModel {
  proejctsCount: number;
  activeTasks: number;
  completedTasks: number;
  pendingTasks: number;
  totalTasks: number;
  tasksCompletitionRate: number;
}

// export interface UserUpdateModel
//   extends Omit<Pick<UserModel, "name" | "email" | "avatar" | "position">, "position"> {
//   position: string;
// }

// export interface UserUpdateModelWothRole extends UserUpdateModel {
//   role: ROLE;
//   avatar: File | null;
// }

export interface UserUpdateModel extends Omit<
  UserModel,
  "id" | "role" | "createdAt"
> {
  position: string;
}

export interface UserUpdateFormModel extends Omit<UserUpdateModel, "avatar"> {
  role: ROLE;
  avatar: File | null;
}
