import { z } from "zod";
import { registerUser } from "~~/server/services/auth.service";
import { enforceRateLimit } from "~~/server/utils/rateLimit";
import { parseRequestData } from "~~/server/utils/validation";

const bodySchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(6),
});

export default defineEventHandler(async (event) => {
  enforceRateLimit(event, "auth:register", 20, 60 * 60 * 1000);
  const body = parseRequestData(bodySchema, await readBody(event));

  return registerUser(body);
});
