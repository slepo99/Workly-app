import { createError, getRequestHeader, type H3Event } from "h3";

export async function readLimitedBody(event: H3Event, maxBytes: number) {
  const request = event.node.req as typeof event.node.req & {
    rawBody?: Buffer;
  };

  const contentLength = Number(getRequestHeader(event, "content-length"));

  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    throw createError({
      statusCode: 413,
      statusMessage: "Request body is too large",
    });
  }

  const chunks: Buffer[] = [];
  let totalBytes = 0;
  let isTooLarge = false;

  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);

    totalBytes += buffer.length;

    if (totalBytes > maxBytes) {
      isTooLarge = true;
      chunks.length = 0;
      continue;
    }

    if (!isTooLarge) {
      chunks.push(buffer);
    }
  }

  if (isTooLarge) {
    throw createError({
      statusCode: 413,
      statusMessage: "Request body is too large",
    });
  }

  request.rawBody = Buffer.concat(chunks, totalBytes);
}
