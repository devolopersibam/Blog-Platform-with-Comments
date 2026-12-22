interface EncryptedCacheEntry {
  iv: Uint8Array<ArrayBuffer>;
  ciphertext: ArrayBuffer;
  timestamp: number;
  ttlMs: number;
  expiresAt: number;
}

export interface FetchCacheOptions {
  ttlMs?: number;
  maxAgeMs?: number;
  swr?: boolean;
}

export interface CacheStats {
  size: number;
  hits: number;
  misses: number;
  deduped: number;
  encrypted: boolean;
}

const DEFAULT_TTL_MS = 60_000;
const DEFAULT_MAX_AGE_MS = 10 * 60_000; // Hard expiry: 10 minutes
const DEFAULT_MAX_ENTRIES = 250;

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

/**
 * Encrypted in-memory temporary cache using ephemeral AES-GCM-256 keys (Web Crypto),
 * strict hard expiry (`expiresAt`), in-flight request deduplication,
 * stale-while-revalidate (SWR), and bounded LRU eviction.
 */
export class TempMemoryCache {
  private cache = new Map<string, EncryptedCacheEntry>();
  private inflight = new Map<string, Promise<unknown>>();
  private maxEntries: number;
  private defaultTtlMs: number;
  private defaultMaxAgeMs: number;
  private keyPromise: Promise<CryptoKey | null> | null = null;
  private stats = { hits: 0, misses: 0, deduped: 0 };

  constructor(
    defaultTtlMs = DEFAULT_TTL_MS,
    maxEntries = DEFAULT_MAX_ENTRIES,
    defaultMaxAgeMs = DEFAULT_MAX_AGE_MS
  ) {
    this.defaultTtlMs = defaultTtlMs;
    this.maxEntries = maxEntries;
    this.defaultMaxAgeMs = defaultMaxAgeMs;
  }

  private getCryptoKey(): Promise<CryptoKey | null> {
    if (this.keyPromise) return this.keyPromise;
    if (typeof crypto === 'undefined' || !crypto.subtle) {
      this.keyPromise = Promise.resolve(null);
      return this.keyPromise;
    }
    this.keyPromise = crypto.subtle
      .generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
      .catch(() => null);
    return this.keyPromise;
  }

  private async encryptPayload(data: unknown): Promise<{
    iv: Uint8Array<ArrayBuffer>;
    ciphertext: ArrayBuffer;
  }> {
    const encoded = textEncoder.encode(JSON.stringify(data));
    const key = await this.getCryptoKey();
    if (!key) {
      // Fallback buffer copy when Web Crypto is unavailable in non-secure contexts
      const fallbackBuf = encoded.buffer.slice(encoded.byteOffset, encoded.byteOffset + encoded.byteLength);
      return { iv: new Uint8Array(0), ciphertext: fallbackBuf };
    }
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded);
    return { iv, ciphertext };
  }

  private async decryptPayload<T>(entry: EncryptedCacheEntry): Promise<T> {
    const key = await this.getCryptoKey();
    if (!key || entry.iv.byteLength === 0) {
      return JSON.parse(textDecoder.decode(entry.ciphertext)) as T;
    }
    const plainBuffer = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: entry.iv },
      key,
      entry.ciphertext
    );
    return JSON.parse(textDecoder.decode(plainBuffer)) as T;
  }

  private pruneExpired(now = Date.now()): void {
    for (const [k, entry] of this.cache.entries()) {
      if (now >= entry.expiresAt) {
        this.cache.delete(k);
      }
    }
  }

  async get<T>(key: string): Promise<{ data: T; isStale: boolean } | null> {
    const now = Date.now();
    const entry = this.cache.get(key);
    if (!entry) return null;

    if (now >= entry.expiresAt) {
      this.cache.delete(key);
      return null;
    }

    try {
      const data = await this.decryptPayload<T>(entry);
      // Refresh LRU insertion order
      this.cache.delete(key);
      this.cache.set(key, entry);
      const isStale = now - entry.timestamp > entry.ttlMs;
      return { data, isStale };
    } catch {
      // Key rotated or entry tampered/corrupted; evict safely
      this.cache.delete(key);
      return null;
    }
  }

  async set<T>(
    key: string,
    data: T,
    ttlMs = this.defaultTtlMs,
    maxAgeMs = Math.max(this.defaultMaxAgeMs, ttlMs * 2)
  ): Promise<void> {
    const now = Date.now();
    this.pruneExpired(now);

    const { iv, ciphertext } = await this.encryptPayload(data);
    if (this.cache.has(key)) {
      this.cache.delete(key);
    } else if (this.cache.size >= this.maxEntries) {
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey !== undefined) {
        this.cache.delete(oldestKey);
      }
    }

    this.cache.set(key, {
      iv,
      ciphertext,
      timestamp: now,
      ttlMs,
      expiresAt: now + maxAgeMs,
    });
  }

  async getOrFetch<T>(
    key: string,
    fetcher: () => Promise<T>,
    options?: FetchCacheOptions
  ): Promise<T> {
    const ttlMs = options?.ttlMs ?? this.defaultTtlMs;
    const maxAgeMs = options?.maxAgeMs ?? Math.max(this.defaultMaxAgeMs, ttlMs * 2);
    const swr = options?.swr ?? true;

    const cached = await this.get<T>(key);
    if (cached && !cached.isStale) {
      this.stats.hits += 1;
      return cached.data;
    }

    if (cached && cached.isStale && swr) {
      this.stats.hits += 1;
      this.revalidateInBackground(key, fetcher, ttlMs, maxAgeMs);
      return cached.data;
    }

    return this.executeDedupedFetch(key, fetcher, ttlMs, maxAgeMs);
  }

  private executeDedupedFetch<T>(
    key: string,
    fetcher: () => Promise<T>,
    ttlMs: number,
    maxAgeMs: number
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
        await this.set(key, data, ttlMs, maxAgeMs);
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
    ttlMs: number,
    maxAgeMs: number
  ): void {
    if (this.inflight.has(key)) return;
    void this.executeDedupedFetch(key, fetcher, ttlMs, maxAgeMs).catch(() => {
      // Keep valid non-expired entry silently if background refresh fails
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
    // Rotate ephemeral encryption key on session clear / logout
    this.keyPromise = null;
  }

  getStats(): CacheStats {
    this.pruneExpired();
    return {
      size: this.cache.size,
      hits: this.stats.hits,
      misses: this.stats.misses,
      deduped: this.stats.deduped,
      encrypted: typeof crypto !== 'undefined' && Boolean(crypto.subtle),
    };
  }
}

export const memoryCache = new TempMemoryCache();
