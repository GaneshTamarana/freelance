import { Injectable, Logger } from '@nestjs/common';
import { ThrottlerStorage } from '@nestjs/throttler';
import { RedisService } from './redis.service.js';
import { Ratelimit } from '@upstash/ratelimit';

@Injectable()
export class ResilientThrottlerStorage implements ThrottlerStorage {
  private readonly logger = new Logger(ResilientThrottlerStorage.name);
  private ratelimiters = new Map<string, Ratelimit>();
  private readonly PREFIX = 'throttler:';

  constructor(private readonly redisService: RedisService) {}

  private getRateLimiter(limit: number, ttlSeconds: number): Ratelimit {
    const key = `${limit}_${ttlSeconds}`;
    if (!this.ratelimiters.has(key)) {
      this.ratelimiters.set(
        key,
        new Ratelimit({
          redis: (this.redisService as any).redis,
          limiter: Ratelimit.slidingWindow(limit, `${ttlSeconds} s`),
          ephemeralCache: new Map(),
        }),
      );
    }
    return this.ratelimiters.get(key)!;
  }

  async increment(
    key: string,
    ttl: number, // ttl is in milliseconds in v6
    limit: number,
    blockDuration: number,
    throttlerName: string,
  ): Promise<any> {
    const fullKey = `${this.PREFIX}${throttlerName}:${key}`;
    const ttlSeconds = Math.ceil(ttl / 1000);

    if (!(this.redisService as any).redis) {
      return {
        totalHits: 0,
        timeToExpire: 0,
        isBlocked: false,
        timeToBlockExpire: 0,
      };
    }

    try {
      const ratelimiter = this.getRateLimiter(limit, ttlSeconds);
      const result = await ratelimiter.limit(fullKey);

      // reset is Unix epoch timestamp in ms, Upstash ratelimit v2+
      const timeToBlockExpire = Math.max(
        0,
        Math.ceil((result.reset - Date.now()) / 1000),
      );

      return {
        totalHits: limit - result.remaining,
        timeToExpire: timeToBlockExpire,
        isBlocked: !result.success,
        timeToBlockExpire: !result.success ? timeToBlockExpire : 0,
      };
    } catch (err) {
      this.logger.warn(
        `Rate limit check failed for ${fullKey}: ${err.message}`,
      );
      // Fallback: allow the request if rate limiting fails
      return {
        totalHits: 0,
        timeToExpire: 0,
        isBlocked: false,
        timeToBlockExpire: 0,
      };
    }
  }
}
