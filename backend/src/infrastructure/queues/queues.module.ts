import { Global, Module, DynamicModule } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { isValidRedisUrl } from '../redis/redis-url.util.js';

// Read at module load time so the decorator can see it
const redisAvailable = process.env.REDIS_AVAILABLE === 'true';

@Global()
@Module({
  imports: redisAvailable
    ? [
        BullModule.forRootAsync({
          imports: [ConfigModule],
          useFactory: (configService: ConfigService) => {
            const redisUrl = configService.get<string>('REDIS_URL');
            if (isValidRedisUrl(redisUrl)) {
              try {
                const url = new URL(redisUrl!);
                return {
                  connection: {
                    host: url.hostname,
                    port: Number(url.port) || 6379,
                    password: decodeURIComponent(url.password),
                    username: url.username || 'default',
                    tls: url.protocol === 'rediss:' ? {} : undefined,
                    maxRetriesPerRequest: null,
                    retryStrategy: (times: number) => {
                      if (times > 5) {
                        return null;
                      }
                      return Math.min(times * 1000, 3000);
                    },
                  },
                };
              } catch {
                /* fall through */
              }
            }
            return {
              connection: {
                host: configService.get('REDIS_HOST', 'localhost'),
                port: configService.get<number>('REDIS_PORT', 6379),
                password: configService.get('REDIS_PASSWORD'),
                maxRetriesPerRequest: null,
                retryStrategy: (times: number) => {
                  if (times > 5) {
                    return null;
                  }
                  return Math.min(times * 1000, 3000);
                },
              },
            };
          },
          inject: [ConfigService],
        }),
      ]
    : [],
  exports: redisAvailable ? [BullModule] : [],
})
export class QueuesModule {}
