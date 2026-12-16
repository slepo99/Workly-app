import * as h3 from "h3";
import { afterAll, beforeEach, vi } from "vitest";
import { pool } from "~~/server/db";
import { resetDatabase } from "./helpers/db";

// Nitro normally provides these helpers as auto-imports. Plain Vitest does not.
for (const name of [
  "defineEventHandler",
  "readBody",
  "setCookie",
  "deleteCookie",
  "getCookie",
  "createError",
  "getQuery",
  "getRouterParam",
  "readMultipartFormData",
  "setResponseHeader",
]) {
  vi.stubGlobal(name, h3[name as keyof typeof h3]);
}

beforeEach(async () => {
  await resetDatabase();
});

afterAll(async () => {
  await pool.end();
});
