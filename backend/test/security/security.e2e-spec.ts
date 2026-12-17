import { NestFastifyApplication } from '@nestjs/platform-fastify';
import { getModelToken } from '@nestjs/mongoose';
import request from 'supertest';
import {
  bootstrapTestApp,
  cleanDatabase,
  closeDatabaseConnection,
} from '../setup.js';
import { createUserProperties } from '../fixtures/factories.js';
import { ResilientSessionService } from '../../src/infrastructure/redis/resilient-session.service.js';
import {
  describe,
  beforeAll,
  afterAll,
  beforeEach,
  it,
  expect,
} from '@jest/globals';

describe('Security & Authorization Testing Suite (E2E)', () => {
  let app: NestFastifyApplication;
  let baseUser: any;
  let clientUser: any;
  let adminUser: any;
  let sessionService: ResilientSessionService;

  beforeAll(async () => {
    app = await bootstrapTestApp();
    sessionService = app.get(ResilientSessionService);
  }, 30000);

  afterAll(async () => {
    await closeDatabaseConnection();
    await app.close();
  });

  beforeEach(async () => {
    await cleanDatabase(app);

    const UserModel = app.get<any>(getModelToken('User'));

    baseUser = await new UserModel(
      createUserProperties({
        email: 'user@example.com',
        roles: ['USER'],
        username: 'base_user',
      }),
    ).save();

    clientUser = await new UserModel(
      createUserProperties({
        email: 'client@example.com',
        roles: ['USER', 'CLIENT'],
        username: 'client_user',
      }),
    ).save();

    adminUser = await new UserModel(
      createUserProperties({
        email: 'admin@example.com',
        roles: ['USER', 'ADMIN'],
        username: 'admin_user',
      }),
    ).save();
  });

  describe('JWT Authentication Guard (JwtAuthGuard)', () => {
    it('should grant access to a protected route with a valid JWT', async () => {
      const loginResponse = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          email: 'user@example.com',
          password: 'Password123!',
        })
        .expect(201);

      const token = loginResponse.body.data.access_token;
      expect(token).toBeDefined();

      const response = await request(app.getHttpServer())
        .get('/api/users/profile')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.email).toBe('user@example.com');
    });

    it('should reject access with 401 Unauthorized if JWT is missing', async () => {
      await request(app.getHttpServer())
        .get('/api/users/profile')
        .expect(401);
    });

    it('should reject access with 401 Unauthorized if JWT is invalid/tampered', async () => {
      const tamperedToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.invalidpayload.tamperedsignature';

      await request(app.getHttpServer())
        .get('/api/users/profile')
        .set('Authorization', `Bearer ${tamperedToken}`)
        .expect(401);
    });

    it('should reject access with 401 if session is expired or revoked in Redis', async () => {
      const loginResponse = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          email: 'user@example.com',
          password: 'Password123!',
        })
        .expect(201);

      const token = loginResponse.body.data.access_token;
      const userId = baseUser._id.toString();

      await request(app.getHttpServer())
        .get('/api/users/profile')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      await sessionService.deleteSession(userId);

      await request(app.getHttpServer())
        .get('/api/users/profile')
        .set('Authorization', `Bearer ${token}`)
        .expect(401);
    });
  });

  describe('Role-Based Authorization (RolesGuard)', () => {
    let userToken: string;
    let clientToken: string;
    let adminToken: string;

    beforeEach(async () => {
      const userLogin = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: 'user@example.com', password: 'Password123!' });
      userToken = userLogin.body.data.access_token;

      const clientLogin = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: 'client@example.com', password: 'Password123!' });
      clientToken = clientLogin.body.data.access_token;

      const adminLogin = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: 'admin@example.com', password: 'Password123!' });
      adminToken = adminLogin.body.data.access_token;
    });

    describe('Base User Role Validation', () => {
      it('should allow user to access their own profile', async () => {
        await request(app.getHttpServer())
          .get('/api/users/profile')
          .set('Authorization', `Bearer ${userToken}`)
          .expect(200);
      });

      it('should block base user from accessing admin profile endpoints (403 Forbidden)', async () => {
        await request(app.getHttpServer())
          .get('/api/freelance/admins/me/profile')
          .set('Authorization', `Bearer ${userToken}`)
          .expect(403);
      });

      it('should block base user from accessing admin endpoints (403 Forbidden)', async () => {
        await request(app.getHttpServer())
          .get('/api/users')
          .set('Authorization', `Bearer ${userToken}`)
          .expect(403);
      });
    });

    describe('Client Role Validation', () => {
      it('should allow client to access client profile endpoint', async () => {
        await request(app.getHttpServer())
          .get('/api/freelance/clients/me/profile')
          .set('Authorization', `Bearer ${clientToken}`)
          .expect(200);
      });

      it('should block client from accessing admin endpoints (403 Forbidden)', async () => {
        await request(app.getHttpServer())
          .get('/api/users')
          .set('Authorization', `Bearer ${clientToken}`)
          .expect(403);
      });
    });

    describe('Admin Role Validation', () => {
      it('should allow admin to access admin profile endpoint', async () => {
        await request(app.getHttpServer())
          .get('/api/freelance/admins/me/profile')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200);
      });

      it('should allow admin to access admin endpoints (GET /api/users)', async () => {
        await request(app.getHttpServer())
          .get('/api/users')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200);
      });
    });
  });
});
