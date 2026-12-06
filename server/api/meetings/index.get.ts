import { z } from "zod";
import { ROLE_GROUPS } from "~~/server/constants/roles";
import { getMeetings } from "~~/server/services/meetings.service";
import { requireRole } from "~~/server/utils/requireRole";

export default defineEventHandler(async (event) => {
  const user = await requireRole(event, ROLE_GROUPS.ALL);

  const query = getQuery(event);

  const { page, limit } = z
    .object({
      page: z.coerce.number().int().positive().default(1),
      limit: z.coerce.number().int().positive().max(100).default(12),
    })
    .parse(query);

  return await getMeetings(user.id, page, limit);
});
