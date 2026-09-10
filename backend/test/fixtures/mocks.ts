import { jest } from '@jest/globals';

// Razorpay mock
export const mockRazorpayInstance = {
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
};

// Cloudinary mock
export const mockCloudinary = {
  v2: {
    config: jest.fn(),
    uploader: {
      upload: jest.fn().mockResolvedValue({
        secure_url: 'https://res.cloudinary.com/demo/image/upload/sample.jpg',
        public_id: 'sample',
        resource_type: 'image',
        format: 'jpg',
        bytes: 12345,
      }),
      destroy: jest.fn().mockResolvedValue({ result: 'ok' }),
    },
  },
  uploadImage: jest.fn().mockResolvedValue({
    secure_url: 'https://res.cloudinary.com/demo/image/upload/avatar.jpg',
  }),
  uploadFile: jest.fn().mockResolvedValue({
    secure_url: 'https://res.cloudinary.com/demo/image/upload/file.jpg',
  }),
};


// Nodemailer mock
export const mockTransporter = {
  sendMail: jest.fn().mockResolvedValue({
    messageId: 'mock-message-id',
    accepted: ['test@example.com'],
  }),
};

// Firebase Admin (FCM) mock
export const mockFirebaseAdmin = {
  messaging: () => ({
    send: jest.fn().mockResolvedValue('mock-fcm-message-id'),
    sendEachForMulticast: jest.fn().mockResolvedValue({
      successCount: 1,
      failureCount: 0,
      responses: [{ success: true, messageId: 'mock-fcm-message-id' }],
    }),
  }),
};
