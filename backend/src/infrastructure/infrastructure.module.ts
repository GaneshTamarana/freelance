import { Module } from '@nestjs/common';
import { RedisModule } from './redis/redis.module.js';
import { StorageModule } from './storage/storage.module.js';
import { MailModule } from './mail/mail.module.js';

@Module({
  imports: [RedisModule, StorageModule, MailModule],
  exports: [RedisModule, StorageModule, MailModule],
})
export class InfrastructureModule {}
