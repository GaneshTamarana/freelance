import { IoAdapter } from '@nestjs/platform-socket.io';
import { ServerOptions } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { Redis } from 'ioredis';
import { Logger } from '@nestjs/common';

export class RedisIoAdapter extends IoAdapter {
  private adapterConstructor: ReturnType<typeof createAdapter>;
  private readonly logger = new Logger(RedisIoAdapter.name);

  constructor(
    appOrHttpServer: any,
    private readonly redisUrl: string,
  ) {
    super(appOrHttpServer);
  }

  async connectToRedis(): Promise<void> {
    const redisOptions: any = {
      maxRetriesPerRequest: null,
      lazyConnect: true,
      retryStrategy: (times: number) => {
        // Stop retrying after 5 attempts to allow fallback to GatewayIoAdapter
        if (times > 5) {
          this.logger.error('Redis connection failed after 5 attempts. Disabling Socket.IO Redis adapter.');
          return null;
        }
        // Exponential retry backoff capped at 3000ms
        const delay = Math.min(times * 500, 3000);
        return delay;
      },
      connectTimeout: 10000, // Timeout after 10s if connection is stalled
    };

    if (this.redisUrl.startsWith('rediss://')) {
      redisOptions.tls = {
        rejectUnauthorized: process.env.REDIS_TLS_STRICT === 'true',
      };
    }

    const pubClient = new Redis(this.redisUrl, redisOptions);
    const subClient = new Redis(this.redisUrl, redisOptions);

    // Register active error event listeners to prevent unhandled node process crashes
    pubClient.on('error', (err) =>
      this.logger.error(`Redis Pub Client Error: ${err.message}`),
    );
    subClient.on('error', (err) =>
      this.logger.error(`Redis Sub Client Error: ${err.message}`),
    );

    try {
      await Promise.all([pubClient.connect(), subClient.connect()]);
    } catch (err: any) {
      this.logger.error(`Failed to connect to Redis server: ${err.message}`);
      try {
        await Promise.all([pubClient.quit(), subClient.quit()]);
      } catch {
        pubClient.disconnect();
        subClient.disconnect();
      }
      throw err;
    }

    this.adapterConstructor = createAdapter(pubClient, subClient);
    this.logger.log('✅ Redis Socket.io Adapter initialized');
  }

  createIOServer(port: number, options?: ServerOptions): any {
    const server = super.createIOServer(port, {
      allowEIO3: true,
      ...options,
    });
    server.adapter(this.adapterConstructor);
    return server;
  }
}
