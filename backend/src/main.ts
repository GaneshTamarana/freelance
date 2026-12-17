// FreelanceHub Backend Entry Point
// ─── DNS Fix: Force Google DNS for mongodb+srv:// SRV record resolution ──────
// Root cause: local router DNS (192.168.1.1) does not support SRV record queries.
// This must be set before any mongoose/mongodb connection is attempted.
import dns from 'dns';
dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']); // Google + Cloudflare public DNS

// ─── Global Unhandled Rejection Guard ─────────────────────────────────────────
// ioredis fires BOTH an 'error' event (caught by our handler) AND rejects its
// internal connect() promise when a connection fails. The promise rejection has
// no .catch() inside ioredis, so Node.js would print a raw AggregateError stack
// trace to stderr. We intercept ECONNREFUSED rejections here and swallow them —
// they are expected when local Redis is not running.
process.on('unhandledRejection', (reason: any) => {
  const code = reason?.code ?? reason?.cause?.code ?? '';
  const isRedisConnRefused =
    code === 'ECONNREFUSED' ||
    (Array.isArray(reason?.errors) &&
      reason.errors.every((e: any) => e?.code === 'ECONNREFUSED'));
  if (isRedisConnRefused) {
    // Silently swallow — already reported via the ioredis 'error' event listener
    return;
  }
  // Re-throw all other unhandled rejections as uncaught exceptions
  throw reason;
});

import 'dotenv/config';

import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import {
  FastifyAdapter,
  NestFastifyApplication,
} from '@nestjs/platform-fastify';

import { Logger, ValidationPipe } from '@nestjs/common';
import multipart from '@fastify/multipart';
import { getAllowedOrigins } from './config/cors.config.js';
import helmet from '@fastify/helmet';
import { ConfigService } from '@nestjs/config';
import { RedisIoAdapter } from './infrastructure/redis/redis-io.adapter.js';
import { GatewayIoAdapter } from './infrastructure/redis/gateway-io.adapter.js';
import { isValidRedisUrl } from './infrastructure/redis/redis-url.util.js';

async function bootstrap() {
  const logger = new Logger('Bootstrap');

  // 1. Centralized pre-flight check for Redis TCP and Upstash REST availability
  const redisUrl = process.env.REDIS_URL;
  const restUrl = process.env.UPSTASH_REDIS_REST_URL;
  const restToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  let redisAvailable = false;
  let upstashAvailable = false;

  if (isValidRedisUrl(redisUrl)) {
    try {
      const { Redis } = await import('ioredis');
      const testClient = new Redis(redisUrl!, {
        maxRetriesPerRequest: 0,
        connectTimeout: 2000,
        lazyConnect: true,
        enableOfflineQueue: false,
        retryStrategy: () => null, // Do not reconnect on pre-flight failure
      });
      // Always attach error listener — prevents Node from printing raw AggregateError
      testClient.on('error', () => {});
      try {
        await testClient.connect();
        await testClient.ping();
        redisAvailable = true;
        logger.log('✅ Redis TCP server is reachable.');
      } catch (err: any) {
        // AggregateError.message is empty string — extract code or first sub-error
        const reason = err?.code || err?.errors?.[0]?.code || err?.message || 'ECONNREFUSED';
        logger.warn(`⚠️ Redis TCP server is unreachable: ${reason}`);
      } finally {
        try { testClient.disconnect(); } catch { /* ignore */ }
      }
    } catch (err: any) {
      const reason = err?.code || err?.message || 'unknown';
      logger.error(`❌ Failed during Redis TCP pre-flight: ${reason}`);
    }
  } else {
    logger.warn('ℹ️ REDIS_URL not configured or placeholder. Redis TCP features will be disabled.');
  }

  if (restUrl && restToken && !restUrl.includes('PLACEHOLDER') && !restToken.includes('PLACEHOLDER')) {
    try {
      const response = await fetch(`${restUrl}/ping`, {
        headers: { Authorization: `Bearer ${restToken}` },
      });
      if (response.ok) {
        const body = (await response.json()) as any;
        if (body && body.result === 'PONG') {
          upstashAvailable = true;
          logger.log('✅ Upstash Redis REST API is reachable.');
        } else {
          logger.warn(`⚠️ Upstash REST response invalid: ${JSON.stringify(body)}`);
        }
      } else {
        logger.warn(`⚠️ Upstash REST API returned status ${response.status}`);
      }
    } catch (err: any) {
      logger.warn(`⚠️ Upstash REST API is unreachable: ${err.message}`);
    }
  }

  process.env.REDIS_AVAILABLE = redisAvailable ? 'true' : 'false';
  process.env.UPSTASH_AVAILABLE = upstashAvailable ? 'true' : 'false';

  // 2. Dynamically import AppModule to ensure all decorators and module loading
  // see the updated REDIS_AVAILABLE/UPSTASH_AVAILABLE environment variables.
  logger.log('📦 Importing AppModule...');
  const { AppModule } = await import('./app.module.js');
  logger.log('🚀 Creating Nest application...');

  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({ bodyLimit: 52 * 1024 * 1024 }),
    { rawBody: true },
  );
  logger.log('✅ Nest application created, configuring plugins...');


  // Register helmet for security headers (Task 9 Hardening)
  await app.register(helmet as any, {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: [`'self'`],
        styleSrc: [`'self'`, `'unsafe-inline'`, 'https://fonts.googleapis.com'],
        fontSrc: [`'self'`, 'https://fonts.gstatic.com'],
        imgSrc: [
          `'self'`,
          'data:',
          'validator.swagger.io',
          'res.cloudinary.com',
          'https://*.googleusercontent.com',
        ],
        scriptSrc: [`'self'`, `'unsafe-inline'`, 'https://apis.google.com'],
        connectSrc: [
          `'self'`,
          'https://*.cloudinary.com',
          'https://api.razorpay.com',
          'https://test.eduprova.tech',
          'wss://test.eduprova.tech',
          'ws:',
          'wss:',
        ],
        frameAncestors: [`'none'`], // Prevent Clickjacking
        upgradeInsecureRequests: [],
      },
    },
    hsts: {
      maxAge: 31536000,
      includeSubDomains: true,
      preload: true,
    },
    frameguard: {
      action: 'deny',
    },
    referrerPolicy: {
      policy: 'strict-origin-when-cross-origin',
    },
    crossOriginResourcePolicy: {
      policy: 'cross-origin',
    },
    xssFilter: true,
    noSniff: true,
    hidePoweredBy: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const { AllExceptionsFilter } = await import('./all-exceptions.filter.js');
  app.useGlobalFilters(new AllExceptionsFilter());

  // Register multipart with increased limits
  // 50MB to support gig video uploads — stored on Cloudinary under freelance-gig-videos/
  await app.register(multipart as any, {
    limits: {
      fileSize: 50 * 1024 * 1024, // 50MB per file
    },
  });


  const port = process.env.PORT || 4000;
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
  const backendUrl = process.env.BACKEND_URL || `http://localhost:${port}`;

  // Set global prefix for all routes
  app.setGlobalPrefix('api');

  // Graceful shutdown interceptors
  app.enableShutdownHooks();

  const handleShutdown = async (signal: string) => {
    logger.log(`📥 Received ${signal}. Starting graceful shutdown...`);
    try {
      await app.close();
      logger.log(
        `🛑 NestJS application and database connections closed successfully on ${signal}.`,
      );
      process.exit(0);
    } catch (err: any) {
      logger.error(`❌ Error during graceful shutdown: ${err.message}`);
      process.exit(1);
    }
  };

  process.on('SIGTERM', () => handleShutdown('SIGTERM'));
  process.on('SIGINT', () => handleShutdown('SIGINT'));

  const allowedOrigins = getAllowedOrigins();

  app.enableCors({
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'content-type',
      'Authorization',
      'authorization',
      'Cache-Control',
      'cache-control',
      'Pragma',
      'pragma',
      'Expires',
      'expires',
      'X-Requested-With',
      'x-requested-with',
      'Accept',
      'accept',
      'Origin',
      'origin',
      'X-CSRF-Token',
      'x-csrf-token',
    ],
    credentials: true,
  });

  const config = new DocumentBuilder()
    .setTitle('FreelanceHub API')
    .setDescription('The FreelanceHub API description')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const documentFactory = () => SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, documentFactory);

  const configService = app.get(ConfigService);
  const configuredRedisUrl = configService.get<string>('REDIS_URL');
  const isProduction = configService.get<string>('NODE_ENV') === 'production';

  if (configuredRedisUrl && isProduction && configService.get<string>('REDIS_AVAILABLE') === 'true') {
    logger.log('🔄 Initializing Redis Socket.IO adapter...');
    try {
      const redisIoAdapter = new RedisIoAdapter(app, configuredRedisUrl);
      await redisIoAdapter.connectToRedis();
      app.useWebSocketAdapter(redisIoAdapter);
      logger.log('✅ Redis Socket.IO adapter configured successfully');
    } catch (err: any) {
      logger.error(
        `❌ Failed to configure Redis Socket.IO adapter: ${err.message}`,
      );
      logger.warn(
        '⚠️ Falling back to GatewayIoAdapter due to Redis connection failure...',
      );
      app.useWebSocketAdapter(new GatewayIoAdapter(app));
    }
  } else {
    logger.log(
      'ℹ️ Local development or REDIS_URL not found. Using GatewayIoAdapter (polling + websocket).',
    );
    app.useWebSocketAdapter(new GatewayIoAdapter(app));
  }

  await app.listen(port, '0.0.0.0'); // Listen on all interfaces
  logger.log(`Application is running on: ${backendUrl}/api`);
  logger.log(`Swagger documentation available at: ${backendUrl}/api/docs`);
}
bootstrap();
