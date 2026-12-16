import { beforeEach, describe, expect, it, vi } from "vitest";
import { createError } from "h3";

const storageMock = vi.hoisted(() => ({
  upload: vi.fn(),
  getPublicUrl: vi.fn(),
  remove: vi.fn(),
}));

vi.mock("~~/server/utils/supabase", () => ({
  supabase: {
    storage: {
      from: vi.fn(() => storageMock),
    },
  },
}));

import {
  deleteImage,
  deleteImageByUrl,
  uploadImage,
} from "~~/server/services/uploads.service";

beforeEach(() => {
  vi.stubGlobal("createError", createError);
  process.env.SUPABASE_STORAGE_BUCKET = "test-images";
  storageMock.upload.mockReset().mockResolvedValue({ error: null });
  storageMock.getPublicUrl.mockReset().mockReturnValue({
    data: { publicUrl: "https://cdn.test/image.png" },
  });
  storageMock.remove.mockReset().mockResolvedValue({ error: null });
});

describe("uploadImage", () => {
  it.each([
    ["jpeg", Buffer.from([0xff, 0xd8, 0xff, 0x00]), "jpg", "image/jpeg"],
    ["png", Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), "png", "image/png"],
    ["webp", Buffer.from("RIFFxxxxWEBPdata"), "webp", "image/webp"],
  ])(
    "recognizes and uploads %s images",
    async (_type, data, extension, contentType) => {
      const result = await uploadImage({ data });
      expect(storageMock.upload).toHaveBeenCalledWith(
        expect.stringMatching(new RegExp(`\\.${extension}$`)),
        data,
        { contentType, upsert: false },
      );
      expect(result).toEqual({
        url: "https://cdn.test/image.png",
        path: expect.stringMatching(new RegExp(`\\.${extension}$`)),
      });
    },
  );

  it("rejects unsupported or oversized files", async () => {
    await expect(
      uploadImage({ data: Buffer.from("not an image") }),
    ).rejects.toMatchObject({ statusCode: 400 });
    await expect(
      uploadImage({ data: Buffer.alloc(5 * 1024 * 1024 + 1, 0xff) }),
    ).rejects.toMatchObject({ statusCode: 400 });
    expect(storageMock.upload).not.toHaveBeenCalled();
  });

  it("reports missing configuration and storage errors", async () => {
    delete process.env.SUPABASE_STORAGE_BUCKET;
    await expect(
      uploadImage({ data: Buffer.from([0xff, 0xd8, 0xff]) }),
    ).rejects.toThrow("SUPABASE_STORAGE_BUCKET");

    process.env.SUPABASE_STORAGE_BUCKET = "test-images";
    storageMock.upload.mockResolvedValueOnce({
      error: { message: "storage unavailable" },
    });
    await expect(
      uploadImage({ data: Buffer.from([0xff, 0xd8, 0xff]) }),
    ).rejects.toMatchObject({
      statusCode: 500,
      statusMessage: "storage unavailable",
    });
  });
});

describe("deleteImage and deleteImageByUrl", () => {
  it("deletes a path and surfaces storage failures", async () => {
    await expect(deleteImage("folder/image.png")).resolves.toEqual({
      success: true,
    });
    expect(storageMock.remove).toHaveBeenCalledWith(["folder/image.png"]);

    storageMock.remove.mockResolvedValueOnce({
      error: { message: "delete failed" },
    });
    await expect(deleteImage("bad.png")).rejects.toMatchObject({
      statusCode: 500,
    });
  });

  it("ignores unrelated URLs and extracts the public bucket path", async () => {
    await expect(
      deleteImageByUrl("https://other.test/image.png"),
    ).resolves.toBeUndefined();
    await deleteImageByUrl(
      "https://host.test/storage/v1/object/public/test-images/folder/image.png",
    );
    expect(storageMock.remove).toHaveBeenCalledWith(["folder/image.png"]);
  });

  it("retries transient delete failures up to three times", async () => {
    vi.useFakeTimers();
    storageMock.remove
      .mockResolvedValueOnce({ error: { message: "temporary" } })
      .mockResolvedValueOnce({ error: { message: "temporary" } })
      .mockResolvedValueOnce({ error: null });
    const pending = deleteImageByUrl(
      "https://host.test/storage/v1/object/public/test-images/a.png",
    );
    await vi.runAllTimersAsync();
    await expect(pending).resolves.toBeUndefined();
    expect(storageMock.remove).toHaveBeenCalledTimes(3);
    vi.useRealTimers();
  });
});
