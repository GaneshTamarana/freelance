import { NestFastifyApplication } from '@nestjs/platform-fastify';
import request from 'supertest';
import mongoose from 'mongoose';
import {
  bootstrapTestApp,
  cleanDatabase,
  closeDatabaseConnection,
} from '../setup.js';
import {
  createUserProperties,
  createProjectProperties,
} from '../fixtures/factories.js';
import {
  jest,
  describe,
  beforeAll,
  afterAll,
  beforeEach,
  it,
  expect,
} from '@jest/globals';

describe('Freelance Marketplace Module (e2e)', () => {
  let app: NestFastifyApplication;
  let client: any;
  let freelancer: any;
  let project: any;

  beforeAll(async () => {
    app = await bootstrapTestApp();
  });

  afterAll(async () => {
    await closeDatabaseConnection();
    await app.close();
  });

  beforeEach(async () => {
    await cleanDatabase();

    const UserModel = mongoose.connection.model('User');
    const ProjectModel = mongoose.connection.model('FreelanceProject');

    client = await new UserModel(
      createUserProperties({
        email: 'client@example.com',
        roles: ['EMPLOYER'],
      }),
    ).save();
    freelancer = await new UserModel(
      createUserProperties({
        email: 'freelancer@example.com',
        roles: ['FREELANCER'],
      }),
    ).save();
    project = await new ProjectModel(
      createProjectProperties(client._id.toString()),
    ).save();
  });

  describe('Project Lifecycle', () => {
    it('should submit proposal, accept it, award project, and release payment milestones', async () => {
      const ProposalModel = mongoose.connection.model('Proposal');
      const OrderModel = mongoose.connection.model('FreelanceOrder');

      // 1. Submit proposal
      const proposal = await new ProposalModel({
        projectId: project._id,
        freelancerId: freelancer._id,
        bidAmount: 8000,
        coverLetter: 'I will build the API cleanly using NestJS.',
        durationDays: 10,
        milestones: [
          { title: 'API scaffolding', amount: 3000 },
          { title: 'Endpoints completion', amount: 5000 },
        ],
      }).save();

      expect(proposal.bidAmount).toBe(8000);

      // 2. Award project and accept proposal
      await mongoose.connection
        .model('FreelanceProject')
        .findByIdAndUpdate(project._id, {
          status: 'awarded',
          awardedFreelancerId: freelancer._id,
        });

      // 3. Create Freelance Order with Milestones
      const order = await new OrderModel({
        projectId: project._id,
        clientId: client._id,
        freelancerId: freelancer._id,
        totalAmount: 8000,
        status: 'active',
        milestones: [
          { title: 'API scaffolding', amount: 3000, status: 'funded' },
          { title: 'Endpoints completion', amount: 5000, status: 'pending' },
        ],
      }).save();

      expect(order.milestones[0].status).toBe('funded');

      // 4. Release payment milestone
      await OrderModel.updateOne(
        { _id: order._id, 'milestones.title': 'API scaffolding' },
        { $set: { 'milestones.$.status': 'released' } },
      );

      const updatedOrder = await OrderModel.findById(order._id);
      expect(updatedOrder?.milestones[0].status).toBe('released');
    });

    it('should successfully raise a dispute on a project milestone', async () => {
      const DisputeModel = mongoose.connection.model('FreelanceDispute');
      const dispute = await new DisputeModel({
        projectId: project._id,
        initiatorId: client._id,
        reason: 'Freelancer delivered incomplete work.',
        description: 'The API is missing half of the requested CRUD endpoints.',
        status: 'open',
      }).save();

      expect(dispute.status).toBe('open');
      expect(dispute.reason).toContain('incomplete work');
    });
  });

  describe('Proposal Submission Validation via API', () => {
    let freelancerToken: string;

    beforeEach(async () => {
      // Create onboarding profile for freelancer so FreelancerGuard passes
      const FreelancerProfileModel = mongoose.connection.model('FreelancerProfile');
      await new FreelancerProfileModel({
        userId: freelancer._id,
        onboarding: { profileComplete: true },
      }).save();

      // Log in freelancer
      const loginRes = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: 'freelancer@example.com', password: 'Password123!' })
        .expect(201);
      
      freelancerToken = loginRes.body.data.access_token;
    });

    it('should successfully submit proposal with correct milestones validation', async () => {
      const payload = {
        projectId: project._id.toString(),
        coverLetter: 'I will write excellent tests.',
        bidAmount: 10000,
        estimatedDays: 5,
        milestones: [
          { title: 'Milestone 1', amount: 4000, durationDays: 2 },
          { title: 'Milestone 2', amount: 6000, durationDays: 3 },
        ],
      };

      const res = await request(app.getHttpServer())
        .post('/api/freelance/proposals')
        .set('Authorization', `Bearer ${freelancerToken}`)
        .send(payload)
        .expect(201);

      expect(res.body).toHaveProperty('projectId', project._id.toString());
      expect(res.body.milestones).toHaveLength(2);
      expect(res.body.milestones[0]).toHaveProperty('durationDays', 2);
    });

    it('should reject proposal submission if milestone durationDays is not a number', async () => {
      const payload = {
        projectId: project._id.toString(),
        coverLetter: 'Invalid milestone durationDays shape.',
        bidAmount: 10000,
        estimatedDays: 5,
        milestones: [
          { title: 'Milestone 1', amount: 5000, duration: '2 days' }, // invalid field + type
        ] as any,
      };

      await request(app.getHttpServer())
        .post('/api/freelance/proposals')
        .set('Authorization', `Bearer ${freelancerToken}`)
        .send(payload)
        .expect(400);
    });

    it('should reject proposal submission if milestone amount is less than 1', async () => {
      const payload = {
        projectId: project._id.toString(),
        coverLetter: 'Invalid milestone amount.',
        bidAmount: 10000,
        estimatedDays: 5,
        milestones: [
          { title: 'Milestone 1', amount: 0, durationDays: 2 }, // invalid amount (0)
        ],
      };

      await request(app.getHttpServer())
        .post('/api/freelance/proposals')
        .set('Authorization', `Bearer ${freelancerToken}`)
        .send(payload)
        .expect(400);
    });

    it('should reject proposal submission if the sum of milestone amounts does not equal bidAmount', async () => {
      const payload = {
        projectId: project._id.toString(),
        coverLetter: 'Mismatched milestone amounts sum.',
        bidAmount: 10000,
        estimatedDays: 5,
        milestones: [
          { title: 'Milestone 1', amount: 4000, durationDays: 2 },
          { title: 'Milestone 2', amount: 5000, durationDays: 3 }, // Sum is 9000 !== 10000
        ],
      };

      await request(app.getHttpServer())
        .post('/api/freelance/proposals')
        .set('Authorization', `Bearer ${freelancerToken}`)
        .send(payload)
        .expect(400);
    });

    it('should allow submitting a new proposal if the previous proposal on the project was withdrawn', async () => {
      const payload = {
        projectId: project._id.toString(),
        coverLetter: 'First proposal',
        bidAmount: 10000,
        estimatedDays: 5,
        milestones: [],
      };

      const res = await request(app.getHttpServer())
        .post('/api/freelance/proposals')
        .set('Authorization', `Bearer ${freelancerToken}`)
        .send(payload)
        .expect(201);

      const proposalId = res.body._id;

      await request(app.getHttpServer())
        .post('/api/freelance/proposals')
        .set('Authorization', `Bearer ${freelancerToken}`)
        .send(payload)
        .expect(409);

      await request(app.getHttpServer())
        .patch(`/api/freelance/proposals/${proposalId}/withdraw`)
        .set('Authorization', `Bearer ${freelancerToken}`)
        .expect(200);

      await request(app.getHttpServer())
        .post('/api/freelance/proposals')
        .set('Authorization', `Bearer ${freelancerToken}`)
        .send({
          ...payload,
          coverLetter: 'Second proposal after withdrawal',
        })
        .expect(201);
    });
  });
});
