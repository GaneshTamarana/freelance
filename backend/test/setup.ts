import './test-env-setup.js';
import { Test, TestingModuleBuilder } from '@nestjs/testing';
import { ValidationPipe } from '@nestjs/common';
import {
  FastifyAdapter,
  NestFastifyApplication,
} from '@nestjs/platform-fastify';
import mongoose from 'mongoose';
import { AppModule } from '../src/app.module.js';
import { CloudinaryService } from '../src/infrastructure/storage/cloudinary.service.js';
import { MuxService } from '../src/infrastructure/storage/mux.service.js';
import { mockCloudinary, mockMux } from './fixtures/mocks.js';
import { jest } from '@jest/globals';
import { getConnectionToken } from '@nestjs/mongoose';
import multipart from '@fastify/multipart';



// Configure jest mock for third-party libraries that might be called directly
jest.mock('razorpay', () => {
  return jest.fn().mockImplementation(() => ({
    orders: {
      create: jest.fn().mockImplementation(async (params: any) => ({
        id: `order_${Math.random().toString(36).substring(2, 11)}`,
        entity: 'order',
        amount: params.amount,
        amount_paid: 0,
        amount_due: params.amount,
        currency: params.currency || 'INR',
        receipt: params.receipt,
        status: 'created',
        attempts: 0,
        notes: params.notes || {},
        created_at: Math.floor(Date.now() / 1000),
      })),
      fetch: jest.fn().mockImplementation(async (id: string) => ({
        id,
        entity: 'order',
        amount: 50000,
        status: 'paid',
      })),
    },
    payments: {
      capture: jest
        .fn()
        .mockImplementation(async (paymentId: string, amount: number) => ({
          id: paymentId,
          status: 'captured',
          amount,
        })),
    },
  }));
});

jest.mock('@google/genai', () => {
  return {
    GoogleGenAI: jest.fn().mockImplementation(() => ({
      models: {
        generateContent: jest.fn().mockResolvedValue({
          response: {
            text: () =>
              JSON.stringify({
                score: 85,
                feedback:
                  'Excellent resume structure and relevant technical skills. Focus on expanding the metrics section.',
                improvements: [
                  'Add quantitative results for the freelance projects.',
                  'Quantify team leadership roles.',
                ],
                skillsMatch: ['TypeScript', 'NestJS', 'React', 'MongoDB'],
                analysis: 'Highly suitable candidate for senior backend roles.',
                verdict: 'Approved',
              }),
          },
        }),
      },
    })),
  };
});

/**
 * Boots the NestJS application for E2E testing with fastify adapter, overrides, and environment checks
 */
export async function bootstrapTestApp(): Promise<NestFastifyApplication> {
  const moduleBuilder: TestingModuleBuilder = Test.createTestingModule({
    imports: [AppModule],
  })
    .overrideProvider(CloudinaryService)
    .useValue(mockCloudinary)
    .overrideProvider(MuxService)
    .useValue(mockMux);

  const moduleFixture = await moduleBuilder.compile();
  const app = moduleFixture.createNestApplication<NestFastifyApplication>(
    new FastifyAdapter(),
  );

  await app.register(multipart as any, {
    limits: {
      fileSize: 10 * 1024 * 1024,
    },
  });

  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  await app.init();
  await app.getHttpAdapter().getInstance().ready();

  return app;
}

export async function cleanDatabase(app?: any) {
  let connection = mongoose.connection;
  if (app) {
    try {
      connection = app.get(getConnectionToken());
    } catch (e: any) {
      // Fallback to default connection if resolution fails
    }
  }
  if (connection.readyState !== 0) {
    const db = connection.db;
    if (db) {
      try {
        const collections = await db.listCollections().toArray();
        for (const col of collections) {
          if (col.name.startsWith('system.')) continue;
          await db.collection(col.name).deleteMany({});
        }
      } catch (err: any) {
        // Ignored
      }
    }
  }
}

/**
 * Close database connection
 */
export async function closeDatabaseConnection() {
  await mongoose.disconnect();
}
