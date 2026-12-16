import { z } from "zod";
import { getTasks } from "~~/server/services/tasks.service";
import { ROLE_GROUPS, type Role } from "~~/server/constants/roles";
import { requireRole } from "~~/server/utils/requireRole";
import { isTaskSort, type TaskSort } from "~~/server/constants/taskSort";
import { parseRequestData } from "~~/server/utils/validation";

export default defineEventHandler(async (event) => {
  const currentUser = await requireRole(event, ROLE_GROUPS.ALL);

  const query = getQuery(event);

  const { page, limit } = parseRequestData(
    z.object({
      page: z.coerce.number().int().positive().default(1),
      limit: z.coerce.number().int().positive().max(100).default(20),
    }),
    query,
  );

  const sortParam = typeof query.sort === "string" ? query.sort : "updatedAt";

  const sort: TaskSort = isTaskSort(sortParam) ? sortParam : "updatedAt";

  return await getTasks(
    currentUser.id,
    currentUser.role as Role,
    page,
    limit,
    sort,
  );
});
