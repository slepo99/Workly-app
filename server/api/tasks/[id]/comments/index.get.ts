import { getTaskComments } from "~~/server/services/taskComments.service";
import { ROLE_GROUPS, type Role } from "~~/server/constants/roles";
import { requireRole } from "~~/server/utils/requireRole";

export default defineEventHandler(async (event) => {
  const currentUser = await requireRole(event, ROLE_GROUPS.ALL);

  const taskId = getRouterParam(event, "id");

  if (!taskId) {
    throw createError({
      statusCode: 400,
      statusMessage: "Task ID is required",
    });
  }

  const comments = await getTaskComments(
    taskId,
    currentUser.id,
    currentUser.role as Role,
  );

  if (!comments) {
    throw createError({
      statusCode: 404,
      statusMessage: "Task not found",
    });
  }

  return comments;
});
