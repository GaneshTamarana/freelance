import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import mongoose from 'mongoose';
import { RedisService } from '../../infrastructure/redis/redis.service.js';

@Controller('health')
export class HealthController {
  constructor(
    @InjectConnection() private readonly connection: mongoose.Connection,
    private readonly redisService: RedisService,
  ) {}

  @Get()
  async check() {
    const mongoStatus = this.connection.readyState === 1 ? 'up' : 'down';

    const redisConfigured = Boolean(
      (process.env.REDIS_URL && process.env.REDIS_URL !== 'PLACEHOLDER') ||
        (process.env.UPSTASH_REDIS_REST_URL &&
          process.env.UPSTASH_REDIS_REST_URL !== 'PLACEHOLDER'),
    );

    let redisStatus: 'up' | 'down' | 'disabled' = redisConfigured
      ? 'down'
      : 'disabled';
    if (redisConfigured) {
      try {
        const redisPing = await this.redisService.ping();
        if (redisPing === 'PONG') {
          redisStatus = 'up';
        }
      } catch (e) {
        redisStatus = 'down';
      }
    }

    // Memory Check
    const memory = process.memoryUsage();
    const heapUsedMB = Math.round(memory.heapUsed / 1024 / 1024);
    const rssMB = Math.round(memory.rss / 1024 / 1024);

    // Flag as error if memory is dangerously high (> 800MB heap)
    const isMemoryHealthy = heapUsedMB < 800;

    const isUp =
      mongoStatus === 'up' &&
      (!redisConfigured || redisStatus === 'up') &&
      isMemoryHealthy;

    const response = {
      status: isUp ? 'ok' : 'error',
      timestamp: new Date().toISOString(),
      uptime: Math.round(process.uptime()),
      services: {
        database: mongoStatus,
        redis: redisStatus,
        memory: isMemoryHealthy ? 'up' : 'danger',
      },
      stats: {
        heapUsed: `${heapUsedMB}MB`,
        rss: `${rssMB}MB`,
      },
    };

    if (!isUp) {
      throw new ServiceUnavailableException(response);
    }

    return response;
  }
}
