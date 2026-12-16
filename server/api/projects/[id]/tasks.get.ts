import { getRouterParam, getQuery } from "h3";

import { getTasksByProjectId } from "~~/server/services/projects.service";
import { requireRole } from "~~/server/utils/requireRole";
import { ROLE_GROUPS, type Role } from "~~/server/constants/roles";
import { parseRequestData } from "~~/server/utils/validation";
import { z } from "zod";

export default defineEventHandler(async (event) => {
  const currentUser = await requireRole(event, ROLE_GROUPS.ALL);

  const id = getRouterParam(event, "id");

  if (!id) {
    throw createError({
      statusCode: 400,
      statusMessage: "Project ID is required",
    });
  }

  const query = getQuery(event);

  const { page, limit } = parseRequestData(
    z.object({
      page: z.coerce.number().int().positive().default(1),
      limit: z.coerce.number().int().positive().max(100).default(20),
    }),
    query,
  );

  return await getTasksByProjectId(
    id,
    currentUser.id,
    currentUser.role as Role,
    page,
    limit,
  );
});
