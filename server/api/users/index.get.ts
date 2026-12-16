import { z } from "zod";
import { ROLE_GROUPS } from "~~/server/constants/roles";
import { requireRole } from "~~/server/utils/requireRole";
import { getUsers } from "~~/server/services/users.service";
import { parseRequestData } from "~~/server/utils/validation";

export default defineEventHandler(async (event) => {
  await requireRole(event, ROLE_GROUPS.ALL);
  const query = getQuery(event);

  const { page, limit } = parseRequestData(
    z.object({
      page: z.coerce.number().int().positive().default(1),
      limit: z.coerce.number().int().positive().max(100).default(12),
    }),
    query,
  );

  const search = typeof query.search === "string" ? query.search.trim() : "";

  return await getUsers(page, limit, search);
});
