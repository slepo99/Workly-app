import { getProjects } from "~~/server/services/projects.service";
import { ROLE_GROUPS, type Role } from "~~/server/constants/roles";
import { requireRole } from "~~/server/utils/requireRole";
import { parseRequestData } from "~~/server/utils/validation";
import { z } from "zod";
import {
  PROJECT_STATUSES,
  type ProjectStatus,
} from "~~/server/constants/projectStatuses";

export default defineEventHandler(async (event) => {
  const currentUser = await requireRole(event, ROLE_GROUPS.ALL);

  const query = getQuery(event);

  const {
    page,
    limit,
    offset: requestedOffset,
  } = parseRequestData(
    z.object({
      page: z.coerce.number().int().positive().default(1),
      limit: z.coerce.number().int().positive().max(100).default(12),
      offset: z.coerce.number().int().nonnegative().optional(),
    }),
    query,
  );

  const offset = requestedOffset ?? (page - 1) * limit;
  const search = typeof query.search === "string" ? query.search.trim() : "";

  const rawStatus = query.status;

  const statuses = (
    Array.isArray(rawStatus) ? rawStatus : rawStatus ? [rawStatus] : []
  ).filter((status): status is ProjectStatus =>
    Object.values(PROJECT_STATUSES).includes(status as ProjectStatus),
  );

  return await getProjects(
    currentUser.id,
    currentUser.role as Role,
    page,
    limit,
    offset,
    search,
    statuses,
  );
});
