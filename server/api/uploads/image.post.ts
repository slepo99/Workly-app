import { uploadImage } from "~~/server/services/uploads.service";
import { ROLE_GROUPS } from "~~/server/constants/roles";
import { requireRole } from "~~/server/utils/requireRole";
import { readLimitedBody } from "~~/server/utils/readLimitedBody";

export default defineEventHandler(async (event) => {
  await requireRole(event, ROLE_GROUPS.ALL);

  await readLimitedBody(event, 5 * 1024 * 1024 + 64 * 1024);
  const formData = await readMultipartFormData(event);

  const file = formData?.find((item) => item.name === "file");

  if (!file || !file.data || !file.filename) {
    throw createError({
      statusCode: 400,
      statusMessage: "File is required",
    });
  }

  return await uploadImage({
    data: file.data,
  });
});
