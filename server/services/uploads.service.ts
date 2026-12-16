import { randomUUID } from "node:crypto";
import { supabase } from "~~/server/utils/supabase";

export async function uploadImage(file: { data: Buffer }) {
  let extension: string;
  let contentType: string;

  if (
    file.data.length >= 3 &&
    file.data[0] === 0xff &&
    file.data[1] === 0xd8 &&
    file.data[2] === 0xff
  ) {
    extension = "jpg";
    contentType = "image/jpeg";
  } else if (
    file.data.length >= 8 &&
    file.data
      .subarray(0, 8)
      .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  ) {
    extension = "png";
    contentType = "image/png";
  } else if (
    file.data.length >= 12 &&
    file.data.toString("ascii", 0, 4) === "RIFF" &&
    file.data.toString("ascii", 8, 12) === "WEBP"
  ) {
    extension = "webp";
    contentType = "image/webp";
  } else {
    throw createError({
      statusCode: 400,
      statusMessage: "Unsupported image format",
    });
  }

  const maxSize = 5 * 1024 * 1024;

  if (file.data.length > maxSize) {
    throw createError({
      statusCode: 400,
      statusMessage: "Image is too large",
    });
  }

  const fileName = `${randomUUID()}.${extension}`;

  const bucket = process.env.SUPABASE_STORAGE_BUCKET;

  if (!bucket) {
    throw new Error("SUPABASE_STORAGE_BUCKET is not defined");
  }

  const { error } = await supabase.storage
    .from(bucket)
    .upload(fileName, file.data, {
      contentType,
      upsert: false,
    });

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage: error.message,
    });
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(fileName);

  return {
    url: data.publicUrl,
    path: fileName,
  };
}
export async function deleteImage(path: string) {
  const bucket = process.env.SUPABASE_STORAGE_BUCKET;

  if (!bucket) {
    throw new Error("SUPABASE_STORAGE_BUCKET is not defined");
  }

  const { error } = await supabase.storage.from(bucket).remove([path]);

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage: error.message,
    });
  }

  return {
    success: true,
  };
}

export async function deleteImageByUrl(url: string) {
  const bucket = process.env.SUPABASE_STORAGE_BUCKET;

  if (!bucket) {
    throw new Error("SUPABASE_STORAGE_BUCKET is not defined");
  }

  const marker = `/storage/v1/object/public/${bucket}/`;

  const path = url.split(marker)[1];

  if (!path) {
    return;
  }

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      await deleteImage(path);

      return;
    } catch (error) {
      if (attempt === 2) {
        console.error("Failed to delete replaced image after retries:", error);

        return;
      }

      await new Promise((resolve) => setTimeout(resolve, 100 * (attempt + 1)));
    }
  }
}
