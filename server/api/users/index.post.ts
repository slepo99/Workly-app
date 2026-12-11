import { createUser } from "~~/server/services/users.service";
import { createUserSchema } from "~~/server/validation/users.schema";
import { ROLE_GROUPS } from "~~/server/constants/roles";
import { requireRole } from "~~/server/utils/requireRole";
import { parseRequestData } from "~~/server/utils/validation";

export default defineEventHandler(async (event) => {
  await requireRole(event, ROLE_GROUPS.ADMINS);
  const body = await readBody(event);

  const data = parseRequestData(createUserSchema, body);

  return await createUser(data);
});
