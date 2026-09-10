import { NestFastifyApplication } from '@nestjs/platform-fastify';
import { getModelToken } from '@nestjs/mongoose';
import request from 'supertest';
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

describe('Authentication Module (e2e)', () => {
  let app: NestFastifyApplication;

  beforeAll(async () => {
    app = await bootstrapTestApp();
  }, 30000);

  afterAll(async () => {
    await closeDatabaseConnection();
    await app.close();
  });

  beforeEach(async () => {
    await cleanDatabase(app);
  });

  describe('POST /api/auth/register', () => {
    it('should successfully register a new user', async () => {
      const payload = {
        firstName: 'Alice',
        lastName: 'Smith',
        email: 'alice@example.com',
        password: 'Password123!',
      };

      const response = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send(payload)
        .expect(201);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.data).toHaveProperty('firstName', 'Alice');
    });

    it('should return 400 Bad Request when email already exists', async () => {
      // Create user directly in DB
      const User = app.get<any>(getModelToken('User'));
      const userData = createUserProperties({ email: 'alice@example.com' });
      await new User(userData).save();

      const payload = {
        firstName: 'Alice',
        lastName: 'Smith',
        email: 'alice@example.com',
        password: 'Password123!',
      };

      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send(payload)
        .expect(409);
    });

    it('should fail with weak password validation', async () => {
      const payload = {
        firstName: 'Alice',
        lastName: 'Smith',
        email: 'alice@example.com',
        password: '123',
      };

      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send(payload)
        .expect(400);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      const User = app.get<any>(getModelToken('User'));
      const userData = createUserProperties({
        email: 'testlogin@example.com',
        password: 'Password123!',
      });
      await new User(userData).save();
    });

    it('should successfully log in with correct credentials', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          email: 'testlogin@example.com',
          password: 'Password123!',
        })
        .expect(201);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.data).toHaveProperty('access_token');
      expect(response.body.data).toHaveProperty('user');
    });

    it('should fail to log in with incorrect password', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          email: 'testlogin@example.com',
          password: 'WrongPassword!',
        })
        .expect(401);
    });
  });
});
