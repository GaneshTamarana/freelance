import { Module, Global } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RedisService } from './redis.service.js';
import { LocalFallbackCache, LocalRateLimiter } from './fallback-manager.js';
import { RedisHealthController } from './redis-health.controller.js';
import { ResilientSessionService } from './resilient-session.service.js';
import { ResilientThrottlerStorage } from './resilient-throttler.storage.js';

@Global()
@Module({
  controllers: [RedisHealthController],
  providers: [
    RedisService,
    LocalFallbackCache,
    LocalRateLimiter,
    ResilientSessionService,
    ResilientThrottlerStorage,
  ],
  exports: [
    RedisService,
    LocalFallbackCache,
    LocalRateLimiter,
    ResilientSessionService,
    ResilientThrottlerStorage,
  ],
})
export class RedisModule {}
