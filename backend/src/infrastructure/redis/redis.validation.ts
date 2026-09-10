import { Logger } from '@nestjs/common';

export class RedisConfigValidator {
  private static readonly logger = new Logger(RedisConfigValidator.name);

  static validate(host: string, port: number, url?: string): void {
    this.logger.log('🔍 Validating Redis Configuration...');

    if (url) {
      this.logger.log(`✅ Using Redis URL connection (Detected)`);
      if (!url.startsWith('redis://') && !url.startsWith('rediss://')) {
        this.logger.warn(
          '⚠️  REDIS_URL should start with redis:// or rediss://',
        );
      }
      return;
    }

    if (!host) {
      this.logger.error('❌ REDIS_HOST is missing. Defaulting to 127.0.0.1');
    }

    if (!port || isNaN(port)) {
      this.logger.error('❌ REDIS_PORT is invalid. Defaulting to 6379');
    }

    if (host === 'localhost' && process.env.DOCKER_ENV) {
      this.logger.warn(
        '⚠️  [DOCKER WARNING] You are using "localhost" inside Docker.\n' +
          '   If Redis is running on the host machine, consider using "host.docker.internal".\n' +
          '   If Redis is another container, use the service name (e.g., "redis").',
      );
    } else {
      this.logger.log(`✅ Redis Config: ${host}:${port}`);
    }
  }
}
