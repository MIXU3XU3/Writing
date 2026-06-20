/**
 * lib/rateLimit.ts
 * Simple in-memory sliding-window rate limiter for API routes.
 * Per-instance only — swap for Upstash Redis (@upstash/ratelimit) when
 * deploying multi-instance SaaS. See SAAS-ROADMAP.md.
 */

interface Bucket {
  count: number;
  windowStart: number;
}

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 10_000;

export interface RateLimitResult {
  ok: boolean;
  remaining: number;
  retryAfterSec: number;
}

export function rateLimit(key: string, limit = 20, windowMs = 60_000): RateLimitResult {
  const now = Date.now();

  // Opportunistic cleanup so the map can't grow unbounded
  if (buckets.size > MAX_BUCKETS) {
    for (const [k, b] of buckets) {
      if (now - b.windowStart > windowMs) buckets.delete(k);
    }
  }

  const bucket = buckets.get(key);
  if (!bucket || now - bucket.windowStart > windowMs) {
    buckets.set(key, { count: 1, windowStart: now });
    return { ok: true, remaining: limit - 1, retryAfterSec: 0 };
  }

  if (bucket.count >= limit) {
    const retryAfterSec = Math.ceil((bucket.windowStart + windowMs - now) / 1000);
    return { ok: false, remaining: 0, retryAfterSec };
  }

  bucket.count++;
  return { ok: true, remaining: limit - bucket.count, retryAfterSec: 0 };
}

/** Extract a stable client key from a Request (IP behind proxy or fallback). */
export function clientKey(req: Request, route: string): string {
  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'local';
  return `${route}:${ip}`;
}
