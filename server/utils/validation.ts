import { createError } from "h3";
import type { z } from "zod";

export function parseRequestData<Schema extends z.ZodType>(
  schema: Schema,
  input: unknown,
): z.output<Schema> {
  const result = schema.safeParse(input);

  if (!result.success) {
    throw createError({
      statusCode: 400,
      statusMessage: "Invalid request data",
      data: { issues: result.error.issues },
    });
  }

  return result.data;
}
