import { deleteMeetingById } from "~~/server/services/meetings.service";
import { ROLE_GROUPS } from "~~/server/constants/roles";
import { requireRole } from "~~/server/utils/requireRole";

export default defineEventHandler(async (event) => {
  const user = await requireRole(event, ROLE_GROUPS.ALL);
  const id = getRouterParam(event, "id");

  if (!id) {
    throw createError({
      statusCode: 400,
      statusMessage: "Meeting ID is required",
    });
  }

  const meeting = await deleteMeetingById(id, user.id);

  if (!meeting) {
    throw createError({
      statusCode: 404,
      statusMessage: "Meeting not found",
    });
  }

  return { success: true };
});
