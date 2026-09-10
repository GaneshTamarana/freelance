import { Injectable, Logger, Inject } from '@nestjs/common';
import { LocalFallbackCache } from './fallback-manager.js';
import { RedisService } from './redis.service.js';

@Injectable()
export class ResilientSessionService {
  private readonly logger = new Logger(ResilientSessionService.name);
  private readonly SESSION_PREFIX = 'session:active:';

  constructor(
    private readonly resilience: RedisService,
    private readonly localCache: LocalFallbackCache,
  ) {
    // Listen for system recovery to trigger sync-back
    // This is a simplified way to hook into recovery
    this.startSyncWatcher();
  }

  async saveSession(
    sessionId: string,
    data: any,
    ttlSeconds: number = 604800, // 7 days (matching JWT_SECRET default expiresIn)
  ): Promise<void> {
    const key = this.SESSION_PREFIX + sessionId;

    // Always update local cache first (source of truth during outages)
    this.localCache.set(key, data, ttlSeconds);

    // Try to save to Redis
    try {
      await this.resilience.set(key, JSON.stringify(data), ttlSeconds);
      this.localCache.markSynced(key);
    } catch {
      this.logger.warn(
        `Redis unavailable, session ${sessionId} saved to memory only`,
      );
    }
  }

  async getSession<T = any>(sessionId: string): Promise<T | null> {
    const key = this.SESSION_PREFIX + sessionId;

    // 1. Try Redis first
    let redisData: string | null = null;
    try {
      redisData = await this.resilience.get(key);
    } catch {}

    if (redisData) {
      try {
        const data = JSON.parse(redisData);
        // Also update local cache for future resilience
        this.localCache.set(key, data);
        this.localCache.markSynced(key);
        return data as T;
      } catch (e) {
        return null;
      }
    }

    // 2. Fallback to Local Cache
    return this.localCache.get<T>(key);
  }

  /**
   * Returns true if the underlying Redis connection is active.
   * Used by JwtStrategy to distinguish explicit revocation from Redis being offline.
   */
  isRedisReady(): boolean {
    return this.resilience.isReady();
  }

  async deleteSession(sessionId: string): Promise<void> {
    const key = this.SESSION_PREFIX + sessionId;
    this.localCache.delete(key);

    try {
      await this.resilience.del(key);
    } catch {}
  }

  /**
   * Periodically check if Redis is back and sync unsynced entries
   */
  private startSyncWatcher() {
    setInterval(async () => {
      try {
        await this.resilience.set('ping', 'pong', 5);
        const unsynced = this.localCache.getUnsyncedEntries();
        if (unsynced.length > 0) {
          this.logger.log(
            `🔄 Redis recovered. Syncing ${unsynced.length} sessions back...`,
          );

          for (const entry of unsynced) {
            try {
              await this.resilience.set(
                entry.key,
                JSON.stringify(entry.value),
                entry.ttlSeconds,
              );
              this.localCache.markSynced(entry.key);
            } catch (e) {
              break;
            }
          }
        }
      } catch (e) {
        // Ping failed, redis still down
      }
    }, 60000); // Check every 60s (conservation of Redis quota)
  }
}
