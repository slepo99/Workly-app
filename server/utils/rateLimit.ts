import { createError, getRequestIP, setResponseHeader } from "h3";

type RateLimitBucket = {
  count: number;
  resetAt: number;
};

const buckets = new Map<string, RateLimitBucket>();
const MAX_BUCKETS = 10_000;

export function enforceRateLimit(
  event: Parameters<typeof getRequestIP>[0],
  key: string,
  limit: number,
  windowMs: number,
) {
  const now = Date.now();
  const ip = getRequestIP(event) ?? "unknown";
  const bucketKey = `${key}:${ip}`;
  let bucket = buckets.get(bucketKey);

  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + windowMs };
    buckets.set(bucketKey, bucket);
  }

  if (bucket.count >= limit) {
    setResponseHeader(
      event,
      "Retry-After",
      String(Math.max(1, Math.ceil((bucket.resetAt - now) / 1000))),
    );
    throw createError({
      statusCode: 429,
      statusMessage: "Too many requests. Please try again later.",
    });
  }

  bucket.count += 1;

  if (buckets.size > MAX_BUCKETS) {
    for (const [storedKey, storedBucket] of buckets) {
      if (storedBucket.resetAt <= now || buckets.size > MAX_BUCKETS) {
        buckets.delete(storedKey);
      }
    }
  }
}
