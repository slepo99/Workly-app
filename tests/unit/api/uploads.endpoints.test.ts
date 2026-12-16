import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import * as h3 from "h3";
import { createApp, createRouter, toNodeListener } from "h3";
import { createServer, type Server } from "node:http";

const uploadMocks = vi.hoisted(() => ({
  uploadImage: vi.fn(),
  deleteImage: vi.fn(),
}));

vi.mock("~~/server/services/uploads.service", () => uploadMocks);
vi.mock("~~/server/utils/requireRole", () => ({
  requireRole: vi.fn().mockResolvedValue({ id: "admin-1", role: "admin" }),
}));

let baseUrl: string;
let server: Server;

beforeAll(async () => {
  for (const name of [
    "defineEventHandler",
    "readBody",
    "readMultipartFormData",
    "createError",
  ]) {
    vi.stubGlobal(name, h3[name as keyof typeof h3]);
  }
  const [postHandler, deleteHandler] = await Promise.all([
    import("~~/server/api/uploads/image.post"),
    import("~~/server/api/uploads/image.delete"),
  ]);
  const router = createRouter();
  router.post("/api/uploads/image", postHandler.default);
  router.add("/api/uploads/image", deleteHandler.default, "delete");
  const app = createApp();
  app.use(router);
  server = createServer(toNodeListener(app));
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (!address || typeof address === "string")
    throw new Error("No server address");
  baseUrl = `http://127.0.0.1:${address.port}`;
});

afterAll(async () => {
  await new Promise<void>((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  );
  vi.unstubAllGlobals();
});

describe("image upload HTTP handlers", () => {
  it("parses a multipart image and passes its bytes to the storage service", async () => {
    uploadMocks.uploadImage.mockResolvedValueOnce({
      url: "https://cdn.test/a.png",
      path: "a.png",
    });
    const form = new FormData();
    form.append(
      "file",
      new Blob([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])]),
      "a.png",
    );
    const response = await fetch(`${baseUrl}/api/uploads/image`, {
      method: "POST",
      body: form,
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      url: "https://cdn.test/a.png",
      path: "a.png",
    });
    expect(uploadMocks.uploadImage).toHaveBeenCalledWith({
      data: expect.any(Buffer),
    });
  });

  it("deletes an image path through the storage service", async () => {
    uploadMocks.deleteImage.mockResolvedValueOnce({ success: true });
    const response = await fetch(`${baseUrl}/api/uploads/image`, {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ path: "a.png" }),
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ success: true });
    expect(uploadMocks.deleteImage).toHaveBeenCalledWith("a.png");
  });
});
