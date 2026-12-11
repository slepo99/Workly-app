import { createTask } from "~~/server/services/tasks.service";
import { createTaskSchema } from "~~/server/validation/tasks.schema";
import { ROLE_GROUPS, type Role } from "~~/server/constants/roles";
import { requireRole } from "~~/server/utils/requireRole";

export default defineEventHandler(async (event) => {
  const currentUser = await requireRole(event, ROLE_GROUPS.MANAGEMENT);
  const body = await readBody(event);
  const data = createTaskSchema.parse(body);

  // Сервис проверяет, что менеджер состоит в выбранном проекте.
  return await createTask(
    data,
    currentUser.id,
    currentUser.role as Role,
  );
});
