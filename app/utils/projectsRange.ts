import { PROJECTS_PAGINATION } from "~/constants/api";

export function getProjectsRange(page: number, hasCreateCard: boolean) {
  const full = PROJECTS_PAGINATION.LIMIT;
  const first = hasCreateCard ? full - 1 : full;

  if (page <= 1) return { offset: 0, limit: first };

  return { offset: first + (page - 2) * full, limit: full };
}
