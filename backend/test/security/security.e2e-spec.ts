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
  let studentUser: any;
  let teacherUser: any;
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

    // Create student user (with username set to get a full access token)
    studentUser = await new UserModel(
      createUserProperties({
        email: 'student@example.com',
        roles: ['STUDENT'],
        username: 'student_user',
      }),
    ).save();

    // Create teacher user
    teacherUser = await new UserModel(
      createUserProperties({
        email: 'teacher@example.com',
        roles: ['TEACHER'],
        username: 'teacher_user',
      }),
    ).save();

    // Create admin user
    adminUser = await new UserModel(
      createUserProperties({
        email: 'admin@example.com',
        roles: ['ADMIN'],
        username: 'admin_user',
      }),
    ).save();
  });

  describe('JWT Authentication Guard (JwtAuthGuard)', () => {
    it('should grant access to a protected route with a valid JWT', async () => {
      // 1. Login to retrieve valid JWT
      const loginResponse = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          email: 'student@example.com',
          password: 'Password123!',
        })
        .expect(201);

      const token = loginResponse.body.data.access_token;
      expect(token).toBeDefined();

      // 2. Access profile using valid JWT
      const response = await request(app.getHttpServer())
        .get('/api/users/profile')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.email).toBe('student@example.com');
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
      // 1. Login to establish a Redis session
      const loginResponse = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          email: 'student@example.com',
          password: 'Password123!',
        })
        .expect(201);

      const token = loginResponse.body.data.access_token;
      const studentId = studentUser._id.toString();

      // Verify token initially works
      await request(app.getHttpServer())
        .get('/api/users/profile')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      // 2. Simulate session expiration/revocation by deleting the Redis session
      await sessionService.deleteSession(studentId);

      // 3. Attempt access after revocation — should be rejected with 401
      await request(app.getHttpServer())
        .get('/api/users/profile')
        .set('Authorization', `Bearer ${token}`)
        .expect(401);
    });
  });

  describe('Role-Based Authorization (RolesGuard)', () => {
    let studentToken: string;
    let teacherToken: string;
    let adminToken: string;

    beforeEach(async () => {
      // Fetch valid tokens for student, teacher, and admin
      const studentLogin = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: 'student@example.com', password: 'Password123!' });
      studentToken = studentLogin.body.data.access_token;

      const teacherLogin = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: 'teacher@example.com', password: 'Password123!' });
      teacherToken = teacherLogin.body.data.access_token;

      const adminLogin = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: 'admin@example.com', password: 'Password123!' });
      adminToken = adminLogin.body.data.access_token;
    });

    describe('Student Role Validation', () => {
      it('should allow student to access their own profile', async () => {
        await request(app.getHttpServer())
          .get('/api/users/profile')
          .set('Authorization', `Bearer ${studentToken}`)
          .expect(200);
      });

      it('should block student from accessing teacher endpoints (403 Forbidden)', async () => {
        await request(app.getHttpServer())
          .get('/api/teacher/stats')
          .set('Authorization', `Bearer ${studentToken}`)
          .expect(403);
      });

      it('should block student from accessing admin endpoints (403 Forbidden)', async () => {
        await request(app.getHttpServer())
          .get('/api/users')
          .set('Authorization', `Bearer ${studentToken}`)
          .expect(403);
      });
    });

    describe('Teacher Role Validation', () => {
      it('should allow teacher to access teacher endpoints', async () => {
        await request(app.getHttpServer())
          .get('/api/teacher/stats')
          .set('Authorization', `Bearer ${teacherToken}`)
          .expect(200);
      });

      it('should block teacher from accessing admin endpoints (403 Forbidden)', async () => {
        await request(app.getHttpServer())
          .get('/api/users')
          .set('Authorization', `Bearer ${teacherToken}`)
          .expect(403);
      });
    });

    describe('Admin Role Validation', () => {
      it('should allow admin to access teacher endpoints', async () => {
        await request(app.getHttpServer())
          .get('/api/teacher/stats')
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
