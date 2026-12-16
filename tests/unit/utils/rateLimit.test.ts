import { describe, it, expect, afterEach, vi } from "vitest";
import { enforceRateLimit } from "~~/server/utils/rateLimit";

let keyCounter = 0;

// Each test gets its own key, so counters from other tests never interfere
function uniqueKey() {
  keyCounter += 1;

  return `test-key-${keyCounter}`;
}

function createFakeEvent(ip = "1.1.1.1") {
  const setHeader = vi.fn();

  const event = {
    context: { clientAddress: ip },
    node: { res: { setHeader } },
  };

  return { event: event as any, setHeader };
}

afterEach(() => {
  vi.useRealTimers();
});

describe("enforceRateLimit", () => {
  it("allows requests up to the limit", () => {
    const { event } = createFakeEvent();
    const key = uniqueKey();

    expect(() => {
      enforceRateLimit(event, key, 3, 1000);
      enforceRateLimit(event, key, 3, 1000);
      enforceRateLimit(event, key, 3, 1000);
    }).not.toThrow();
  });

  it("rejects the request that exceeds the limit with status 429", () => {
    const { event } = createFakeEvent();
    const key = uniqueKey();

    enforceRateLimit(event, key, 3, 1000);
    enforceRateLimit(event, key, 3, 1000);
    enforceRateLimit(event, key, 3, 1000);

    expect(() => enforceRateLimit(event, key, 3, 1000)).toThrowError(
      expect.objectContaining({ statusCode: 429 }),
    );
  });

  it("keeps rejecting while the limit is exceeded", () => {
    const { event } = createFakeEvent();
    const key = uniqueKey();

    enforceRateLimit(event, key, 1, 1000);

    expect(() => enforceRateLimit(event, key, 1, 1000)).toThrow();
    expect(() => enforceRateLimit(event, key, 1, 1000)).toThrow();
  });

  it("counts different IPs separately", () => {
    const first = createFakeEvent("1.1.1.1");
    const second = createFakeEvent("2.2.2.2");
    const key = uniqueKey();

    enforceRateLimit(first.event, key, 1, 1000);

    expect(() => enforceRateLimit(second.event, key, 1, 1000)).not.toThrow();
  });

  it("counts different keys separately", () => {
    const { event } = createFakeEvent();

    enforceRateLimit(event, uniqueKey(), 1, 1000);

    expect(() => enforceRateLimit(event, uniqueKey(), 1, 1000)).not.toThrow();
  });

  it("starts counting again after the time window has passed", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));

    const { event } = createFakeEvent();
    const key = uniqueKey();

    enforceRateLimit(event, key, 1, 10_000);

    expect(() => enforceRateLimit(event, key, 1, 10_000)).toThrow();

    vi.setSystemTime(new Date("2026-01-01T00:00:11Z"));

    expect(() => enforceRateLimit(event, key, 1, 10_000)).not.toThrow();
  });

  it("still rejects just before the window ends", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));

    const { event } = createFakeEvent();
    const key = uniqueKey();

    enforceRateLimit(event, key, 1, 10_000);

    vi.setSystemTime(new Date("2026-01-01T00:00:09Z"));

    expect(() => enforceRateLimit(event, key, 1, 10_000)).toThrow();
  });

  it("sets Retry-After to the seconds left in the window", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));

    const { event, setHeader } = createFakeEvent();
    const key = uniqueKey();

    enforceRateLimit(event, key, 1, 60_000);

    vi.setSystemTime(new Date("2026-01-01T00:00:20Z"));

    expect(() => enforceRateLimit(event, key, 1, 60_000)).toThrow();
    expect(setHeader).toHaveBeenCalledWith("Retry-After", "40");
  });

  it("does not set Retry-After for allowed requests", () => {
    const { event, setHeader } = createFakeEvent();

    enforceRateLimit(event, uniqueKey(), 5, 1000);

    expect(setHeader).not.toHaveBeenCalled();
  });
});
