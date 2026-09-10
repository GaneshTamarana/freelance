import { Module } from '@nestjs/common';
import { HealthController } from './health.controller.js';

import { RedisModule } from '../../infrastructure/redis/redis.module.js';
import { MongooseModule } from '@nestjs/mongoose';

@Module({
  imports: [RedisModule, MongooseModule],
  controllers: [HealthController],
})
export class HealthModule {}
