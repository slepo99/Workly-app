import { updateProjectById } from "~~/server/services/projects.service";
import { updateProjectSchema } from "~~/server/validation/projects.schema";
import { ROLE_GROUPS } from "~~/server/constants/roles";
import type { Role } from "~~/server/constants/roles";
import { requireRole } from "~~/server/utils/requireRole";
import { parseRequestData } from "~~/server/utils/validation";

export default defineEventHandler(async (event) => {
  const currentUser = await requireRole(event, ROLE_GROUPS.MANAGEMENT);
  const id = getRouterParam(event, "id");

  if (!id) {
    throw createError({
      statusCode: 400,
      statusMessage: "Project ID is required",
    });
  }

  const body = await readBody(event);
  const data = parseRequestData(updateProjectSchema, body);

  const project = await updateProjectById(
    id,
    currentUser.id,
    currentUser.role as Role,
    data,
  );

  if (!project) {
    throw createError({
      statusCode: 404,
      statusMessage: "Project not found",
    });
  }

  return project;
});
