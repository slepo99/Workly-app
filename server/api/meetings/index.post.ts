import { ROLE_GROUPS } from "~~/server/constants/roles";
import { createMeeting } from "~~/server/services/meetings.service";
import { createMeetingSchema } from "~~/server/validation/meetings.schema";
import { requireRole } from "~~/server/utils/requireRole";
import type { Role } from "~~/server/constants/roles";
import { parseRequestData } from "~~/server/utils/validation";

export default defineEventHandler(async (event) => {
  const user = await requireRole(event, ROLE_GROUPS.ALL);

  const body = await readBody(event);
  const data = parseRequestData(createMeetingSchema, body);

  return await createMeeting(user.id, user.role as Role, data);
});
