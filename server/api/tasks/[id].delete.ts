import { deleteTaskById } from "~~/server/services/tasks.service";
import { ROLE_GROUPS } from "~~/server/constants/roles";
import type { Role } from "~~/server/constants/roles";
import { requireRole } from "~~/server/utils/requireRole";

export default defineEventHandler(async (event) => {
  const currentUser = await requireRole(event, ROLE_GROUPS.MANAGEMENT);
  const id = getRouterParam(event, "id");

  if (!id) {
    throw createError({
      statusCode: 400,
      statusMessage: "Task ID is required",
    });
  }

  // Применяем правила доступа к задаче непосредственно в запросе DELETE.
  const task = await deleteTaskById(
    id,
    currentUser.id,
    currentUser.role as Role,
  );

  if (!task) {
    throw createError({
      statusCode: 404,
      statusMessage: "Task not found",
    });
  }

  return task;
});
