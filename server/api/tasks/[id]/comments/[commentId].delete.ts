import { deleteTaskComment } from "~~/server/services/taskComments.service";
import { ROLE_GROUPS, type Role } from "~~/server/constants/roles";
import { requireRole } from "~~/server/utils/requireRole";

export default defineEventHandler(async (event) => {
  const currentUser = await requireRole(event, ROLE_GROUPS.ALL);

  const taskId = getRouterParam(event, "id");
  const commentId = getRouterParam(event, "commentId");

  if (!taskId || !commentId) {
    throw createError({
      statusCode: 400,
      statusMessage: "Task ID and comment ID are required",
    });
  }

  const comment = await deleteTaskComment(
    taskId,
    commentId,
    currentUser.id,
    currentUser.role as Role,
  );

  if (!comment) {
    throw createError({
      statusCode: 404,
      statusMessage: "Task or comment not found",
    });
  }

  return { success: true };
});
