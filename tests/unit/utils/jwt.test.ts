import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { createJwt, verifyJwt } from "~~/server/utils/jwt";

const TEST_SECRET = "test-secret-with-at-least-32-characters";
const user = { userId: "user-1", role: "manager" };

function decodePayload(token: string) {
  const payloadPart = token.split(".")[1] ?? "";

  return JSON.parse(Buffer.from(payloadPart, "base64url").toString());
}

beforeEach(() => {
  vi.stubEnv("JWT_SECRET", TEST_SECRET);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe("createJwt", () => {
  it("returns a token made of three parts", async () => {
    const token = await createJwt(user);

    expect(token.split(".")).toHaveLength(3);
  });

  it("stores userId and role inside the token", async () => {
    const token = await createJwt(user);

    const payload = decodePayload(token);

    expect(payload.userId).toBe("user-1");
    expect(payload.role).toBe("manager");
  });

  it("makes the token valid for 7 days", async () => {
    const token = await createJwt(user);

    const payload = decodePayload(token);
    const sevenDaysInSeconds = 7 * 24 * 60 * 60;

    expect(payload.exp - payload.iat).toBe(sevenDaysInSeconds);
  });

  it("throws when JWT_SECRET is not configured", async () => {
    vi.stubEnv("JWT_SECRET", "");

    await expect(createJwt(user)).rejects.toThrow(
      "JWT_SECRET is not configured",
    );
  });
});

describe("verifyJwt", () => {
  it("returns the payload of a valid token", async () => {
    const token = await createJwt(user);

    const payload = await verifyJwt(token);

    expect(payload.userId).toBe("user-1");
    expect(payload.role).toBe("manager");
  });

  it("rejects a string that is not a token with status 401", async () => {
    await expect(verifyJwt("not-a-token")).rejects.toMatchObject({
      statusCode: 401,
    });
  });

  it("rejects a token signed with a different secret", async () => {
    const token = await createJwt(user);

    vi.stubEnv("JWT_SECRET", "another-secret-with-at-least-32-chars");

    await expect(verifyJwt(token)).rejects.toMatchObject({
      statusCode: 401,
    });
  });

  it("accepts a token that is 6 days old", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));

    const token = await createJwt(user);

    vi.setSystemTime(new Date("2026-01-07T00:00:00Z"));

    const payload = await verifyJwt(token);

    expect(payload.userId).toBe("user-1");
  });

  it("rejects a token that is 8 days old", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));

    const token = await createJwt(user);

    vi.setSystemTime(new Date("2026-01-09T00:00:00Z"));

    await expect(verifyJwt(token)).rejects.toMatchObject({
      statusCode: 401,
    });
  });

  it("throws a configuration error when JWT_SECRET is missing", async () => {
    const token = await createJwt(user);

    vi.stubEnv("JWT_SECRET", "");

    await expect(verifyJwt(token)).rejects.toThrow(
      "JWT_SECRET is not configured",
    );
  });
});
