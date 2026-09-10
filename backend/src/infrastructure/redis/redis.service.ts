import {
  Injectable,
  InternalServerErrorException,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from '@upstash/redis';
import { Redis as IORedis } from 'ioredis';

@Injectable()
export class RedisService implements OnModuleInit {
  private readonly logger = new Logger(RedisService.name);
  private redis: Redis | null = null; // Upstash instance
  private ioRedis: IORedis | null = null;
  private fallbackMap = new Map<string, { value: string; expiry: number }>();

  constructor(private configService: ConfigService) { }

  onModuleInit() {
    const url = this.configService.get<string>('UPSTASH_REDIS_REST_URL');
    const token = this.configService.get<string>('UPSTASH_REDIS_REST_TOKEN');
    const redisUrl = this.configService.get<string>('REDIS_URL');

    // 1. Try Upstash Redis if URL and token are configured and not placeholders and pre-flight check succeeded
    if (
      process.env.UPSTASH_AVAILABLE !== 'false' &&
      url &&
      token &&
      !url.includes('PLACEHOLDER') &&
      !token.includes('PLACEHOLDER')
    ) {
      try {
        this.redis = new Redis({ url, token });
        this.redis
          .ping()
          .then((res) => {
            if (res === 'PONG') {
              this.logger.log('✅ Redis Service: Connected successfully to Upstash.');
            } else {
              this.logger.warn(
                '⚠️ Redis Service: Upstash Ping returned unexpected response. Trying local Redis...',
                res,
              );
              this.redis = null;
              this.initializeLocalRedis(redisUrl);
            }
          })
          .catch((err) => {
            this.logger.warn(
              `⚠️ Redis Service: Upstash unreachable (${err.message}). Trying local Redis...`,
            );
            this.redis = null;
            this.initializeLocalRedis(redisUrl);
          });
      } catch (err: any) {
        this.logger.error('❌ Redis Service: Failed to initialize Upstash:', err.message);
        this.redis = null;
        this.initializeLocalRedis(redisUrl);
      }
    } else {
      this.initializeLocalRedis(redisUrl);
    }
  }

  private initializeLocalRedis(redisUrl?: string) {
    if (!redisUrl || redisUrl.includes('PLACEHOLDER')) {
      this.logger.warn(
        '⚠️ Redis Service: Local Redis URL missing or placeholder. Redis features will be disabled.',
      );
      return;
    }

    // The bootstrap pre-flight check (main.ts) probes Redis before NestJS loads
    // and sets REDIS_AVAILABLE. If it's 'false', skip creating an ioredis client
    // entirely — doing so would start a retry loop that prints raw AggregateError
    // stack traces to stderr even when errors are handled.
    if (process.env.REDIS_AVAILABLE === 'false') {
      this.logger.warn(
        '⚠️ Redis Service: Redis pre-flight failed. Local Redis features will be disabled.',
      );
      return;
    }

    try {
      this.logger.log(`⚙️ Redis Service: Initializing standard local Redis client via ioredis on ${redisUrl}`);

      let retriesExhausted = false;

      const options: any = {
        maxRetriesPerRequest: null,   // do not throw on offline-queue commands
        enableOfflineQueue: false,    // reject commands immediately when not connected
        connectTimeout: 5000,
        retryStrategy: (times: number) => {
          if (times > 3) {
            retriesExhausted = true;
            this.logger.warn(
              '⚠️ Redis Service: Local Redis unavailable after 3 attempts. Redis features disabled.',
            );
            return null; // stop retrying — ioredis will emit 'end'
          }
          return Math.min(times * 1000, 3000);
        },
      };

      if (redisUrl.startsWith('rediss://')) {
        options.tls = {
          rejectUnauthorized: this.configService.get<string>('REDIS_TLS_STRICT') === 'true',
        };
      }

      this.ioRedis = new IORedis(redisUrl, options);

      this.ioRedis.on('connect', () => {
        retriesExhausted = false;
        this.logger.log('✅ Redis Service: Connected successfully to local Redis.');
      });

      // Absorb all errors silently to prevent raw AggregateError / ECONNREFUSED
      // stack traces from appearing in the console. We already log a warning via
      // the retryStrategy once retries are exhausted.
      // NOTE: AggregateError.message is always "" — extract code or sub-error code instead.
      this.ioRedis.on('error', (err: any) => {
        if (!retriesExhausted) {
          const reason = err?.code || err?.errors?.[0]?.code || err?.message || 'connection error';
          this.logger.warn(`⚠️ Redis Service: Local Redis error: ${reason}`);
        }
        // swallow — must always have an 'error' listener or Node throws
      });

      // When ioredis gives up (retryStrategy returned null), null out the client
      // so isReady() returns false immediately and operations fall through gracefully.
      this.ioRedis.on('end', () => {
        this.logger.warn('⚠️ Redis Service: Local Redis client closed. Redis features disabled.');
        if (this.ioRedis) {
          this.ioRedis.removeAllListeners();
          this.ioRedis = null;
        }
      });
    } catch (err: any) {
      this.logger.error('❌ Redis Service: Failed to initialize local Redis:', err.message);
      this.ioRedis = null;
    }
  }

  /**
   * Helper to wrap Redis calls with a timeout to prevent hanging on Upstash REST issues.
   */
  private async callWithTimeout<T>(promise: Promise<T>, timeoutMs = 5000): Promise<T> {
    const timeout = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Redis operation timed out')), timeoutMs),
    );
    return Promise.race([promise, timeout]);
  }

  isReady(): boolean {
    return !!this.redis || (!!this.ioRedis && this.ioRedis.status === 'ready');
  }

  pipeline(): any {
    if (this.redis) {
      return new UpstashPipelineWrapper(this.redis);
    }
    if (this.ioRedis && this.ioRedis.status === 'ready') {
      return new IoRedisPipelineWrapper(this.ioRedis);
    }
    return new MockPipeline();
  }

  async ping(): Promise<string> {
    if (this.redis) return await this.redis.ping();
    if (this.ioRedis && this.ioRedis.status === 'ready') {
      try {
        return await this.ioRedis.ping();
      } catch (err) {
        return 'PONG';
      }
    }
    return 'PONG';
  }

  async get(key: string): Promise<string | null> {
    if (this.redis) {
      try {
        const data = await this.callWithTimeout(this.redis.get<any>(key));
        if (data === null || data === undefined) return null;
        if (typeof data === 'object') {
          return JSON.stringify(data);
        }
        return String(data);
      } catch (e) {
        // fall through
      }
    }
    if (this.ioRedis && this.ioRedis.status === 'ready') {
      try {
        const data = await this.ioRedis.get(key);
        return data;
      } catch (e) {
        // fall through
      }
    }

    // In-memory fallback
    const entry = this.fallbackMap.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiry) {
      this.fallbackMap.delete(key);
      return null;
    }
    return entry.value;
  }

  async mget(keys: string[]): Promise<(string | null)[]> {
    if (keys.length === 0) return [];
    if (this.redis) {
      try {
        const res = await this.redis.mget<any[]>(...keys);
        return res.map((item) => {
          if (item === null || item === undefined) return null;
          if (typeof item === 'object') return JSON.stringify(item);
          return String(item);
        });
      } catch (e) {
        console.warn(`Redis MGET failed: ${e.message}`);
      }
    }
    if (this.ioRedis && this.ioRedis.status === 'ready') {
      try {
        const res = await this.ioRedis.mget(...keys);
        return res;
      } catch (e) {
        console.warn(`Redis MGET failed: ${e.message}`);
      }
    }

    // In-memory fallback
    return Promise.all(keys.map(key => this.get(key)));
  }

  async set(
    key: string,
    value: string,
    ttlSeconds?: number,
    mode?: 'NX' | 'XX' | 'KEEPTTL',
  ): Promise<boolean | string | null> {
    if (this.redis) {
      try {
        const opts: Record<string, any> = {};
        if (ttlSeconds && mode !== 'KEEPTTL') opts.ex = ttlSeconds;
        if (mode === 'NX') opts.nx = true;
        else if (mode === 'XX') opts.xx = true;
        else if (mode === 'KEEPTTL') opts.keepttl = true;

        if (Object.keys(opts).length > 0) {
          return await this.callWithTimeout(this.redis.set(key, value, opts));
        } else {
          return await this.callWithTimeout(this.redis.set(key, value));
        }
      } catch (e) {
        console.warn(`Redis SET failed: ${e.message}`);
      }
    }
    if (this.ioRedis && this.ioRedis.status === 'ready') {
      try {
        if (mode === 'NX') {
          if (ttlSeconds) {
            return await this.ioRedis.set(key, value, 'EX', ttlSeconds, 'NX');
          }
          return await this.ioRedis.set(key, value, 'NX');
        }
        if (mode === 'XX') {
          if (ttlSeconds) {
            return await this.ioRedis.set(key, value, 'EX', ttlSeconds, 'XX');
          }
          return await this.ioRedis.set(key, value, 'XX');
        }
        if (ttlSeconds) {
          return await this.ioRedis.set(key, value, 'EX', ttlSeconds);
        }
        return await this.ioRedis.set(key, value);
      } catch (e: any) {
        console.warn(`Redis SET failed: ${e.message}`);
      }
    }

    // In-memory fallback
    if (mode === 'NX') {
      const entry = this.fallbackMap.get(key);
      if (entry && Date.now() <= entry.expiry) {
        return null;
      }
    }
    if (mode === 'XX') {
      const entry = this.fallbackMap.get(key);
      if (!entry || Date.now() > entry.expiry) {
        return null;
      }
    }

    const expiry = ttlSeconds && mode !== 'KEEPTTL' ? Date.now() + ttlSeconds * 1000 : Infinity;
    this.fallbackMap.set(key, { value, expiry });
    return 'OK';
  }

  async del(key: string): Promise<void> {
    this.fallbackMap.delete(key);
    if (this.redis) {
      try {
        await this.callWithTimeout(this.redis.del(key));
      } catch (e) {
        console.warn(`Redis DEL failed: ${e.message}`);
      }
    }
    if (this.ioRedis && this.ioRedis.status === 'ready') {
      try {
        await this.ioRedis.del(key);
      } catch (e: any) {
        console.warn(`Redis DEL failed: ${e.message}`);
      }
    }

    // In-memory fallback
    this.fallbackMap.delete(key);
  }

  async exists(key: string): Promise<boolean> {
    if (this.redis) {
      try {
        const count = await this.redis.exists(key);
        return count > 0;
      } catch (e) {
        console.warn(`Redis EXISTS failed: ${e.message}`);
      }
    }
    if (this.ioRedis && this.ioRedis.status === 'ready') {
      try {
        const count = await this.ioRedis.exists(key);
        return count > 0;
      } catch (e: any) {
        console.warn(`Redis EXISTS failed: ${e.message}`);
      }
    }

    // In-memory fallback
    const entry = this.fallbackMap.get(key);
    if (!entry) return false;
    if (Date.now() > entry.expiry) {
      this.fallbackMap.delete(key);
      return false;
    }
    return true;
  }

  async sadd(key: string, ...members: string[]): Promise<void> {
    if (members.length === 0) return;
    if (this.redis) {
      try {
        await this.callWithTimeout(this.redis.sadd(key, ...(members as unknown as [any, ...any[]])));
      } catch (e) {
        console.warn(`Redis SADD failed: ${e.message}`);
      }
    }
    if (this.ioRedis && this.ioRedis.status === 'ready') {
      try {
        await this.ioRedis.sadd(key, ...members);
      } catch (e: any) {
        console.warn(`Redis SADD failed: ${e.message}`);
      }
    }
  }

  async sismember(key: string, member: string): Promise<boolean> {
    if (this.redis) {
      try {
        const res = await this.redis.sismember(key, member);
        return res === 1;
      } catch (e) {
        console.warn(`Redis SISMEMBER failed: ${e.message}`);
        return false;
      }
    }
    if (this.ioRedis && this.ioRedis.status === 'ready') {
      try {
        const res = await this.ioRedis.sismember(key, member);
        return res === 1;
      } catch (e: any) {
        console.warn(`Redis SISMEMBER failed: ${e.message}`);
        return false;
      }
    }
    return false;
  }

  async smembers(key: string): Promise<string[]> {
    if (this.redis) {
      try {
        const res = await this.callWithTimeout(this.redis.smembers(key));
        return res.map((item) => {
          if (typeof item === 'object' && item !== null) {
            return JSON.stringify(item);
          }
          return String(item);
        });
      } catch (e) {
        console.warn(`Redis SMEMBERS failed: ${e.message}`);
        return [];
      }
    }
    if (this.ioRedis && this.ioRedis.status === 'ready') {
      try {
        const res = await this.ioRedis.smembers(key);
        return res;
      } catch (e: any) {
        console.warn(`Redis SMEMBERS failed: ${e.message}`);
        return [];
      }
    }
    return [];
  }

  async expire(key: string, ttlSeconds: number): Promise<void> {
    if (this.redis) {
      try {
        await this.callWithTimeout(this.redis.expire(key, ttlSeconds));
      } catch (e) {
        console.warn(`Redis EXPIRE failed: ${e.message}`);
      }
    }
    if (this.ioRedis && this.ioRedis.status === 'ready') {
      try {
        await this.ioRedis.expire(key, ttlSeconds);
      } catch (e: any) {
        console.warn(`Redis EXPIRE failed: ${e.message}`);
      }
    }
  }

  async scan(pattern: string): Promise<string[]> {
    if (this.redis) {
      try {
        const keys: string[] = [];
        let cursor = '0';
        do {
          const res = await this.redis.scan(cursor, { match: pattern });
          cursor = res[0] as unknown as string;
          if (res[1]) {
            keys.push(...res[1]);
          }
        } while (cursor !== '0' && cursor !== (0 as unknown as string));
        return keys;
      } catch (e) {
        console.warn(`Redis SCAN failed: ${e.message}`);
        return [];
      }
    }
    if (this.ioRedis && this.ioRedis.status === 'ready') {
      try {
        const keys: string[] = [];
        let cursor = '0';
        do {
          const res = await this.ioRedis.scan(cursor, 'MATCH', pattern);
          cursor = res[0];
          if (res[1]) {
            keys.push(...res[1]);
          }
        } while (cursor !== '0');
        return keys;
      } catch (e: any) {
        console.warn(`Redis SCAN failed: ${e.message}`);
        return [];
      }
    }
    return [];
  }

  async incr(key: string): Promise<number> {
    if (this.redis) {
      try {
        return await this.callWithTimeout(this.redis.incr(key));
      } catch (e) {
        console.warn(`Redis INCR failed: ${e.message}`);
        return 0;
      }
    }
    if (this.ioRedis && this.ioRedis.status === 'ready') {
      try {
        return await this.ioRedis.incr(key);
      } catch (e: any) {
        console.warn(`Redis INCR failed: ${e.message}`);
        return 0;
      }
    }

    // In-memory fallback
    const entry = this.fallbackMap.get(key);
    let val = 0;
    if (entry && Date.now() <= entry.expiry) {
      const parsed = parseInt(entry.value, 10);
      val = isNaN(parsed) ? 0 : parsed;
    }
    const newVal = val + 1;
    this.fallbackMap.set(key, { value: String(newVal), expiry: Infinity });
    return newVal;
  }

  async decr(key: string): Promise<number> {
    if (this.redis) {
      try {
        return await this.redis.decr(key);
      } catch (e) {
        console.warn(`Redis DECR failed: ${e.message}`);
        return 0;
      }
    }
    if (this.ioRedis && this.ioRedis.status === 'ready') {
      try {
        return await this.ioRedis.decr(key);
      } catch (e: any) {
        console.warn(`Redis DECR failed: ${e.message}`);
        return 0;
      }
    }
    return 0;
  }

  async incrbyfloat(key: string, increment: number): Promise<number> {
    if (this.redis) {
      try {
        return await this.redis.incrbyfloat(key, increment);
      } catch (e) {
        console.warn(`Redis INCRBYFLOAT failed: ${e.message}`);
        return 0;
      }
    }
    if (this.ioRedis && this.ioRedis.status === 'ready') {
      try {
        const val = await this.ioRedis.incrbyfloat(key, increment);
        return parseFloat(val);
      } catch (e: any) {
        console.warn(`Redis INCRBYFLOAT failed: ${e.message}`);
        return 0;
      }
    }
    return 0;
  }

  async hincrby(
    key: string,
    field: string,
    increment: number,
  ): Promise<number> {
    if (this.redis) {
      try {
        return await this.redis.hincrby(key, field, increment);
      } catch (e) {
        console.warn(`Redis HINCRBY failed: ${e.message}`);
        return 0;
      }
    }
    if (this.ioRedis && this.ioRedis.status === 'ready') {
      try {
        return await this.ioRedis.hincrby(key, field, increment);
      } catch (e: any) {
        console.warn(`Redis HINCRBY failed: ${e.message}`);
        return 0;
      }
    }
    return 0;
  }

  async eval(script: string, numKeys: number, ...args: any[]): Promise<any> {
    if (this.redis) {
      try {
        if (args.length === 0) {
          return await this.redis.eval(script, [], []);
        }
        const keys = args.slice(0, numKeys);
        const argv = args.slice(numKeys);
        return await this.redis.eval(script, keys, argv);
      } catch (e) {
        console.warn(`Redis EVAL failed: ${e.message}`);
        return null;
      }
    }
    if (this.ioRedis && this.ioRedis.status === 'ready') {
      try {
        return await this.ioRedis.eval(script, numKeys, ...args);
      } catch (e: any) {
        console.warn(`Redis EVAL failed: ${e.message}`);
        return null;
      }
    }
    return null;
  }

  async ttl(key: string): Promise<number> {
    if (this.redis) {
      try {
        return await this.redis.ttl(key);
      } catch (e) {
        console.warn(`Redis TTL failed: ${e.message}`);
        return -1;
      }
    }
    if (this.ioRedis && this.ioRedis.status === 'ready') {
      try {
        return await this.ioRedis.ttl(key);
      } catch (e: any) {
        console.warn(`Redis TTL failed: ${e.message}`);
        return -1;
      }
    }
    return -1;
  }

  async lpush(key: string, ...elements: string[]): Promise<number> {
    if (elements.length === 0) return 0;
    if (this.redis) {
      try {
        return await this.redis.lpush(key, ...(elements as any));
      } catch (e) {
        console.warn(`Redis LPUSH failed: ${e.message}`);
        return 0;
      }
    }
    if (this.ioRedis && this.ioRedis.status === 'ready') {
      try {
        return await this.ioRedis.lpush(key, ...elements);
      } catch (e: any) {
        console.warn(`Redis LPUSH failed: ${e.message}`);
        return 0;
      }
    }
    return 0;
  }

  async lrange(key: string, start: number, stop: number): Promise<string[]> {
    if (this.redis) {
      try {
        const res = await this.redis.lrange(key, start, stop);
        return res.map((item) => {
          if (typeof item === 'object' && item !== null) {
            return JSON.stringify(item);
          }
          return String(item);
        });
      } catch (e) {
        console.warn(`Redis LRANGE failed: ${e.message}`);
        return [];
      }
    }
    if (this.ioRedis && this.ioRedis.status === 'ready') {
      try {
        const res = await this.ioRedis.lrange(key, start, stop);
        return res;
      } catch (e: any) {
        console.warn(`Redis LRANGE failed: ${e.message}`);
        return [];
      }
    }
    return [];
  }

  async ltrim(key: string, start: number, stop: number): Promise<string> {
    if (this.redis) {
      try {
        return (await this.redis.ltrim(key, start, stop)) as any;
      } catch (e) {
        console.warn(`Redis LTRIM failed: ${e.message}`);
        return '';
      }
    }
    if (this.ioRedis && this.ioRedis.status === 'ready') {
      try {
        return await this.ioRedis.ltrim(key, start, stop);
      } catch (e: any) {
        console.warn(`Redis LTRIM failed: ${e.message}`);
        return '';
      }
    }
    return '';
  }

  async scard(key: string): Promise<number> {
    if (this.redis) {
      try {
        return await this.redis.scard(key);
      } catch (e) {
        console.warn(`Redis SCARD failed: ${e.message}`);
        return 0;
      }
    }
    if (this.ioRedis && this.ioRedis.status === 'ready') {
      try {
        return await this.ioRedis.scard(key);
      } catch (e: any) {
        console.warn(`Redis SCARD failed: ${e.message}`);
        return 0;
      }
    }
    return 0;
  }

  async hset(key: string, field: string, value: any): Promise<number> {
    if (this.redis) {
      try {
        return await this.redis.hset(key, { [field]: value });
      } catch (e) {
        console.warn(`Redis HSET failed: ${e.message}`);
        return 0;
      }
    }
    if (this.ioRedis && this.ioRedis.status === 'ready') {
      try {
        // Standard ioredis: hset(key, field, value)
        const valStr = typeof value === 'object' ? JSON.stringify(value) : String(value);
        return await this.ioRedis.hset(key, field, valStr);
      } catch (e: any) {
        console.warn(`Redis HSET failed: ${e.message}`);
        return 0;
      }
    }
    return 0;
  }

  async hvals(key: string): Promise<string[]> {
    if (!this.redis) return [];
    try {
      const res = await this.redis.hvals(key);
      return res.map((item) => typeof item === 'object' && item !== null ? JSON.stringify(item) : String(item));
    } catch (e) {
      console.warn(`Redis HVALS failed: ${e.message}`);
      return [];
    }
  }

  async srem(key: string, ...members: string[]): Promise<number> {
    if (members.length === 0) return 0;
    if (this.redis) {
      try {
        return await this.redis.srem(key, ...(members as any));
      } catch (e) {
        console.warn(`Redis SREM failed: ${e.message}`);
        return 0;
      }
    }
    if (this.ioRedis && this.ioRedis.status === 'ready') {
      try {
        return await this.ioRedis.srem(key, ...members);
      } catch (e: any) {
        console.warn(`Redis SREM failed: ${e.message}`);
        return 0;
      }
    }
    return 0;
  }

  async zrem(key: string, ...members: string[]): Promise<number> {
    if (members.length === 0) return 0;
    if (this.redis) {
      try {
        return await this.redis.zrem(key, ...members);
      } catch (e) {
        console.warn(`Redis ZREM failed: ${e.message}`);
        return 0;
      }
    }
    if (this.ioRedis && this.ioRedis.status === 'ready') {
      try {
        return await this.ioRedis.zrem(key, ...members);
      } catch (e: any) {
        console.warn(`Redis ZREM failed: ${e.message}`);
        return 0;
      }
    }
    return 0;
  }

  async hdel(key: string, ...fields: string[]): Promise<number> {
    if (fields.length === 0) return 0;
    if (this.redis) {
      try {
        return await this.redis.hdel(key, ...fields);
      } catch (e) {
        console.warn(`Redis HDEL failed: ${e.message}`);
        return 0;
      }
    }
    if (this.ioRedis && this.ioRedis.status === 'ready') {
      try {
        return await this.ioRedis.hdel(key, ...fields);
      } catch (e: any) {
        console.warn(`Redis HDEL failed: ${e.message}`);
        return 0;
      }
    }
    return 0;
  }

  async zadd(key: string, score: number, member: string): Promise<number> {
    if (this.redis) {
      try {
        return Number(await this.redis.zadd(key, { score, member }));
      } catch (e) {
        console.warn(`Redis ZADD failed: ${e.message}`);
        return 0;
      }
    }
    if (this.ioRedis && this.ioRedis.status === 'ready') {
      try {
        return await this.ioRedis.zadd(key, score, member);
      } catch (e: any) {
        console.warn(`Redis ZADD failed: ${e.message}`);
        return 0;
      }
    }
    return 0;
  }

  async zincrby(
    key: string,
    increment: number,
    member: string,
  ): Promise<number> {
    if (this.redis) {
      try {
        return await this.redis.zincrby(key, increment, member);
      } catch (e) {
        console.warn(`Redis ZINCRBY failed: ${e.message}`);
        return 0;
      }
    }
    if (this.ioRedis && this.ioRedis.status === 'ready') {
      try {
        const val = await this.ioRedis.zincrby(key, increment, member);
        return parseFloat(val);
      } catch (e: any) {
        console.warn(`Redis ZINCRBY failed: ${e.message}`);
        return 0;
      }
    }
    return 0;
  }

  async zrevrange(key: string, start: number, stop: number): Promise<string[]> {
    if (this.redis) {
      try {
        const res = await this.redis.zrange(key, start, stop, { rev: true });
        return (res as any[]).map((item) => String(item));
      } catch (e) {
        console.warn(`Redis ZREVRANGE failed: ${e.message}`);
        return [];
      }
    }
    if (this.ioRedis && this.ioRedis.status === 'ready') {
      try {
        const res = await this.ioRedis.zrevrange(key, start, stop);
        return res;
      } catch (e: any) {
        console.warn(`Redis ZREVRANGE failed: ${e.message}`);
        return [];
      }
    }
    return [];
  }

  // --- Entity-Based Cache Tagging (Optimized Invalidation) ---
  // --- Entity-Based Cache Tagging (Optimized Invalidation) ---

  async tagKey(key: string, ...tags: string[]): Promise<void> {
    if (tags.length === 0) return;
    try {
      await Promise.all(tags.map(async tag => {
        const tKey = `tag:${tag}`;
        await this.sadd(tKey, key);
        await this.expire(tKey, 86400); // 24h TTL for tag set
      }));
    } catch (e) {
      console.warn(`Redis tagKey failed: ${e.message}`);
    }
  }

  async invalidateTag(tag: string): Promise<void> {
    const tagKey = `tag:${tag}`;
    try {
      const keys = await this.smembers(tagKey);
      if (keys.length > 0) {
        const BATCH_SIZE = 100;
        for (let i = 0; i < keys.length; i += BATCH_SIZE) {
          const batch = keys.slice(i, i + BATCH_SIZE);
          await Promise.all(batch.map(k => this.del(k)));
        }
        await this.del(tagKey);
      }
    } catch (e) {
      console.warn(`Redis invalidateTag failed: ${e.message}`);
    }
  }

  // --- SRE Distributed Mutex Locking (Redlock Strategy) ---

  async acquireLock(lockKey: string, token: string, ttlSeconds: number): Promise<boolean> {
    if (!this.isReady()) return true; // Fail-open for application availability
    try {
      const result = await this.set(lockKey, token, ttlSeconds, 'NX');
      return result === 'OK' || result === true;
    } catch (e: any) {
      console.warn(`Redis acquireLock failed: ${e.message}`);
      return true; // Fail-open
    }
  }

  async releaseLock(lockKey: string, token: string): Promise<boolean> {
    if (!this.isReady()) return true;
    const luaScript = `
      if redis.call("get", KEYS[1]) == ARGV[1] then
        return redis.call("del", KEYS[1])
      else
        return 0
      end
    `;
    try {
      const res = await this.eval(luaScript, 1, lockKey, token);
      return res === 1;
    } catch (e: any) {
      console.warn(`Redis releaseLock failed: ${e.message}`);
      return false;
    }
  }

  async zremrangebyrank(key: string, start: number, stop: number): Promise<number> {
    if (this.redis) {
      try {
        return await this.redis.zremrangebyrank(key, start, stop);
      } catch (e) {
        console.warn(`Redis ZREMRANGEBYRANK failed: ${e.message}`);
        return 0;
      }
    }
    if (this.ioRedis && this.ioRedis.status === 'ready') {
      try {
        return await this.ioRedis.zremrangebyrank(key, start, stop);
      } catch (e: any) {
        console.warn(`Redis ZREMRANGEBYRANK failed: ${e.message}`);
        return 0;
      }
    }
    return 0;
  }
}

class UpstashPipelineWrapper {
  private pipe: any;

  constructor(redis: any) {
    this.pipe = redis.pipeline();
  }

  zadd(key: string, score: number, member: string) {
    this.pipe.zadd(key, { score, member });
    return this;
  }

  zremrangebyrank(key: string, start: number, stop: number) {
    this.pipe.zremrangebyrank(key, start, stop);
    return this;
  }

  expire(key: string, seconds: number) {
    this.pipe.expire(key, seconds);
    return this;
  }

  zrem(key: string, ...members: string[]) {
    this.pipe.zrem(key, ...members);
    return this;
  }

  async exec(): Promise<any[]> {
    return await this.pipe.exec();
  }
}

class IoRedisPipelineWrapper {
  private pipe: any;

  constructor(ioRedis: any) {
    this.pipe = ioRedis.pipeline();
  }

  zadd(key: string, score: number, member: string) {
    this.pipe.zadd(key, score, member);
    return this;
  }

  zremrangebyrank(key: string, start: number, stop: number) {
    this.pipe.zremrangebyrank(key, start, stop);
    return this;
  }

  expire(key: string, seconds: number) {
    this.pipe.expire(key, seconds);
    return this;
  }

  zrem(key: string, ...members: string[]) {
    this.pipe.zrem(key, ...members);
    return this;
  }

  async exec(): Promise<any[]> {
    const results = await this.pipe.exec();
    return results ? results.map((r: any) => r[1]) : [];
  }
}

class MockPipeline {
  zadd() { return this; }
  zremrangebyrank() { return this; }
  expire() { return this; }
  zrem() { return this; }
  async exec() { return []; }
}
