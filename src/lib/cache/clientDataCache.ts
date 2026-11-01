"use client";

export type ClientCacheEntry<T> = {
  value: T;
  savedAt: number;
};

const STORAGE_PREFIX = "rivalmap:data:v1:";
const DEFAULT_MAX_STALE_MS = 24 * 60 * 60 * 1000;
const memoryCache = new Map<string, ClientCacheEntry<unknown>>();
const inFlight = new Map<string, Promise<unknown>>();

/**
 * Small stale-while-revalidate cache for client intelligence panels.
 * Memory handles same-session navigation; sessionStorage keeps the last result
 * across reloads in this tab. Cache failures are deliberately non-fatal.
 */
export function readClientCache<T>(
  key: string,
  maxStaleMs = DEFAULT_MAX_STALE_MS,
): ClientCacheEntry<T> | null {
  const now = Date.now();
  const fromMemory = memoryCache.get(key) as ClientCacheEntry<T> | undefined;
  if (fromMemory && now - fromMemory.savedAt <= maxStaleMs) return fromMemory;

  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ClientCacheEntry<T>;
    if (!parsed || typeof parsed.savedAt !== "number" || now - parsed.savedAt > maxStaleMs) {
      window.sessionStorage.removeItem(STORAGE_PREFIX + key);
      return null;
    }
    memoryCache.set(key, parsed as ClientCacheEntry<unknown>);
    return parsed;
  } catch {
    return null;
  }
}

export function writeClientCache<T>(key: string, value: T): void {
  const entry: ClientCacheEntry<T> = { value, savedAt: Date.now() };
  memoryCache.set(key, entry as ClientCacheEntry<unknown>);
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(entry));
  } catch {
    // Private browsing and storage quotas must never block live data.
  }
}

export async function fetchClientCached<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
  const existing = inFlight.get(key);
  if (existing) return existing as Promise<T>;

  const request = fetcher()
    .then((value) => {
      writeClientCache(key, value);
      return value;
    })
    .finally(() => {
      inFlight.delete(key);
    });

  inFlight.set(key, request);
  return request;
}

export function invalidateClientCache(key: string): void {
  memoryCache.delete(key);
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.removeItem(STORAGE_PREFIX + key);
    } catch {
      // Storage may be unavailable.
    }
  }
}
