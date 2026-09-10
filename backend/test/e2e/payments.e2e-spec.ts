import { NestFastifyApplication } from '@nestjs/platform-fastify';
import request from 'supertest';
import mongoose from 'mongoose';
import crypto from 'crypto';
import {
  bootstrapTestApp,
  cleanDatabase,
  closeDatabaseConnection,
} from '../setup.js';
import {
  createUserProperties,
  createOrderProperties,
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

describe('Payments & Razorpay Integration Module (e2e)', () => {
  let app: NestFastifyApplication;
  let user: any;
  let order: any;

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
    const OrderModel = mongoose.connection.model('Order');

    // Create seed data
    user = await new UserModel(
      createUserProperties({
        email: 'client@example.com',
        roles: ['CLIENT'],
      }),
    ).save();
    order = await new OrderModel(
      createOrderProperties(user._id.toString()),
    ).save();
  });

  describe('POST /api/payments/checkout-session', () => {
    it('should create a Razorpay checkout session for a pending order', async () => {
      // Mock validation token headers if required
      const response = await request(app.getHttpServer())
        .post('/api/payments/checkout-session')
        .send({
          orderId: order._id.toString(),
          userId: user._id.toString(),
          billingDetails: {
            phone: '9876543210',
            city: 'Bangalore',
            state: 'Karnataka',
            pinCode: '560001',
          },
        })
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body).toHaveProperty('order_id', order._id.toString());
      expect(response.body).toHaveProperty('amount');
    });
  });

  describe('POST /api/payments/verify', () => {
    it('should verify payment signature and mark order as PAID', async () => {
      const paymentId = 'pay_mock123';
      const rzpOrderId = 'order_mock123';

      const webhookSecret = 'test-razorpay-secret';
      process.env.RAZORPAY_KEY_SECRET = webhookSecret;

      const signature = crypto
        .createHmac('sha256', webhookSecret)
        .update(`${rzpOrderId}|${paymentId}`)
        .digest('hex');

      await request(app.getHttpServer())
        .post('/api/payments/verify')
        .send({
          paymentId,
          orderId: order._id.toString(),
          rzpOrderId,
          signature,
        })
        .expect(201);

      // Verify DB status
      const OrderModel = mongoose.connection.model('Order');
      const updatedOrder = await OrderModel.findById(order._id);
      expect(updatedOrder?.status).toBe('PAID');
    });
  });

  describe('POST /api/payments/webhook', () => {
    it('should handle order.paid webhook and mark order as PAID', async () => {
      const webhookSecret = 'webhook_secret_123';
      process.env.RAZORPAY_WEBHOOK_SECRET = webhookSecret;

      const payload = {
        id: 'evt_mock123',
        event: 'order.paid',
        payload: {
          payment: {
            entity: {
              id: 'pay_webhook123',
              amount: 199900,
              notes: {
                orderId: order._id.toString(),
                userId: user._id.toString(),
              },
            },
          },
        },
      };

      const payloadBuffer = Buffer.from(JSON.stringify(payload));
      const signature = crypto
        .createHmac('sha256', webhookSecret)
        .update(payloadBuffer)
        .digest('hex');

      await request(app.getHttpServer())
        .post('/api/payments/webhook')
        .set('x-razorpay-signature', signature)
        .send(payloadBuffer)
        .expect(201);

      const OrderModel = mongoose.connection.model('Order');
      const updatedOrder = await OrderModel.findById(order._id);
      expect(updatedOrder?.status).toBe('PAID');
    });
  });
});
