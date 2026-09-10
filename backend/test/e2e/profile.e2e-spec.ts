import { NestFastifyApplication } from '@nestjs/platform-fastify';
import { getModelToken, getConnectionToken } from '@nestjs/mongoose';
import request from 'supertest';
import {
  bootstrapTestApp,
  cleanDatabase,
  closeDatabaseConnection,
} from '../setup.js';
import { createUserProperties } from '../fixtures/factories.js';
import {
  describe,
  beforeAll,
  afterAll,
  beforeEach,
  it,
  expect,
  jest,
} from '@jest/globals';
import { Types } from 'mongoose';

describe('User Profile Module (e2e)', () => {
  let app: NestFastifyApplication;
  let UserModel: any;
  let UserPreferencesModel: any;
  let testUser: any;
  let otherUser: any;
  let testUserToken: string;
  let otherUserToken: string;

  // Cache Cloudinary env vars to restore them later
  const originalCloudinaryName = process.env.CLOUDINARY_CLOUD_NAME;
  const originalCloudinaryKey = process.env.CLOUDINARY_API_KEY;
  const originalCloudinarySecret = process.env.CLOUDINARY_API_SECRET;

  beforeAll(async () => {
    jest.setTimeout(60000);
    app = await bootstrapTestApp();
    UserModel = app.get(getModelToken('User'));
    UserPreferencesModel = app.get(getModelToken('UserPreferences'));

    // Enable Cloudinary mock code path in service by setting dummy env vars
    process.env.CLOUDINARY_CLOUD_NAME = 'dummy-cloud';
    process.env.CLOUDINARY_API_KEY = 'dummy-key';
    process.env.CLOUDINARY_API_SECRET = 'dummy-secret';
  }, 30000);

  afterAll(async () => {
    // Restore Cloudinary env vars
    process.env.CLOUDINARY_CLOUD_NAME = originalCloudinaryName;
    process.env.CLOUDINARY_API_KEY = originalCloudinaryKey;
    process.env.CLOUDINARY_API_SECRET = originalCloudinarySecret;

    await closeDatabaseConnection();
    await app.close();
  });

  beforeEach(async () => {
    await cleanDatabase(app);

    // Create primary test user (Student)
    const userProperties = createUserProperties({
      email: 'profile_test@example.com',
      roles: ['STUDENT'],
      username: 'profile_test_user',
      firstName: 'OriginalFirstName',
      lastName: 'OriginalLastName',
    });
    testUser = await new UserModel(userProperties).save();

    // Create another user for security boundary checks
    const otherProperties = createUserProperties({
      email: 'other_profile@example.com',
      roles: ['STUDENT'],
      username: 'other_profile_user',
      firstName: 'OtherFirst',
      lastName: 'OtherLast',
    });
    otherUser = await new UserModel(otherProperties).save();

    // Log in both users to obtain valid JWTs
    const loginResponse = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: 'profile_test@example.com',
        password: 'Password123!',
      })
      .expect(201);
    testUserToken = loginResponse.body.data.access_token;

    const otherLoginResponse = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: 'other_profile@example.com',
        password: 'Password123!',
      })
      .expect(201);
    otherUserToken = otherLoginResponse.body.data.access_token;
  });

  describe('Profile Retrieval', () => {
    it('should successfully get own profile (GET /api/users/profile)', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/users/profile')
        .set('Authorization', `Bearer ${testUserToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      const data = response.body.data;
      expect(data).toHaveProperty('firstName', 'OriginalFirstName');
      expect(data).toHaveProperty('lastName', 'OriginalLastName');
      expect(data).toHaveProperty('email', 'profile_test@example.com');
      // Verify sensitive fields are omitted / hidden
      expect(data).not.toHaveProperty('password');
      expect(data).not.toHaveProperty('emailHash');
      expect(data).not.toHaveProperty('phoneHash');
    });

    it('should successfully get a profile by ID (GET /api/users/:id)', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/users/${testUser._id.toString()}`)
        .set('Authorization', `Bearer ${testUserToken}`)
        .expect(200);

      const data = response.body.data;
      expect(data).toHaveProperty('firstName', 'OriginalFirstName');
      expect(data).toHaveProperty('lastName', 'OriginalLastName');
      expect(data).not.toHaveProperty('password');
    });

    it('should block unauthorized access with 401 when JWT is missing or invalid', async () => {
      await request(app.getHttpServer())
        .get('/api/users/profile')
        .expect(401);

      await request(app.getHttpServer())
        .get(`/api/users/${testUser._id.toString()}`)
        .set('Authorization', 'Bearer invalid_token_format')
        .expect(401);
    });
  });

  describe('Profile Updates & Database Verification', () => {
    it('should update display name (by splitting name or updating fields directly)', async () => {
      // Test name splitting
      const response = await request(app.getHttpServer())
        .patch('/api/users/profile')
        .set('Authorization', `Bearer ${testUserToken}`)
        .send({ name: 'Jane Watson' })
        .expect(200);

      expect(response.body.success).toBe(true);
      
      const dbUser = await UserModel.findById(testUser._id);
      expect(dbUser.firstName).toBe('Jane');
      expect(dbUser.lastName).toBe('Watson');
    });

    it('should update bio and professional headline', async () => {
      await request(app.getHttpServer())
        .patch('/api/users/profile')
        .set('Authorization', `Bearer ${testUserToken}`)
        .send({
          bio: 'Aspiring software developer loving NestJS.',
          professionalHeadline: 'Full Stack Engineer',
        })
        .expect(200);

      const dbUser = await UserModel.findById(testUser._id);
      expect(dbUser.bio).toBe('Aspiring software developer loving NestJS.');
      expect(dbUser.professionalHeadline).toBe('Full Stack Engineer');
    });

    it('should update candidate skills and education', async () => {
      await request(app.getHttpServer())
        .patch('/api/users/profile')
        .set('Authorization', `Bearer ${testUserToken}`)
        .send({
          skills: ['TypeScript', 'NestJS', 'Docker'],
          education: {
            degree: 'Bachelor of Science',
            university: 'Stanford University',
            classOf: '2027',
          },
        })
        .expect(200);

      const dbUser = await UserModel.findById(testUser._id);
      expect(dbUser.candidateData.skills).toEqual(expect.arrayContaining(['TypeScript', 'NestJS', 'Docker']));
      expect(dbUser.education).toHaveProperty('degree', 'Bachelor of Science');
      expect(dbUser.education).toHaveProperty('university', 'Stanford University');
      expect(dbUser.education).toHaveProperty('classOf', '2027');
    });

    it('should update social links and persist them in MongoDB', async () => {
      await request(app.getHttpServer())
        .patch('/api/users/profile')
        .set('Authorization', `Bearer ${testUserToken}`)
        .send({
          socialLinks: {
            github: 'https://github.com/profiletest',
            linkedin: 'https://linkedin.com/in/profiletest',
            twitter: 'https://twitter.com/profiletest',
          },
        })
        .expect(200);

      const dbUser = await UserModel.findById(testUser._id);
      expect(dbUser.socialLinks).toBeDefined();
      expect(dbUser.socialLinks.github).toBe('https://github.com/profiletest');
      expect(dbUser.socialLinks.linkedin).toBe('https://linkedin.com/in/profiletest');
      expect(dbUser.socialLinks.twitter).toBe('https://twitter.com/profiletest');
    });

    it('should verify timestamps (updatedAt) are updated upon save', async () => {
      const dbUserBefore = await UserModel.findById(testUser._id);
      const originalUpdatedAt = dbUserBefore.updatedAt;

      // Introduce a slight delay to ensure time moves forward
      await new Promise((resolve) => setTimeout(resolve, 50));

      await request(app.getHttpServer())
        .patch('/api/users/profile')
        .set('Authorization', `Bearer ${testUserToken}`)
        .send({ bio: 'Slightly updated bio to trigger save.' })
        .expect(200);

      const dbUserAfter = await UserModel.findById(testUser._id);
      expect(dbUserAfter.updatedAt.getTime()).toBeGreaterThan(originalUpdatedAt.getTime());
    });

    it('should update decoupled preferences and guarantee no duplicates', async () => {
      const payload = {
        privacySettings: {
          profileVisibility: 'connections',
          showCourses: false,
        },
      };

      await request(app.getHttpServer())
        .patch('/api/users/profile')
        .set('Authorization', `Bearer ${testUserToken}`)
        .send(payload)
        .expect(200);

      // Verify DB UserPreferences entry is updated
      const prefCount = await UserPreferencesModel.countDocuments({
        userId: testUser._id,
      });
      expect(prefCount).toBe(1);

      const prefs = await UserPreferencesModel.findOne({ userId: testUser._id });
      expect(prefs.privacy.profileVisibility).toBe('connections');
      expect(prefs.privacy.showCourses).toBe(false);

      // Perform another preference update and assert record count remains exactly 1
      await request(app.getHttpServer())
        .patch('/api/users/profile')
        .set('Authorization', `Bearer ${testUserToken}`)
        .send({
          privacySettings: {
            showCourses: true,
          },
        })
        .expect(200);

      const prefCountAfter = await UserPreferencesModel.countDocuments({
        userId: testUser._id,
      });
      expect(prefCountAfter).toBe(1);

      const prefsAfter = await UserPreferencesModel.findOne({ userId: testUser._id });
      expect(prefsAfter.privacy.showCourses).toBe(true);
    });

    it('should support uploading a profile image (avatar) using multipart/form-data', async () => {
      const response = await request(app.getHttpServer())
        .patch('/api/users/profile')
        .set('Authorization', `Bearer ${testUserToken}`)
        .attach('avatar', Buffer.from('fake-avatar-data'), 'my-avatar.jpg')
        .field('bio', 'Updated bio through multipart form')
        .expect(200);

      expect(response.body.success).toBe(true);

      const dbUser = await UserModel.findById(testUser._id);
      expect(dbUser.bio).toBe('Updated bio through multipart form');
      // Assert it was updated with the mock Cloudinary URL
      expect(dbUser.avatar).toBe('https://res.cloudinary.com/demo/image/upload/avatar.jpg');
    });
  });

  describe('Validation Checks', () => {
    it('should reject empty display name fields', async () => {
      await request(app.getHttpServer())
        .patch('/api/users/profile')
        .set('Authorization', `Bearer ${testUserToken}`)
        .send({ firstName: '  ' })
        .expect(400);

      await request(app.getHttpServer())
        .patch('/api/users/profile')
        .set('Authorization', `Bearer ${testUserToken}`)
        .send({ lastName: '' })
        .expect(400);

      await request(app.getHttpServer())
        .patch('/api/users/profile')
        .set('Authorization', `Bearer ${testUserToken}`)
        .send({ name: ' ' })
        .expect(400);
    });

    it('should enforce length limits for bio and professionalHeadline', async () => {
      const extraLongBio = 'a'.repeat(501);
      await request(app.getHttpServer())
        .patch('/api/users/profile')
        .set('Authorization', `Bearer ${testUserToken}`)
        .send({ bio: extraLongBio })
        .expect(400);

      const extraLongHeadline = 'h'.repeat(101);
      await request(app.getHttpServer())
        .patch('/api/users/profile')
        .set('Authorization', `Bearer ${testUserToken}`)
        .send({ professionalHeadline: extraLongHeadline })
        .expect(400);
    });

    it('should reject invalid website and company website URLs', async () => {
      await request(app.getHttpServer())
        .patch('/api/users/profile')
        .set('Authorization', `Bearer ${testUserToken}`)
        .send({ website: 'invalid_domain_format' })
        .expect(400);

      await request(app.getHttpServer())
        .patch('/api/users/profile')
        .set('Authorization', `Bearer ${testUserToken}`)
        .send({
          employerData: {
            companyWebsite: 'http://[invalid-url',
          },
        })
        .expect(400);
    });

    it('should reject invalid social link URLs', async () => {
      await request(app.getHttpServer())
        .patch('/api/users/profile')
        .set('Authorization', `Bearer ${testUserToken}`)
        .send({
          socialLinks: {
            github: 'https://[invalid-url-domain',
          },
        })
        .expect(400);

      await request(app.getHttpServer())
        .patch('/api/users/profile')
        .set('Authorization', `Bearer ${testUserToken}`)
        .send({
          socialLinks: {
            unsupportedKey: 'https://github.com',
          },
        })
        .expect(400);
    });
  });

  describe('Security Constraints', () => {
    it('should block users from editing another user\'s profile directly', async () => {
      // PATCH /api/users/profile automatically updates the currently logged-in user.
      // Thus, there is no ID parameter exposed for updating other profiles.
      // Let's verify that when testUser updates their profile, otherUser's profile remains untouched.
      await request(app.getHttpServer())
        .patch('/api/users/profile')
        .set('Authorization', `Bearer ${testUserToken}`)
        .send({ bio: 'Modified by owner.' })
        .expect(200);

      const otherUserDb = await UserModel.findById(otherUser._id);
      expect(otherUserDb.bio).toBeUndefined(); // Remains unchanged
    });

    it('should block users from elevating their role via the profile update API', async () => {
      // Attempt role elevation to ADMIN
      await request(app.getHttpServer())
        .patch('/api/users/profile')
        .set('Authorization', `Bearer ${testUserToken}`)
        .send({
          roles: ['ADMIN'],
          role: 'ADMIN',
        })
        .expect(200);

      const dbUser = await UserModel.findById(testUser._id);
      expect(dbUser.roles).toEqual(['STUDENT']); // Roles remain STUDENT
    });

    it('should hide sensitive database fields from public responses', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/users/${testUser._id.toString()}`)
        .set('Authorization', `Bearer ${otherUserToken}`)
        .expect(200);

      const data = response.body.data;
      expect(data).not.toHaveProperty('password');
      expect(data).not.toHaveProperty('emailHash');
      expect(data).not.toHaveProperty('phoneHash');
      expect(data).not.toHaveProperty('googleIdHash');
      expect(data).not.toHaveProperty('blockedUsers');
      expect(data).not.toHaveProperty('closeFriends');
    });
  });
});
