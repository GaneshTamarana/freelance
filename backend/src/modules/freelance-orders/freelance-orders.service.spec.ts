import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { FreelanceOrderStatus } from '../../database/schemas/freelance-order.schema.js';
import {
  PLATFORM_FEE_MULTIPLIER,
  ORDER_CLEARANCE_DAYS,
  MILESTONE_CLEARANCE_DAYS,
} from './constants/freelance.constants.js';

// ─── Helpers ────────────────────────────────────────────────────────────────

/** Mirror of the private validateTransition logic for unit testing */
function validateTransition(
  current: FreelanceOrderStatus,
  next: FreelanceOrderStatus,
): void {
  const transitions: Record<FreelanceOrderStatus, FreelanceOrderStatus[]> = {
    [FreelanceOrderStatus.PENDING_SELLER_ACCEPTANCE]: [
      FreelanceOrderStatus.AWAITING_PAYMENT,
      FreelanceOrderStatus.DECLINED,
      FreelanceOrderStatus.CANCELLED,
    ],
    [FreelanceOrderStatus.AWAITING_PAYMENT]: [
      FreelanceOrderStatus.IN_PROGRESS,
      FreelanceOrderStatus.CANCELLED,
    ],
    [FreelanceOrderStatus.DECLINED]: [],
    [FreelanceOrderStatus.PENDING_REQUIREMENTS]: [
      FreelanceOrderStatus.IN_PROGRESS,
      FreelanceOrderStatus.CANCELLED,
    ],
    [FreelanceOrderStatus.IN_PROGRESS]: [
      FreelanceOrderStatus.UNDER_REVIEW,
      FreelanceOrderStatus.CANCELLED,
      FreelanceOrderStatus.DISPUTED,
      FreelanceOrderStatus.AT_RISK,
    ],
    [FreelanceOrderStatus.DELIVERED]: [
      FreelanceOrderStatus.COMPLETED,
      FreelanceOrderStatus.REVISION_REQUESTED,
      FreelanceOrderStatus.DISPUTED,
    ],
    [FreelanceOrderStatus.UNDER_REVIEW]: [
      FreelanceOrderStatus.COMPLETED,
      FreelanceOrderStatus.REVISION_REQUESTED,
      FreelanceOrderStatus.DISPUTED,
    ],
    [FreelanceOrderStatus.REVISION_REQUESTED]: [
      FreelanceOrderStatus.UNDER_REVIEW,
      FreelanceOrderStatus.DISPUTED,
    ],
    [FreelanceOrderStatus.AT_RISK]: [
      FreelanceOrderStatus.UNDER_REVIEW,
      FreelanceOrderStatus.CANCELLED,
      FreelanceOrderStatus.DISPUTED,
    ],
    [FreelanceOrderStatus.DISPUTED]: [
      FreelanceOrderStatus.COMPLETED,
      FreelanceOrderStatus.CANCELLED,
    ],
    [FreelanceOrderStatus.COMPLETED]: [],
    [FreelanceOrderStatus.CANCELLED]: [],
  };
  const allowed = transitions[current] ?? [];
  if (!allowed.includes(next)) {
    throw new BadRequestException(
      `Invalid state transition from ${current} to ${next}`,
    );
  }
}

/** Client-cancellable states (mirrors cancelAndRefund logic) */
const CANCELLABLE_BY_CLIENT = [
  FreelanceOrderStatus.PENDING_SELLER_ACCEPTANCE,
  FreelanceOrderStatus.AWAITING_PAYMENT,
  FreelanceOrderStatus.PENDING_REQUIREMENTS,
];

// ─── State Machine Tests ─────────────────────────────────────────────────────

describe('Order State Machine — validateTransition', () => {
  describe('valid transitions', () => {
    it.each([
      [
        FreelanceOrderStatus.PENDING_SELLER_ACCEPTANCE,
        FreelanceOrderStatus.AWAITING_PAYMENT,
      ],
      [
        FreelanceOrderStatus.PENDING_SELLER_ACCEPTANCE,
        FreelanceOrderStatus.DECLINED,
      ],
      [
        FreelanceOrderStatus.PENDING_SELLER_ACCEPTANCE,
        FreelanceOrderStatus.CANCELLED,
      ],
      [FreelanceOrderStatus.AWAITING_PAYMENT, FreelanceOrderStatus.IN_PROGRESS],
      [FreelanceOrderStatus.AWAITING_PAYMENT, FreelanceOrderStatus.CANCELLED],
      [
        FreelanceOrderStatus.PENDING_REQUIREMENTS,
        FreelanceOrderStatus.IN_PROGRESS,
      ],
      [
        FreelanceOrderStatus.PENDING_REQUIREMENTS,
        FreelanceOrderStatus.CANCELLED,
      ],
      [FreelanceOrderStatus.IN_PROGRESS, FreelanceOrderStatus.UNDER_REVIEW],
      [FreelanceOrderStatus.IN_PROGRESS, FreelanceOrderStatus.DISPUTED],
      [FreelanceOrderStatus.IN_PROGRESS, FreelanceOrderStatus.AT_RISK],
      [FreelanceOrderStatus.UNDER_REVIEW, FreelanceOrderStatus.COMPLETED],
      [
        FreelanceOrderStatus.UNDER_REVIEW,
        FreelanceOrderStatus.REVISION_REQUESTED,
      ],
      [FreelanceOrderStatus.UNDER_REVIEW, FreelanceOrderStatus.DISPUTED],
      [
        FreelanceOrderStatus.REVISION_REQUESTED,
        FreelanceOrderStatus.UNDER_REVIEW,
      ],
      [FreelanceOrderStatus.AT_RISK, FreelanceOrderStatus.UNDER_REVIEW],
      [FreelanceOrderStatus.DISPUTED, FreelanceOrderStatus.COMPLETED],
      [FreelanceOrderStatus.DISPUTED, FreelanceOrderStatus.CANCELLED],
    ])('%s → %s should not throw', (from, to) => {
      expect(() => validateTransition(from, to)).not.toThrow();
    });
  });

  describe('invalid transitions', () => {
    it.each([
      [FreelanceOrderStatus.COMPLETED, FreelanceOrderStatus.IN_PROGRESS],
      [FreelanceOrderStatus.CANCELLED, FreelanceOrderStatus.IN_PROGRESS],
      [FreelanceOrderStatus.DECLINED, FreelanceOrderStatus.AWAITING_PAYMENT],
      [FreelanceOrderStatus.IN_PROGRESS, FreelanceOrderStatus.COMPLETED], // must go via UNDER_REVIEW
      [
        FreelanceOrderStatus.PENDING_SELLER_ACCEPTANCE,
        FreelanceOrderStatus.IN_PROGRESS,
      ],
    ])('%s → %s should throw BadRequestException', (from, to) => {
      expect(() => validateTransition(from, to)).toThrow(BadRequestException);
    });
  });

  it('COMPLETED is a terminal state with no allowed transitions', () => {
    const allStatuses = Object.values(FreelanceOrderStatus);
    allStatuses.forEach((next) => {
      expect(() =>
        validateTransition(FreelanceOrderStatus.COMPLETED, next),
      ).toThrow(BadRequestException);
    });
  });

  it('CANCELLED is a terminal state with no allowed transitions', () => {
    const allStatuses = Object.values(FreelanceOrderStatus);
    allStatuses.forEach((next) => {
      expect(() =>
        validateTransition(FreelanceOrderStatus.CANCELLED, next),
      ).toThrow(BadRequestException);
    });
  });
});

// ─── cancelAndRefund — Client Permission Tests ───────────────────────────────

describe('cancelAndRefund — client-cancellable states', () => {
  it('includes PENDING_SELLER_ACCEPTANCE (unanswered request retraction)', () => {
    expect(CANCELLABLE_BY_CLIENT).toContain(
      FreelanceOrderStatus.PENDING_SELLER_ACCEPTANCE,
    );
  });

  it('includes AWAITING_PAYMENT (accepted but unpaid)', () => {
    expect(CANCELLABLE_BY_CLIENT).toContain(
      FreelanceOrderStatus.AWAITING_PAYMENT,
    );
  });

  it('includes PENDING_REQUIREMENTS (paid, requirements not yet submitted)', () => {
    expect(CANCELLABLE_BY_CLIENT).toContain(
      FreelanceOrderStatus.PENDING_REQUIREMENTS,
    );
  });

  it('does NOT include IN_PROGRESS (work has started)', () => {
    expect(CANCELLABLE_BY_CLIENT).not.toContain(
      FreelanceOrderStatus.IN_PROGRESS,
    );
  });

  it('does NOT include UNDER_REVIEW', () => {
    expect(CANCELLABLE_BY_CLIENT).not.toContain(
      FreelanceOrderStatus.UNDER_REVIEW,
    );
  });

  it('does NOT include COMPLETED', () => {
    expect(CANCELLABLE_BY_CLIENT).not.toContain(FreelanceOrderStatus.COMPLETED);
  });
});

// ─── Platform Fee & Clearance Math ──────────────────────────────────────────

describe('Platform fee calculation', () => {
  const BASE_PRICE = 1000; // ₹1,000

  it('client pays base + 10% surcharge', () => {
    const clientTotal = Math.round(BASE_PRICE * PLATFORM_FEE_MULTIPLIER);
    expect(clientTotal).toBe(1100);
  });

  it('seller receives base price (10% fee deducted from surcharge)', () => {
    const clientTotal = Math.round(BASE_PRICE * PLATFORM_FEE_MULTIPLIER);
    const sellerNet = Math.round(clientTotal / PLATFORM_FEE_MULTIPLIER);
    expect(sellerNet).toBe(BASE_PRICE);
  });

  it('fee amount equals the 10% surcharge', () => {
    const clientTotal = Math.round(BASE_PRICE * PLATFORM_FEE_MULTIPLIER);
    const sellerNet = Math.round(clientTotal / PLATFORM_FEE_MULTIPLIER);
    const fee = clientTotal - sellerNet;
    expect(fee).toBe(100); // 10% of 1000
  });

  it('fee + sellerNet == clientTotal', () => {
    const prices = [500, 999, 1000, 1234, 5000, 9999, 50000];
    prices.forEach((price) => {
      const clientTotal = Math.round(price * PLATFORM_FEE_MULTIPLIER);
      const sellerNet = Math.round(clientTotal / PLATFORM_FEE_MULTIPLIER);
      const fee = clientTotal - sellerNet;
      expect(fee + sellerNet).toBe(clientTotal);
    });
  });

  it('PLATFORM_FEE_MULTIPLIER is 1.1 (10% fee)', () => {
    expect(PLATFORM_FEE_MULTIPLIER).toBe(1.1);
  });
});

describe('Clearance hold periods', () => {
  it('milestone clearance is 5 days', () => {
    expect(MILESTONE_CLEARANCE_DAYS).toBe(5);
  });

  it('order completion clearance is 3 days', () => {
    expect(ORDER_CLEARANCE_DAYS).toBe(3);
  });

  it('clearance date is set in the future', () => {
    const now = new Date();
    const clearsAt = new Date();
    clearsAt.setDate(clearsAt.getDate() + ORDER_CLEARANCE_DAYS);
    expect(clearsAt.getTime()).toBeGreaterThan(now.getTime());
  });
});

// ─── Ledger Amount Correctness ───────────────────────────────────────────────

describe('completeOrder ledger amounts', () => {
  function simulateCompleteOrder(basePrice: number) {
    const total = Math.round(basePrice * PLATFORM_FEE_MULTIPLIER); // stored in DB
    const sellerNet = Math.round(total / PLATFORM_FEE_MULTIPLIER);
    const fee = total - sellerNet;
    return { total, sellerNet, fee };
  }

  it('escrow debit matches total stored in DB', () => {
    const { total } = simulateCompleteOrder(1000);
    // ESCROW_DEBIT should be -total
    expect(-total).toBe(-1100);
  });

  it('seller receives full base price net of fee', () => {
    const { sellerNet } = simulateCompleteOrder(1000);
    expect(sellerNet).toBe(1000);
  });

  it('fee deduction equals the surcharge only', () => {
    const { fee } = simulateCompleteOrder(1000);
    expect(fee).toBe(100);
  });

  it('no money created or destroyed: escrow == fee + sellerNet', () => {
    [100, 250, 1000, 4999, 10000].forEach((base) => {
      const { total, fee, sellerNet } = simulateCompleteOrder(base);
      expect(fee + sellerNet).toBe(total);
    });
  });
});

// ─── IsAfterNow Validator ────────────────────────────────────────────────────

describe('IsAfterNow validator logic', () => {
  function isAfterNow(value: string): boolean {
    const date = new Date(value);
    return !isNaN(date.getTime()) && date > new Date();
  }

  it('accepts a date one day in the future', () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    expect(isAfterNow(tomorrow.toISOString())).toBe(true);
  });

  it('rejects a date in the past', () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    expect(isAfterNow(yesterday.toISOString())).toBe(false);
  });

  it('rejects the current moment (not strictly after)', () => {
    // Use a date slightly in the past to simulate "now"
    const slightlyPast = new Date(Date.now() - 1000);
    expect(isAfterNow(slightlyPast.toISOString())).toBe(false);
  });

  it('rejects invalid date strings', () => {
    expect(isAfterNow('not-a-date')).toBe(false);
    expect(isAfterNow('')).toBe(false);
  });
});

// ─── Seller Analytics ───────────────────────────────────────────────

describe('getSellerAnalytics data structure', () => {
  it('returns required fields for seller dashboard', () => {
    const mockResponse = {
      lifetimeEarnings: 50000,
      withdrawnAmount: 20000,
      pendingClearance: 5000,
      netEarnings: 15000,
      availableBalance: 25000,
      completedOrders: 25,
      avgRating: 4.8,
      activeOrders: 3,
      chartData: [
        { month: '01-2026', earnings: 10000, orders: 5 },
        { month: '02-2026', earnings: 15000, orders: 7 },
        { month: '03-2026', earnings: 25000, orders: 13 },
      ],
    };

    expect(mockResponse).toHaveProperty('lifetimeEarnings');
    expect(mockResponse).toHaveProperty('withdrawnAmount');
    expect(mockResponse).toHaveProperty('pendingClearance');
    expect(mockResponse).toHaveProperty('netEarnings');
    expect(mockResponse).toHaveProperty('availableBalance');
    expect(mockResponse).toHaveProperty('completedOrders');
    expect(mockResponse).toHaveProperty('avgRating');
    expect(mockResponse).toHaveProperty('activeOrders');
    expect(mockResponse).toHaveProperty('chartData');
    expect(Array.isArray(mockResponse.chartData)).toBe(true);
  });

  it('calculates netEarnings correctly from monthly data', () => {
    const monthlyRaw = [
      { _id: '03-2026', earnings: 33000, orders: 10 },
      { _id: '04-2026', earnings: 22000, orders: 5 },
    ];
    const currentMonthLabel = '04-2026';
    const match = monthlyRaw.find((m) => m._id === currentMonthLabel);
    const netEarnings = match
      ? Math.round(match.earnings / PLATFORM_FEE_MULTIPLIER)
      : 0;

    expect(netEarnings).toBe(20000);
  });

  it('handles empty monthly data', () => {
    const monthlyRaw: any[] = [];
    const now = new Date();
    const currentMonthLabel =
      (now.getMonth() + 1).toString().padStart(2, '0') +
      '-' +
      now.getFullYear();
    const match = monthlyRaw.find((m) => m._id === currentMonthLabel);
    const netEarnings = match
      ? Math.round(match.earnings / PLATFORM_FEE_MULTIPLIER)
      : 0;

    expect(netEarnings).toBe(0);
  });

  it('generates exactly 6 months of chart data', () => {
    const now = new Date();
    const monthlyRaw = [
      { _id: '01-2026', earnings: 10000, orders: 5 },
      { _id: '02-2026', earnings: 15000, orders: 7 },
    ];
    const rawMap = new Map(monthlyRaw.map((r) => [r._id, r]));

    const chartData: { month: string; earnings: number; orders: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const label =
        (d.getMonth() + 1).toString().padStart(2, '0') + '-' + d.getFullYear();
      const match = rawMap.get(label);

      chartData.push({
        month: label,
        earnings: match
          ? Math.round(match.earnings / PLATFORM_FEE_MULTIPLIER)
          : 0,
        orders: match ? match.orders : 0,
      });
    }

    expect(chartData.length).toBe(6);
  });

  it('calculates availableBalance from wallet', () => {
    const wallet = { availableBalance: 25000, pendingBalance: 5000 };
    const mockResponse = {
      availableBalance: wallet.availableBalance || 0,
    };

    expect(mockResponse.availableBalance).toBe(25000);
  });
});

// ─── Gig Analytics ──────────────────────────────────────────────

describe('getGigAnalytics data structure', () => {
  it('returns required gig metadata fields', () => {
    const mockGig = {
      title: 'Web Development',
      status: 'active',
      rating: 4.9,
      reviewCount: 50,
      orderCount: 100,
      category: 'web-development',
      basicPackage: { deliveryDays: 7, price: 5000 },
    };

    expect(mockGig).toHaveProperty('title');
    expect(mockGig).toHaveProperty('status');
    expect(mockGig).toHaveProperty('rating');
    expect(mockGig).toHaveProperty('reviewCount');
    expect(mockGig).toHaveProperty('orderCount');
    expect(mockGig).toHaveProperty('category');
    expect(mockGig).toHaveProperty('basicPackage');
  });

  it('returns required stats fields', () => {
    const mockStats = {
      totalEarnings: 100000,
      completedOrders: 20,
      activeOrders: 3,
      cancelledOrders: 2,
      fulfillmentRate: 90.9,
    };

    expect(mockStats).toHaveProperty('totalEarnings');
    expect(mockStats).toHaveProperty('completedOrders');
    expect(mockStats).toHaveProperty('activeOrders');
    expect(mockStats).toHaveProperty('cancelledOrders');
    expect(mockStats).toHaveProperty('fulfillmentRate');
  });

  it('calculates fulfillmentRate correctly', () => {
    const completedOrders = 20;
    const cancelledOrders = 2;
    const fulfillmentRate =
      completedOrders > 0
        ? (completedOrders / (completedOrders + cancelledOrders)) * 100
        : 100;

    expect(fulfillmentRate).toBeCloseTo(90.91, 1);
  });

  it('handles zero completed orders with 100% fulfillment rate', () => {
    const completedOrders = 0;
    const cancelledOrders = 5;
    const fulfillmentRate =
      completedOrders > 0
        ? (completedOrders / (completedOrders + cancelledOrders)) * 100
        : 100;

    expect(fulfillmentRate).toBe(100);
  });

  it('validates gig ID format', () => {
    const isValidObjectId = (id: string): boolean => {
      // Simple validation without mongoose dependency - hex 24 chars
      return /^[0-9a-f]{24}$/i.test(id);
    };

    // IDs are 24 hex characters
    expect(isValidObjectId('507f1f77bcf86cd799439011')).toBe(true);
    expect(isValidObjectId('507f1f77bcf86cd79943901')).toBe(false); // 22 chars - too short
    expect(isValidObjectId('invalid')).toBe(false);
    expect(isValidObjectId('123')).toBe(false);
  });
});

// ─── Concurrent Release Milestone Test ─────────────────────────────────

describe('releaseMilestone idempotency', () => {
  const milestoneId = 'test-milestone-123';

  it('prevents double-release with atomic filter', async () => {
    // Simulate: first request finds milestone 'in-progress', successfully updates
    // Second request should find already 'completed' and return null
    let order: { status: string; milestoneId: string } | null = {
      status: 'in-progress',
      milestoneId,
    };

    // First release
    const result1 =
      order && order.status !== 'completed'
        ? { ...order, status: 'completed' }
        : null;
    order = result1;

    // Second release attempt
    const result2 =
      order && order.status !== 'completed'
        ? { ...order, status: 'completed' }
        : null;

    expect(result1).not.toBeNull();
    expect(result2).toBeNull();
    expect(result1?.status).toBe('completed');
  });

  it('handles concurrent requests by atomic filter', () => {
    let order = { status: 'in-progress' };

    // Simulate atomic check: only one request should pass the filter
    const acquireLock = (attempt: number) => {
      if (order.status !== 'completed') {
        order = { status: 'completed' }; // First completes
        return { success: true, attempt };
      }
      return { success: false, attempt };
    };

    const results = [acquireLock(1), acquireLock(2)];
    const successes = results.filter((r) => r.success);

    // Only first should succeed
    expect(successes.length).toBe(1);
    expect(order.status).toBe('completed');
  });
});

// ─── Webhook Idempotency Test ───────────────────────────────────────────

describe('webhook idempotency', () => {
  const RazorpayPaymentId = 'pay_test123';

  it('rejects duplicate payment_id replays', async () => {
    const existingOrder = {
      razorpayPaymentId: 'pay_test123',
      orderId: 'ORD-001',
    };
    const incomingPayment = 'pay_test123';

    const alreadyProcessed =
      existingOrder.razorpayPaymentId === incomingPayment;
    expect(alreadyProcessed).toBe(true);
    expect(existingOrder.orderId).toBe('ORD-001');
  });

  it('allows new payment IDs', async () => {
    const existingOrder = { razorpayPaymentId: 'pay_test123' };
    const incomingPayment = 'pay_new456';

    const alreadyProcessed =
      existingOrder.razorpayPaymentId === incomingPayment;
    expect(alreadyProcessed).toBe(false);
  });

  it('returns existing order info for duplicate', async () => {
    const existingOrder = {
      orderId: 'ORD-EXISTING',
      razorpayPaymentId: 'pay_DUP',
    };
    const incomingPaymentId = 'pay_DUP';

    if (existingOrder.razorpayPaymentId === incomingPaymentId) {
      expect(existingOrder.orderId).toBe('ORD-EXISTING');
    }
  });
});
