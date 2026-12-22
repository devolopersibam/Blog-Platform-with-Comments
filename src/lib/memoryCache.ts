interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttlMs: number;
}

export interface FetchCacheOptions {
  ttlMs?: number;
  swr?: boolean;
}

export interface CacheStats {
  size: number;
  hits: number;
  misses: number;
  deduped: number;
}

const DEFAULT_TTL_MS = 60_000;
const DEFAULT_MAX_ENTRIES = 250;

/**
 * In-memory temporary cache with TTL, in-flight request deduplication,
 * stale-while-revalidate (SWR), and bounded LRU eviction to minimize
 * redundant Firestore database reads.
 */
export class TempMemoryCache {
  private cache = new Map<string, CacheEntry<unknown>>();
  private inflight = new Map<string, Promise<unknown>>();
  private maxEntries: number;
  private defaultTtlMs: number;
  private stats = { hits: 0, misses: 0, deduped: 0 };

  constructor(defaultTtlMs = DEFAULT_TTL_MS, maxEntries = DEFAULT_MAX_ENTRIES) {
    this.defaultTtlMs = defaultTtlMs;
    this.maxEntries = maxEntries;
  }

  get<T>(key: string): { data: T; isStale: boolean } | null {
    const entry = this.cache.get(key) as CacheEntry<T> | undefined;
    if (!entry) return null;

    // Refresh LRU insertion order
    this.cache.delete(key);
    this.cache.set(key, entry);

    const isStale = Date.now() - entry.timestamp > entry.ttlMs;
    return { data: entry.data, isStale };
  }

  set<T>(key: string, data: T, ttlMs = this.defaultTtlMs): void {
    if (this.cache.has(key)) {
      this.cache.delete(key);
    } else if (this.cache.size >= this.maxEntries) {
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey !== undefined) {
        this.cache.delete(oldestKey);
      }
    }
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttlMs,
    });
  }

  async getOrFetch<T>(
    key: string,
    fetcher: () => Promise<T>,
    options?: FetchCacheOptions
  ): Promise<T> {
    const ttlMs = options?.ttlMs ?? this.defaultTtlMs;
    const swr = options?.swr ?? true;

    const cached = this.get<T>(key);
    if (cached && !cached.isStale) {
      this.stats.hits += 1;
      return cached.data;
    }

    if (cached && cached.isStale && swr) {
      this.stats.hits += 1;
      this.revalidateInBackground(key, fetcher, ttlMs);
      return cached.data;
    }

    return this.executeDedupedFetch(key, fetcher, ttlMs);
  }

  private executeDedupedFetch<T>(
    key: string,
    fetcher: () => Promise<T>,
    ttlMs: number
  ): Promise<T> {
    const existing = this.inflight.get(key) as Promise<T> | undefined;
    if (existing) {
      this.stats.deduped += 1;
      return existing;
    }

    this.stats.misses += 1;
    const promise = (async () => {
      try {
        const data = await fetcher();
        this.set(key, data, ttlMs);
        return data;
      } finally {
        this.inflight.delete(key);
      }
    })();

    this.inflight.set(key, promise);
    return promise;
  }

  private revalidateInBackground<T>(
    key: string,
    fetcher: () => Promise<T>,
    ttlMs: number
  ): void {
    if (this.inflight.has(key)) return;
    void this.executeDedupedFetch(key, fetcher, ttlMs).catch(() => {
      // Keep stale entry silently if background refresh fails (e.g., offline)
    });
  }

  invalidate(keyPrefix: string): void {
    for (const key of Array.from(this.cache.keys())) {
      if (key.startsWith(keyPrefix)) {
        this.cache.delete(key);
      }
    }
    for (const key of Array.from(this.inflight.keys())) {
      if (key.startsWith(keyPrefix)) {
        this.inflight.delete(key);
      }
    }
  }

  delete(key: string): void {
    this.cache.delete(key);
    this.inflight.delete(key);
  }

  clear(): void {
    this.cache.clear();
    this.inflight.clear();
  }

  getStats(): CacheStats {
    return {
      size: this.cache.size,
      hits: this.stats.hits,
      misses: this.stats.misses,
      deduped: this.stats.deduped,
    };
  }
}

export const memoryCache = new TempMemoryCache();
