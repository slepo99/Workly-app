import { updateTaskComment } from "~~/server/services/taskComments.service";
import { createTaskCommentSchema } from "~~/server/validation/task-comments.schema";
import { ROLE_GROUPS, type Role } from "~~/server/constants/roles";
import { requireRole } from "~~/server/utils/requireRole";
import { parseRequestData } from "~~/server/utils/validation";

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

  const body = parseRequestData(
    createTaskCommentSchema,
    await readBody(event),
  );

  const comment = await updateTaskComment(
    taskId,
    commentId,
    currentUser.id,
    currentUser.role as Role,
    body.content,
  );

  if (!comment) {
    throw createError({
      statusCode: 404,
      statusMessage: "Task or comment not found",
    });
  }

  return comment;
});
