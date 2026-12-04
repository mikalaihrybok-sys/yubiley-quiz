import { Redis } from "@upstash/redis";

type RateLimitResult = {
  ok: boolean;
  remaining: number;
  retryAfterSec: number;
};

const memoryStore = new Map<string, { count: number; resetAt: number }>();

function getRedis(): Redis | null {
  const url =
    process.env.KV_REST_API_URL ||
    process.env.UPSTASH_REDIS_REST_URL ||
    process.env.REDIS_URL;
  const token =
    process.env.KV_REST_API_TOKEN ||
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    process.env.REDIS_TOKEN;

  if (!url || !token) return null;
  return new Redis({ url, token });
}

export async function rateLimit(
  key: string,
  limit: number,
  windowSec: number,
): Promise<RateLimitResult> {
  const redis = getRedis();
  if (redis) {
    const count = await redis.incr(key);
    if (count === 1) {
      await redis.expire(key, windowSec);
    }
    const ttl = await redis.ttl(key);
    const retryAfterSec = typeof ttl === "number" && ttl > 0 ? ttl : windowSec;
    const remaining = Math.max(0, limit - count);
    return {
      ok: count <= limit,
      remaining,
      retryAfterSec,
    };
  }

  const now = Date.now();
  const current = memoryStore.get(key);
  if (!current || current.resetAt <= now) {
    memoryStore.set(key, {
      count: 1,
      resetAt: now + windowSec * 1000,
    });
    return { ok: true, remaining: limit - 1, retryAfterSec: windowSec };
  }

  current.count += 1;
  memoryStore.set(key, current);
  return {
    ok: current.count <= limit,
    remaining: Math.max(0, limit - current.count),
    retryAfterSec: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
  };
}
