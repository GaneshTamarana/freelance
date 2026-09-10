import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import { blindIndex, encrypt } from '../../src/shared/utils/encryption.util.js';

/**
 * Creates a valid set of User model properties.
 */
export function createUserProperties(overrides: any = {}) {
  const { email: rawEmail, password: rawPassword, ...restOverrides } = overrides;
  const email =
    rawEmail ||
    `user_${Math.random().toString(36).substring(2, 11)}@example.com`;
  const plainPassword = rawPassword || 'Password123!';
  const hashedPassword = bcrypt.hashSync(plainPassword, 10);

  return {
    firstName: overrides.firstName || 'John',
    lastName: overrides.lastName || 'Doe',
    username:
      overrides.username ||
      `john_doe_${Math.random().toString(36).substring(2, 6)}`,
    email: encrypt(email),
    emailHash: blindIndex(email),
    password: hashedPassword,
    roles: overrides.roles || ['STUDENT'],
    isActive: overrides.isActive !== undefined ? overrides.isActive : true,
    ...restOverrides,
  };
}

/**
 * Creates a valid set of FreelanceProject model properties.
 */
export function createProjectProperties(clientId: string, overrides: any = {}) {
  return {
    clientId: new mongoose.Types.ObjectId(clientId),
    title: overrides.title || 'Build NestJS REST API with MongoDB',
    description:
      overrides.description ||
      'We need a robust backend API developed with NestJS and MongoDB. Must include JWT authentication.',
    category: overrides.category || 'Development',
    skillsRequired: overrides.skillsRequired || [
      'NestJS',
      'MongoDB',
      'TypeScript',
    ],
    budgetMin: overrides.budgetMin || 5000,
    budgetMax: overrides.budgetMax || 15000,
    budgetType: overrides.budgetType || 'fixed',
    durationDays: overrides.durationDays || 14,
    status: overrides.status || 'open',
    experienceLevel: overrides.experienceLevel || 'Intermediate',
    isRemote: overrides.isRemote !== undefined ? overrides.isRemote : true,
    ...overrides,
  };
}

/**
 * Creates a valid set of Gig model properties.
 */
export function createGigProperties(sellerId: string, overrides: any = {}) {
  return {
    sellerId: new mongoose.Types.ObjectId(sellerId),
    title: overrides.title || 'I will build a responsive Next.js application',
    description:
      overrides.description ||
      'I am a senior frontend engineer with 5 years of experience in React and Next.js.',
    category: overrides.category || 'Programming',
    packages: overrides.packages || [
      {
        name: 'Basic',
        description: 'Single page portfolio website',
        price: 3000,
        deliveryDays: 3,
      },
    ],
    status: overrides.status || 'active',
    ...overrides,
  };
}

/**
 * Creates a valid set of Order/Payment model properties.
 */
export function createOrderProperties(
  userId: string,
  overrides: any = {},
) {
  return {
    userId: new mongoose.Types.ObjectId(userId),
    items: overrides.items || [
      {
        price: overrides.price || 1999,
        title: overrides.title || 'Freelance Milestone Escrow',
      },
    ],
    amount: overrides.amount || 1999,
    currency: overrides.currency || 'INR',
    status: overrides.status || 'PENDING',
    paymentId: overrides.paymentId || null,
    ...overrides,
  };
}
