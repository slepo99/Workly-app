
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";

import { useUploadsApi } from "~/composables/api/useUploadsApi";
import type { UploadFileResponseModel } from "~/composables/api/useUploadsApi/types";

const mocks = vi.hoisted(() => {
  const $api = vi.fn();

  const $fetch = Object.assign(vi.fn(), {
    create: vi.fn(() => $api),
  });

  return {
    $api,
    $fetch,
  };
});

mockNuxtImport("$fetch", () => mocks.$fetch);

describe("useUploadsApi", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("uploadFile", () => {
    it("sends POST request with FormData containing the file", async () => {
      const file = new File(["image content"], "avatar.png", {
        type: "image/png",
      });

      const response: UploadFileResponseModel = {
        url: "https://example.com/avatar.png",
        path: "uploads/avatar.png",
      };

      mocks.$api.mockResolvedValue(response);

      const { uploadFile } = useUploadsApi();

      const result = await uploadFile(file);

      expect(mocks.$api).toHaveBeenCalledOnce();

      const [url, options] = mocks.$api.mock.calls[0];

      expect(url).toBe("/uploads/image");
      expect(options.method).toBe("POST");
      expect(options.body).toBeInstanceOf(FormData);

      const formData = options.body as FormData;
      const uploadedFile = formData.get("file") as File;

      expect(uploadedFile.name).toBe("avatar.png");
      expect(uploadedFile.type).toBe("image/png");
      expect(uploadedFile.size).toBe(file.size);

      expect([...formData.keys()]).toEqual(["file"]);
      expect(result).toEqual(response);
    });
  });

  describe("deleteFile", () => {
    it("sends DELETE request with file path", async () => {
      const path = "uploads/avatar.png";

      mocks.$api.mockResolvedValue(undefined);

      const { deleteFile } = useUploadsApi();

      await deleteFile(path);

      expect(mocks.$api).toHaveBeenCalledOnce();

      expect(mocks.$api).toHaveBeenCalledWith(
        "/uploads/image",
        {
          method: "DELETE",
          body: path,
        },
      );
    });
  });
});
