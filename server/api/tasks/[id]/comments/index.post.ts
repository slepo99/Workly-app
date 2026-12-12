import { createTaskComment } from "~~/server/services/taskComments.service";
import { createTaskCommentSchema } from "~~/server/validation/task-comments.schema";
import { ROLE_GROUPS, type Role } from "~~/server/constants/roles";
import { requireRole } from "~~/server/utils/requireRole";
import { parseRequestData } from "~~/server/utils/validation";

export default defineEventHandler(async (event) => {
  const currentUser = await requireRole(event, ROLE_GROUPS.ALL);

  const taskId = getRouterParam(event, "id");

  if (!taskId) {
    throw createError({
      statusCode: 400,
      statusMessage: "Task ID is required",
    });
  }

  const body = parseRequestData(
    createTaskCommentSchema,
    await readBody(event),
  );

  const comment = await createTaskComment(
    taskId,
    currentUser.id,
    currentUser.role as Role,
    body.content,
  );

  if (!comment) {
    throw createError({
      statusCode: 404,
      statusMessage: "Task not found",
    });
  }

  return comment;
});
