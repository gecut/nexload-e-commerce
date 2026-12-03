import { match } from "ts-pattern";

type Bucket = { count: number, resetAt: number };

export const TRUSTED_PROXY_HEADERS = [
  "",
  "cf-connecting-ip",
  "x-real-ip",
  "x-forwarded-for",
] as const;

export type TrustedProxyHeader = (typeof TRUSTED_PROXY_HEADERS)[number];

const SWEEP_INTERVAL_MS = 60_000;

const buckets = new Map<string, Bucket>();

let lastSweepAt = 0;

function sweepExpiredBuckets (now: number): void {
  if (now - lastSweepAt < SWEEP_INTERVAL_MS) return;
  lastSweepAt = now;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

export function consumeRateLimit (
  key: string,
  limit: number,
  windowMs: number,
  now = Date.now()
): boolean {
  sweepExpiredBuckets(now);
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

export function rateLimitBucketCount (): number {
  return buckets.size;
}

function trustedHeaderAddress (
  headers: Headers | undefined, trustedHeader: TrustedProxyHeader
): string | undefined {
  if (!headers) return undefined;

  return match(trustedHeader)
    .with(
      "", () => undefined
    )
    .with(
      "cf-connecting-ip", "x-real-ip", (name) => headers.get(name)?.trim()
    )
    .with(
      // The proxy appends the peer address, so earlier entries are client-controlled.
      "x-forwarded-for", (name) => headers.get(name)?.split(",")
        .map((entry) => entry.trim())
        .findLast((entry) => entry !== "")
    )
    .exhaustive() || undefined;
}

export function clientIdentity (input: {
  headers: Headers | undefined
  remoteAddress: string | undefined
  trustedHeader: TrustedProxyHeader
}): string {
  return trustedHeaderAddress(
    input.headers, input.trustedHeader
  )
    ?? input.remoteAddress
    ?? "unknown";
}
