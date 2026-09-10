import { Controller, Get, Logger } from '@nestjs/common';
import { RedisService } from './redis.service.js';

@Controller('health/redis')
export class RedisHealthController {
  private readonly logger = new Logger(RedisHealthController.name);

  constructor(private readonly redisService: RedisService) {}

  @Get()
  async checkRedisHealth() {
    const start = Date.now();
    try {
      if (!this.redisService.isReady()) {
        return {
          status: 'disabled',
          message: 'Redis credentials missing or invalid',
        };
      }

      const testKey = 'health_check_test_key';
      const testValue = 'health_ok';

      await this.redisService.set(testKey, testValue, 10);
      const val = await this.redisService.get(testKey);
      await this.redisService.del(testKey);

      if (val !== testValue) {
        throw new Error('Retrieved value does not match set value');
      }

      const latency = Date.now() - start;
      return { status: 'ok', latency };
    } catch (error) {
      this.logger.error(`Redis health check failed: ${error.message}`);
      return { status: 'error', message: error.message };
    }
  }
}
