/**
 * Sliding-Window Rate Limiter
 * Uses Upstash Redis REST API when configured; falls back cleanly to a
 * bounded in-memory sliding window for local and single-instance environments.
 */

interface RateLimitOptions {
  key: string;
  limit: number;
  windowSeconds: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAtMs: number;
}

const MEMORY_BUCKETS = new Map<string, number[]>();
const MAX_TRACKED_KEYS = 5000;

function cleanupMemoryBuckets(now: number, maxWindowMs: number) {
  if (MEMORY_BUCKETS.size <= MAX_TRACKED_KEYS) return;
  for (const [key, timestamps] of MEMORY_BUCKETS.entries()) {
    const valid = timestamps.filter((ts) => now - ts < maxWindowMs);
    if (valid.length === 0) {
      MEMORY_BUCKETS.delete(key);
    } else {
      MEMORY_BUCKETS.set(key, valid);
    }
  }
}

export async function checkRateLimit({
  key,
  limit,
  windowSeconds,
}: RateLimitOptions): Promise<RateLimitResult> {
  const now = Date.now();
  const windowMs = windowSeconds * 1000;
  const upstashUrl = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

  if (upstashUrl && upstashToken) {
    try {
      const redisKey = `rl:${key}`;
      const res = await fetch(`${upstashUrl}/pipeline`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${upstashToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify([
          ['INCR', redisKey],
          ['EXPIRE', redisKey, windowSeconds, 'NX'],
        ]),
        cache: 'no-store',
      });
      if (res.ok) {
        const data = (await res.json()) as Array<{ result?: number }>;
        const count = Number(data?.[0]?.result ?? 1);
        return {
          allowed: count <= limit,
          remaining: Math.max(0, limit - count),
          resetAtMs: now + windowMs,
        };
      }
    } catch {
      // Fall back safely to local sliding window
    }
  }

  cleanupMemoryBuckets(now, windowMs);
  const existing = MEMORY_BUCKETS.get(key) ?? [];
  const active = existing.filter((ts) => now - ts < windowMs);
  if (active.length >= limit) {
    const oldest = active[0] ?? now;
    return {
      allowed: false,
      remaining: 0,
      resetAtMs: oldest + windowMs,
    };
  }

  active.push(now);
  MEMORY_BUCKETS.set(key, active);
  return {
    allowed: true,
    remaining: Math.max(0, limit - active.length),
    resetAtMs: now + windowMs,
  };
}

export async function peekRateLimit({
  key,
  limit,
  windowSeconds,
}: RateLimitOptions): Promise<RateLimitResult> {
  const now = Date.now();
  const windowMs = windowSeconds * 1000;
  const upstashUrl = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

  if (upstashUrl && upstashToken) {
    try {
      const redisKey = `rl:${key}`;
      const res = await fetch(`${upstashUrl}/get/${encodeURIComponent(redisKey)}`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${upstashToken}` },
        cache: 'no-store',
      });
      if (res.ok) {
        const data = (await res.json()) as { result?: string | number | null };
        const count = Number(data?.result ?? 0);
        return {
          allowed: count < limit,
          remaining: Math.max(0, limit - count),
          resetAtMs: now + windowMs,
        };
      }
    } catch {
      // Fall back safely to local sliding window
    }
  }

  const existing = MEMORY_BUCKETS.get(key) ?? [];
  const active = existing.filter((ts) => now - ts < windowMs);
  if (active.length >= limit) {
    const oldest = active[0] ?? now;
    return {
      allowed: false,
      remaining: 0,
      resetAtMs: oldest + windowMs,
    };
  }

  return {
    allowed: true,
    remaining: Math.max(0, limit - active.length),
    resetAtMs: now + windowMs,
  };
}

export async function clearRateLimit(key: string): Promise<void> {
  MEMORY_BUCKETS.delete(key);
  const upstashUrl = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

  if (upstashUrl && upstashToken) {
    try {
      const redisKey = `rl:${key}`;
      await fetch(`${upstashUrl}/del/${encodeURIComponent(redisKey)}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${upstashToken}` },
        cache: 'no-store',
      });
    } catch {
      // Best-effort clear
    }
  }
}

export function getClientIdentifier(request: Request): string {
  // Prioritize trusted edge-injected headers to prevent X-Forwarded-For spoofing
  const vercelIp = request.headers.get('x-vercel-forwarded-for');
  if (vercelIp) {
    const first = vercelIp.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) {
    return realIp;
  }
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const parts = forwarded.split(',').map((s) => s.trim()).filter(Boolean);
    if (parts.length > 0) return parts[0];
  }
  return 'local-client';
}
