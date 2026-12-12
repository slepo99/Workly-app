import { updateMeetingById } from "~~/server/services/meetings.service";
import { updateMeetingSchema } from "~~/server/validation/meetings.schema";
import { ROLE_GROUPS, type Role } from "~~/server/constants/roles";
import { requireRole } from "~~/server/utils/requireRole";
import { parseRequestData } from "~~/server/utils/validation";

export default defineEventHandler(async (event) => {
  const user = await requireRole(event, ROLE_GROUPS.ALL);

  const id = getRouterParam(event, "id");

  if (!id) {
    throw createError({
      statusCode: 400,
      statusMessage: "Meeting ID is required",
    });
  }

  const body = await readBody(event);
  const data = parseRequestData(updateMeetingSchema, body);

  const meeting = await updateMeetingById(
    id,
    user.id,
    data,
    user.role as Role,
  );

  if (!meeting) {
    throw createError({
      statusCode: 404,
      statusMessage: "Meeting not found",
    });
  }

  return meeting;
});
