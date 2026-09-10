import { Logger, Injectable } from '@nestjs/common';

@Injectable()
export class LocalFallbackCache {
  private cache = new Map<
    string,
    { value: any; expiry: number; lastSyncedAt?: number }
  >();
  private readonly logger = new Logger(LocalFallbackCache.name);

  set(key: string, value: any, ttlSeconds: number = 3600): void {
    const expiry = Date.now() + ttlSeconds * 1000;
    this.cache.set(key, { value, expiry });

    if (this.cache.size > 2000) this.cleanup();
  }

  get<T = any>(key: string): T | null {
    const entry = this.cache.get(key);
    if (!entry) return null;

    if (Date.now() > entry.expiry) {
      this.cache.delete(key);
      return null;
    }

    return entry.value as T;
  }

  delete(key: string): void {
    this.cache.delete(key);
  }

  /**
   * Get all entries that might need syncing back to Redis
   */
  getUnsyncedEntries(): Array<{ key: string; value: any; ttlSeconds: number }> {
    const now = Date.now();
    return Array.from(this.cache.entries())
      .filter(([_, entry]) => !entry.lastSyncedAt && entry.expiry > now)
      .map(([key, entry]) => ({
        key,
        value: entry.value,
        ttlSeconds: Math.ceil((entry.expiry - now) / 1000),
      }));
  }

  markSynced(key: string): void {
    const entry = this.cache.get(key);
    if (entry) {
      entry.lastSyncedAt = Date.now();
    }
  }

  private cleanup(): void {
    const now = Date.now();
    for (const [key, entry] of this.cache.entries()) {
      if (now > entry.expiry) this.cache.delete(key);
    }
  }
}

@Injectable()
export class LocalRateLimiter {
  private hits = new Map<string, { count: number; resetAt: number }>();

  isAllowed(key: string, limit: number, windowSeconds: number): boolean {
    const now = Date.now();
    const entry = this.hits.get(key);

    if (!entry || now > entry.resetAt) {
      this.hits.set(key, { count: 1, resetAt: now + windowSeconds * 1000 });
      return true;
    }

    if (entry.count >= limit) return false;

    entry.count++;
    return true;
  }

  reset(key: string): void {
    this.hits.delete(key);
  }
}
