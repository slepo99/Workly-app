import { getGroupedTasksByUserId } from "~~/server/services/grouped-tasks.service";
import { ROLE_GROUPS, type Role } from "~~/server/constants/roles";
import { requireRole } from "~~/server/utils/requireRole";
import { parseRequestData } from "~~/server/utils/validation";
import { z } from "zod";

export default defineEventHandler(async (event) => {
  const currentUser = await requireRole(event, ROLE_GROUPS.ALL);

  const targetUserId = getRouterParam(event, "id");

  if (!targetUserId) {
    throw createError({
      statusCode: 400,
      statusMessage: "User ID is required",
    });
  }

  const query = getQuery(event);

  const { page, limit } = parseRequestData(
    z.object({
      page: z.coerce.number().int().positive().default(1),
      limit: z.coerce.number().int().positive().max(100).default(5),
    }),
    query,
  );

  return await getGroupedTasksByUserId(
    targetUserId,
    currentUser.id,
    currentUser.role as Role,
    page,
    limit,
  );
});
