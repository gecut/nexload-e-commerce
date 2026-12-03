type Bucket = { count: number, resetAt: number };

const buckets = new Map<string, Bucket>();

export function consumeRateLimit (
  key: string,
  limit: number,
  windowMs: number,
  now = Date.now()
): boolean {
  const current = buckets.get(key);

  if (!current || current.resetAt <= now) {
    buckets.set(
      key, { count: 1, resetAt: now + windowMs, }
    );

    return true;
  }
  if (current.count >= limit) return false;
  current.count += 1;

  return true;
}

export function requestIdentity (headers: Headers | undefined): string {
  if (!headers) return "unknown";

  return headers.get("cf-connecting-ip")
    ?? headers.get("x-real-ip")
    ?? headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    ?? "unknown";
}
