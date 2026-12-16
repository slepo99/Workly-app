import { describe, expect, it } from "vitest";
import { readLimitedBody } from "~~/server/utils/readLimitedBody";

function fakeEvent(chunks: Buffer[], contentLength?: string) {
  const req = {
    headers: contentLength ? { "content-length": contentLength } : {},
    async *[Symbol.asyncIterator]() {
      for (const chunk of chunks) yield chunk;
    },
  };
  return { node: { req } } as any;
}

describe("readLimitedBody", () => {
  it("stores a body that fits the limit", async () => {
    const event = fakeEvent(
      [Buffer.from("hello "), Buffer.from("world")],
      "11",
    );
    await readLimitedBody(event, 11);
    expect(event.node.req.rawBody.toString()).toBe("hello world");
  });

  it("rejects from the declared content length before reading", async () => {
    const event = fakeEvent([Buffer.from("unused")], "100");
    await expect(readLimitedBody(event, 10)).rejects.toMatchObject({
      statusCode: 413,
      statusMessage: "Request body is too large",
    });
    expect(event.node.req.rawBody).toBeUndefined();
  });

  it("rejects when a streaming body exceeds the limit", async () => {
    const event = fakeEvent([Buffer.from("1234"), Buffer.from("5678")]);
    await expect(readLimitedBody(event, 6)).rejects.toMatchObject({
      statusCode: 413,
    });
    expect(event.node.req.rawBody).toBeUndefined();
  });
});
