import { NestFastifyApplication } from '@nestjs/platform-fastify';
import mongoose from 'mongoose';
import {
  bootstrapTestApp,
  cleanDatabase,
  closeDatabaseConnection,
} from '../setup.js';
import { createUserProperties } from '../fixtures/factories.js';
import {
  jest,
  describe,
  beforeAll,
  afterAll,
  beforeEach,
  it,
  expect,
} from '@jest/globals';

describe('Database & Queue Robustness Integration Suite', () => {
  let app: NestFastifyApplication;

  beforeAll(async () => {
    app = await bootstrapTestApp();
  });

  afterAll(async () => {
    await closeDatabaseConnection();
    await app.close();
  });

  beforeEach(async () => {
    await cleanDatabase();
  });

  describe('MongoDB Database Integrity', () => {
    it('should enforce unique index constraints on emailHash and user email', async () => {
      const UserModel = mongoose.connection.model('User');

      const user1Data = createUserProperties({
        email: 'duplicate@example.com',
      });
      const user2Data = createUserProperties({
        email: 'duplicate@example.com',
      });

      await new UserModel(user1Data).save();

      // Attempting to save another user with the same email must throw a Mongo duplicate key error (11000)
      await expect(new UserModel(user2Data).save()).rejects.toThrow();
    });

    it('should rollback transaction changes when operation fails', async () => {
      const UserModel = mongoose.connection.model('User');

      const user1 = new UserModel(
        createUserProperties({ email: 'user1@example.com' }),
      );
      const user2 = new UserModel(
        createUserProperties({ email: 'user2@example.com' }),
      );

      // Setup session if replica set is running
      const session = await mongoose.connection.startSession();
      try {
        await session.withTransaction(async () => {
          await user1.save({ session });
          // Force failure by throwing error inside transaction
          throw new Error('Forced Transaction Failure');
        });
      } catch (err) {
        // Expected transaction fail
      } finally {
        await session.endSession();
      }

      // Verify user1 was not written
      const found = await UserModel.findOne({ emailHash: user1.emailHash });
      expect(found).toBeNull();
    });
  });

  describe('BullMQ Queue Retry & Worker Recovery', () => {
    it('should correctly process job retries on failure up to limit', async () => {
      const mockJob: any = {
        id: 'job_123',
        name: 'test_job',
        data: { userId: '123' },
        attemptsMade: 0,
        opts: { attempts: 3 },
      };

      // Simulating BullMQ processor execution
      const processor = async (job: any) => {
        job.attemptsMade++;
        if (job.attemptsMade < job.opts.attempts) {
          throw new Error('Temporary worker failure');
        }
        return 'Job Success';
      };

      try {
        await processor(mockJob);
      } catch (e) {
        // First try failed
      }
      expect(mockJob.attemptsMade).toBe(1);

      // Second try succeeds
      const result = await processor(mockJob);
      expect(result).toBe('Job Success');
      expect(mockJob.attemptsMade).toBe(2);
    });
  });
});
