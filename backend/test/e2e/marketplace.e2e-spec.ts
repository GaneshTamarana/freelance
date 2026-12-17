import { NestFastifyApplication } from '@nestjs/platform-fastify';
import { getModelToken } from '@nestjs/mongoose';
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
import { GigStatus } from '../../src/database/schemas/gig.schema.js';

describe('Freelance Marketplace Module (e2e)', () => {
  let app: NestFastifyApplication;
  let UserModel: any;
  let FreelancerProfileModel: any;
  let GigModel: any;

  let sellerA: any;
  let sellerB: any;
  let nonSeller: any;

  let sellerAToken: string;
  let sellerBToken: string;
  let nonSellerToken: string;

  beforeAll(async () => {
    app = await bootstrapTestApp();
    UserModel = app.get(getModelToken('User'));
    FreelancerProfileModel = app.get(getModelToken('FreelancerProfile'));
    GigModel = app.get(getModelToken('Gig'));
    jest.setTimeout(60000);
  }, 30000);

  afterAll(async () => {
    await closeDatabaseConnection();
    await app.close();
  });

  beforeEach(async () => {
    await cleanDatabase(app);

    // 1. Create Sellers and Non-Sellers
    const userAProps = createUserProperties({
      email: 'sellera@example.com',
      username: 'seller_a',
    });
    sellerA = await new UserModel(userAProps).save();

    const userBProps = createUserProperties({
      email: 'sellerb@example.com',
      username: 'seller_b',
    });
    sellerB = await new UserModel(userBProps).save();

    const nonSellerProps = createUserProperties({
      email: 'nonseller@example.com',
      username: 'non_seller',
    });
    nonSeller = await new UserModel(nonSellerProps).save();

    // 2. Log in users
    const loginA = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'sellera@example.com', password: 'Password123!' })
      .expect(201);
    sellerAToken = loginA.body.data.access_token;

    const loginB = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'sellerb@example.com', password: 'Password123!' })
      .expect(201);
    sellerBToken = loginB.body.data.access_token;

    const loginNon = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'nonseller@example.com', password: 'Password123!' })
      .expect(201);
    nonSellerToken = loginNon.body.data.access_token;

    // 3. Complete Seller Profiles in database
    await new FreelancerProfileModel({
      userId: sellerA._id,
      onboarding: { profileComplete: true, gigCreated: false },
    }).save();

    await new FreelancerProfileModel({
      userId: sellerB._id,
      onboarding: { profileComplete: true, gigCreated: false },
    }).save();

    // Note: nonSeller has no SellerProfile (or a profile with profileComplete: false)
  });

  describe('Gig Lifecycle & Onboarding Prerequisites', () => {
    it('should reject gig creation if user has not completed seller onboarding (403)', async () => {
      const payload = {
        title: 'Learn NestJS with me',
        description: 'I will teach you NestJS from scratch.',
        category: 'Programming',
        basicPackage: {
          name: 'Basic Package',
          price: 1500,
          deliveryDays: 3,
          revisions: 'Unlimited',
        },
      };

      await request(app.getHttpServer())
        .post('/api/freelance/gigs')
        .set('Authorization', `Bearer ${nonSellerToken}`)
        .send(payload)
        .expect(403);
    });

    it('should successfully create a gig in draft status and update SellerProfile onboarding flag', async () => {
      const payload = {
        title: 'Learn NestJS with me',
        description: 'I will teach you NestJS from scratch.',
        category: 'Programming',
        basicPackage: {
          name: 'Basic Package',
          price: 1500,
          deliveryDays: 3,
          revisions: 'Unlimited',
        },
      };

      const response = await request(app.getHttpServer())
        .post('/api/freelance/gigs')
        .set('Authorization', `Bearer ${sellerAToken}`)
        .send(payload)
        .expect(201);

      expect(response.body.data.title).toBe('Learn NestJS with me');
      expect(response.body.data.status).toBe(GigStatus.DRAFT);

      // Verify DB persistence
      const dbGig = await GigModel.findById(response.body.data._id);
      expect(dbGig).toBeDefined();
      expect(dbGig.status).toBe(GigStatus.DRAFT);

      // Verify SellerProfile onboarding update
      const dbProfile = await FreelancerProfileModel.findOne({ userId: sellerA._id });
      expect(dbProfile.onboarding.gigCreated).toBe(true);
    });

    it('should publish a draft gig (change status to active), and reject publishing if basic package has no price', async () => {
      // 1. Create draft gig (explicitly setting price to 0 for validation test)
      const payload = {
        title: 'Gig to Publish',
        description: 'Publish description text.',
        category: 'Programming',
        basicPackage: {
          name: 'Basic',
          price: 0,
          deliveryDays: 2,
          revisions: '1',
        },
      };

      const createRes = await request(app.getHttpServer())
        .post('/api/freelance/gigs')
        .set('Authorization', `Bearer ${sellerAToken}`)
        .send(payload)
        .expect(201);

      const gigId = createRes.body.data._id;

      // 2. Trying to publish a gig with 0 price should fail
      await request(app.getHttpServer())
        .patch(`/api/freelance/gigs/${gigId}/publish`)
        .set('Authorization', `Bearer ${sellerAToken}`)
        .expect(400);

      // 3. Update the price of basic package
      await request(app.getHttpServer())
        .patch(`/api/freelance/gigs/${gigId}`)
        .set('Authorization', `Bearer ${sellerAToken}`)
        .send({
          basicPackage: {
            name: 'Basic',
            price: 2000,
            deliveryDays: 2,
            revisions: '1',
          },
        })
        .expect(200);

      // 4. Publish successfully
      const publishRes = await request(app.getHttpServer())
        .patch(`/api/freelance/gigs/${gigId}/publish`)
        .set('Authorization', `Bearer ${sellerAToken}`)
        .expect(200);

      expect(publishRes.body.data.status).toBe(GigStatus.ACTIVE);
    });

    it('should successfully pause and resume an active gig', async () => {
      // 1. Setup active gig
      const gig = await new GigModel({
        sellerId: sellerA._id,
        title: 'Active Gig to Pause',
        description: 'Description text here',
        category: 'Programming',
        basicPackage: { name: 'Basic', price: 1000, deliveryDays: 1, revisions: '3' },
        status: GigStatus.ACTIVE,
      }).save();

      // 2. Pause
      const pauseRes = await request(app.getHttpServer())
        .patch(`/api/freelance/gigs/${gig._id.toString()}/pause`)
        .set('Authorization', `Bearer ${sellerAToken}`)
        .expect(200);
      expect(pauseRes.body.data.status).toBe(GigStatus.PAUSED);

      // 3. Resume / Unpause
      const resumeRes = await request(app.getHttpServer())
        .patch(`/api/freelance/gigs/${gig._id.toString()}/unpause`)
        .set('Authorization', `Bearer ${sellerAToken}`)
        .expect(200);
      expect(resumeRes.body.data.status).toBe(GigStatus.ACTIVE);
    });

    it('should soft delete a gig, transition status to deleted, and ensure updatedAt increments', async () => {
      const gig = await new GigModel({
        sellerId: sellerA._id,
        title: 'Gig to Soft Delete',
        description: 'Soft delete description text',
        category: 'Programming',
        basicPackage: { name: 'Basic', price: 1000, deliveryDays: 1, revisions: '3' },
        status: GigStatus.ACTIVE,
      }).save();

      const originalUpdatedAt = gig.updatedAt;
      await new Promise((resolve) => setTimeout(resolve, 50)); // Delay to shift timestamp

      await request(app.getHttpServer())
        .delete(`/api/freelance/gigs/${gig._id.toString()}`)
        .set('Authorization', `Bearer ${sellerAToken}`)
        .expect(200);

      const dbGig = await GigModel.findById(gig._id);
      expect(dbGig.status).toBe(GigStatus.DELETED);
      expect(dbGig.updatedAt.getTime()).toBeGreaterThan(originalUpdatedAt.getTime());
    });
  });

  describe('Ownership & Dashboard Security Boundaries', () => {
    let gigB: any;

    beforeEach(async () => {
      // Create a gig owned by Seller B
      gigB = await new GigModel({
        sellerId: sellerB._id,
        title: 'Seller B Gig',
        description: 'Owned by Seller B',
        category: 'Design',
        basicPackage: { name: 'Basic', price: 500, deliveryDays: 2, revisions: '3' },
        status: GigStatus.ACTIVE,
      }).save();
    });

    it('should reject Seller A trying to edit/mutate Seller B\'s gig (403)', async () => {
      await request(app.getHttpServer())
        .patch(`/api/freelance/gigs/${gigB._id.toString()}`)
        .set('Authorization', `Bearer ${sellerAToken}`)
        .send({ title: 'Hacked Title' })
        .expect(403);
    });

    it('should reject Seller A trying to pause/publish/delete Seller B\'s gig (403)', async () => {
      await request(app.getHttpServer())
        .patch(`/api/freelance/gigs/${gigB._id.toString()}/pause`)
        .set('Authorization', `Bearer ${sellerAToken}`)
        .expect(403);

      await request(app.getHttpServer())
        .delete(`/api/freelance/gigs/${gigB._id.toString()}`)
        .set('Authorization', `Bearer ${sellerAToken}`)
        .expect(403);
    });

    it('should enforce Seller dashboard isolation (Seller A cannot fetch Seller B\'s dashboard details)', async () => {
      // GET /api/freelance/gigs/seller/me retrieves own seller gigs based on JWT.
      // Assert that Seller A's listing only returns Seller A's gigs, and B's only returns B's.
      const gigA = await new GigModel({
        sellerId: sellerA._id,
        title: 'Seller A Gig',
        description: 'Owned by Seller A',
        category: 'Writing',
        basicPackage: { name: 'Basic', price: 800, deliveryDays: 5, revisions: '2' },
        status: GigStatus.ACTIVE,
      }).save();

      const response = await request(app.getHttpServer())
        .get('/api/freelance/gigs/me')
        .set('Authorization', `Bearer ${sellerAToken}`)
        .expect(200);

      const items = response.body.data.gigs;
      expect(items.length).toBe(1);
      expect(items[0]._id.toString()).toBe(gigA._id.toString());
      expect(items[0]._id.toString()).not.toBe(gigB._id.toString());
    });
  });

  describe('Search & Discovery Visibility Rules', () => {
    let activeGig: any;
    let draftGig: any;
    let pausedGig: any;
    let deletedGig: any;

    beforeEach(async () => {
      // Setup gigs with 4 statuses
      activeGig = await new GigModel({
        sellerId: sellerA._id,
        title: 'Active Node.js Backend Service',
        description: 'Highly scalable backend APIs using NestJS and Fastify.',
        category: 'Programming',
        tags: ['nodejs', 'backend', 'nestjs'],
        basicPackage: { name: 'Basic', price: 3000, deliveryDays: 3, revisions: 'Unlimited' },
        status: GigStatus.ACTIVE,
      }).save();

      draftGig = await new GigModel({
        sellerId: sellerA._id,
        title: 'Draft React Frontend Project',
        description: 'Building single page React interfaces.',
        category: 'Programming',
        tags: ['react', 'frontend'],
        basicPackage: { name: 'Basic', price: 2000, deliveryDays: 5, revisions: '3' },
        status: GigStatus.DRAFT,
      }).save();

      pausedGig = await new GigModel({
        sellerId: sellerA._id,
        title: 'Paused Logo Design Work',
        description: 'Professional vector logos.',
        category: 'Design',
        tags: ['logo', 'design'],
        basicPackage: { name: 'Basic', price: 1000, deliveryDays: 2, revisions: '1' },
        status: GigStatus.PAUSED,
      }).save();

      deletedGig = await new GigModel({
        sellerId: sellerA._id,
        title: 'Deleted SEO Content Gig',
        description: 'SEO optimized blog posts and articles.',
        category: 'Writing',
        tags: ['seo', 'writing'],
        basicPackage: { name: 'Basic', price: 500, deliveryDays: 1, revisions: '5' },
        status: GigStatus.DELETED,
      }).save();
    });

    it('should only return active gigs in public search, excluding draft, paused, and deleted status', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/freelance/gigs')
        .expect(200);

      const gigs = response.body.data.gigs;
      expect(gigs.length).toBe(1);
      expect(gigs[0]._id.toString()).toBe(activeGig._id.toString());
    });

    it('should filter public listings correctly by category and price range', async () => {
      // Search active gigs with category = Design (none active in Design)
      const resDesign = await request(app.getHttpServer())
        .get('/api/freelance/gigs')
        .query({ category: 'Design' })
        .expect(200);
      expect(resDesign.body.data.gigs.length).toBe(0);

      // Search active gigs with category = Programming (should match 1 active)
      const resProg = await request(app.getHttpServer())
        .get('/api/freelance/gigs')
        .query({ category: 'Programming' })
        .expect(200);
      expect(resProg.body.data.gigs.length).toBe(1);

      // Search active gigs with price limit out of range (maxPrice = 2000; active is 3000)
      const resPriceLow = await request(app.getHttpServer())
        .get('/api/freelance/gigs')
        .query({ maxPrice: 2000 })
        .expect(200);
      expect(resPriceLow.body.data.gigs.length).toBe(0);

      // Search active gigs with price limit in range (minPrice = 2500)
      const resPriceHigh = await request(app.getHttpServer())
        .get('/api/freelance/gigs')
        .query({ minPrice: 2500 })
        .expect(200);
      expect(resPriceHigh.body.data.gigs.length).toBe(1);
    });

    it('should support full text search on active gigs', async () => {
      // q = 'Backend' should match the active Node.js Backend Service
      const response = await request(app.getHttpServer())
        .get('/api/freelance/gigs')
        .query({ q: 'Backend' })
        .expect(200);

      expect(response.body.data.gigs.length).toBe(1);
      expect(response.body.data.gigs[0]._id.toString()).toBe(activeGig._id.toString());
    });
  });

  describe('Validation & HTML/XSS Sanitization', () => {
    it('should reject invalid and negative pricing constraints', async () => {
      const payload = {
        title: 'Learn NestJS with me',
        description: 'I will teach you NestJS from scratch.',
        category: 'Programming',
        basicPackage: {
          name: 'Basic Package',
          price: -100, // Negative pricing
          deliveryDays: 0, // Less than 1 day
          revisions: '1',
        },
      };

      await request(app.getHttpServer())
        .post('/api/freelance/gigs')
        .set('Authorization', `Bearer ${sellerAToken}`)
        .send(payload)
        .expect(400);
    });

    it('should strip HTML tags from title and preserve allowed formatting tags in description', async () => {
      const payload = {
        title: '<script>alert("xss")</script><b>Premium</b> Custom Backend API Dev',
        description: 'I will build a <strong>super secure</strong> system. <script>stealCookies()</script>',
        category: 'Programming',
        basicPackage: {
          name: 'Basic',
          price: 5000,
          deliveryDays: 3,
          revisions: 'Unlimited',
        },
      };

      const res = await request(app.getHttpServer())
        .post('/api/freelance/gigs')
        .set('Authorization', `Bearer ${sellerAToken}`)
        .send(payload)
        .expect(201);

      // Verify stripped title (no script tags or formatting)
      expect(res.body.data.title).toBe('Premium Custom Backend API Dev');

      // Verify sanitized description (allowed <strong>, removed <script>)
      expect(res.body.data.description).toContain('I will build a <strong>super secure</strong> system.');
      expect(res.body.data.description).not.toContain('<script>');
    });
  });

  describe('Media Uploads Constraints', () => {
    it('should reject file uploads exceeding size limits (> 10MB)', async () => {
      const largeBuffer = Buffer.alloc(11 * 1024 * 1024); // 11MB

      await request(app.getHttpServer())
        .post('/api/freelance/gigs/upload')
        .set('Authorization', `Bearer ${sellerAToken}`)
        .attach('file', largeBuffer, 'test-large.png')
        .expect(400);
    });

    it('should reject file uploads with disallowed mimetypes', async () => {
      const zipBuffer = Buffer.from('fake-zip-data-binary');

      await request(app.getHttpServer())
        .post('/api/freelance/gigs/upload')
        .set('Authorization', `Bearer ${sellerAToken}`)
        .attach('file', zipBuffer, 'test-file.zip')
        .expect(400);
    });
  });

  describe('Metrics & Analytics (Views Counter)', () => {
    let activeGig: any;
    let draftGig: any;

    beforeEach(async () => {
      activeGig = await new GigModel({
        sellerId: sellerA._id,
        title: 'Active Analytics Gig',
        description: 'Description test text',
        category: 'Programming',
        basicPackage: { name: 'Basic', price: 1000, deliveryDays: 1, revisions: '3' },
        status: GigStatus.ACTIVE,
        views: 0,
      }).save();

      draftGig = await new GigModel({
        sellerId: sellerA._id,
        title: 'Draft Analytics Gig',
        description: 'Description test text',
        category: 'Programming',
        basicPackage: { name: 'Basic', price: 1000, deliveryDays: 1, revisions: '3' },
        status: GigStatus.DRAFT,
        views: 0,
      }).save();
    });

    it('should increment view count when retrieving an active gig detail page', async () => {
      // Fetch once
      await request(app.getHttpServer())
        .get(`/api/freelance/gigs/${activeGig._id.toString()}`)
        .expect(200);

      let dbGig = await GigModel.findById(activeGig._id);
      expect(dbGig.views).toBe(1);

      // Fetch twice
      await request(app.getHttpServer())
        .get(`/api/freelance/gigs/${activeGig._id.toString()}`)
        .expect(200);

      dbGig = await GigModel.findById(activeGig._id);
      expect(dbGig.views).toBe(2);
    });

    it('should not increment view count when retrieving non-active (draft) gig details', async () => {
      await request(app.getHttpServer())
        .get(`/api/freelance/gigs/${draftGig._id.toString()}`)
        .expect(200);

      const dbGig = await GigModel.findById(draftGig._id);
      expect(dbGig.views).toBe(0);
    });
  });
});
