import { getRedis } from "@/server/rate-limit";

interface MemoryEntry {
  value: string;
  expiresAt: number;
}

const MAX_MEMORY_ENTRIES = 500;
const memoryCache = new Map<string, MemoryEntry>();
let localCacheVersion = 1;

const VERSION_KEY = "stayfinder:cache_version";

async function getCacheVersion(): Promise<number> {
  const redis = getRedis();
  if (redis && redis.status === "ready") {
    try {
      const v = await redis.get(VERSION_KEY);
      if (v) return Number(v) || 1;
    } catch {
      // Fallback to local version
    }
  }
  return localCacheVersion;
}

/**
 * O(1) cache invalidation across all API instances by bumping the shared cache version.
 */
export async function bumpListingsCacheVersion(): Promise<void> {
  localCacheVersion += 1;
  memoryCache.clear();
  const redis = getRedis();
  if (redis && redis.status === "ready") {
    try {
      await redis.incr(VERSION_KEY);
    } catch {
      // Ignore Redis error
    }
  }
}

/**
 * Cache-aside JSON helper backed by Redis with a bounded in-memory fallback.
 */
export async function getCachedJson<T>(
  namespace: string,
  rawKey: string,
  ttlSeconds: number,
  fetcher: () => Promise<T>,
): Promise<T> {
  const version = await getCacheVersion();
  const key = `sf:v${version}:${namespace}:${rawKey}`;
  const redis = getRedis();

  if (redis && redis.status === "ready") {
    try {
      const hit = await redis.get(key);
      if (hit) return JSON.parse(hit) as T;
    } catch {
      // Fall through to memory/fetcher
    }
  }

  const now = Date.now();
  const memHit = memoryCache.get(key);
  if (memHit && memHit.expiresAt > now) {
    return JSON.parse(memHit.value) as T;
  }

  const data = await fetcher();
  const serialized = JSON.stringify(data);

  if (memoryCache.size >= MAX_MEMORY_ENTRIES) {
    const oldestKey = memoryCache.keys().next().value;
    if (oldestKey) memoryCache.delete(oldestKey);
  }
  memoryCache.set(key, { value: serialized, expiresAt: now + ttlSeconds * 1000 });

  if (redis && redis.status === "ready") {
    try {
      await redis.set(key, serialized, "EX", ttlSeconds);
    } catch {
      // Ignore Redis write error
    }
  }

  return data;
}
