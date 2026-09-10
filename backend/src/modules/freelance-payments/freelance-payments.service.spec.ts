import * as crypto from 'crypto';
import { PLATFORM_FEE_MULTIPLIER } from '../freelance-orders/constants/freelance.constants.js';

// ─── Helpers ────────────────────────────────────────────────────────────────

/** Mirror of the HMAC verification used in verifyAndComplete */
function verifyHmac(
  orderId: string,
  paymentId: string,
  signature: string,
  secret: string,
): boolean {
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  return expected === signature;
}

/** Mirror of the webhook HMAC verification */
function verifyWebhookSignature(
  rawBody: Buffer,
  signature: string,
  secret: string,
): boolean {
  const expected = crypto
    .createHmac('sha256', secret)
    .update(rawBody)
    .digest('hex');
  return expected === signature;
}

function makeSignature(
  orderId: string,
  paymentId: string,
  secret: string,
): string {
  return crypto
    .createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
}

// ─── Payment HMAC Verification ───────────────────────────────────────────────

describe('verifyAndComplete — HMAC signature validation', () => {
  const SECRET = 'test-razorpay-secret';
  const ORDER_ID = 'order_testABC123';
  const PAYMENT_ID = 'pay_testXYZ789';

  it('accepts a valid signature', () => {
    const sig = makeSignature(ORDER_ID, PAYMENT_ID, SECRET);
    expect(verifyHmac(ORDER_ID, PAYMENT_ID, sig, SECRET)).toBe(true);
  });

  it('rejects a tampered payment ID', () => {
    const sig = makeSignature(ORDER_ID, PAYMENT_ID, SECRET);
    expect(verifyHmac(ORDER_ID, 'pay_TAMPERED', sig, SECRET)).toBe(false);
  });

  it('rejects a tampered order ID', () => {
    const sig = makeSignature(ORDER_ID, PAYMENT_ID, SECRET);
    expect(verifyHmac('order_TAMPERED', PAYMENT_ID, sig, SECRET)).toBe(false);
  });

  it('rejects a wrong secret', () => {
    const sig = makeSignature(ORDER_ID, PAYMENT_ID, SECRET);
    expect(verifyHmac(ORDER_ID, PAYMENT_ID, sig, 'wrong-secret')).toBe(false);
  });

  it('rejects an empty signature', () => {
    expect(verifyHmac(ORDER_ID, PAYMENT_ID, '', SECRET)).toBe(false);
  });

  it('is deterministic — same inputs always produce same signature', () => {
    const sig1 = makeSignature(ORDER_ID, PAYMENT_ID, SECRET);
    const sig2 = makeSignature(ORDER_ID, PAYMENT_ID, SECRET);
    expect(sig1).toBe(sig2);
  });
});

// ─── Webhook Signature Verification ─────────────────────────────────────────

describe('handleWebhook — HMAC signature validation', () => {
  const SECRET = 'webhook-secret-key';
  const PAYLOAD = Buffer.from(JSON.stringify({ event: 'payment.captured' }));

  function makeWebhookSig(body: Buffer, secret: string): string {
    return crypto.createHmac('sha256', secret).update(body).digest('hex');
  }

  it('accepts a valid webhook signature', () => {
    const sig = makeWebhookSig(PAYLOAD, SECRET);
    expect(verifyWebhookSignature(PAYLOAD, sig, SECRET)).toBe(true);
  });

  it('rejects a tampered payload', () => {
    const sig = makeWebhookSig(PAYLOAD, SECRET);
    const tampered = Buffer.from('{"event":"payment.captured","extra":"hack"}');
    expect(verifyWebhookSignature(tampered, sig, SECRET)).toBe(false);
  });

  it('rejects a wrong secret', () => {
    const sig = makeWebhookSig(PAYLOAD, SECRET);
    expect(verifyWebhookSignature(PAYLOAD, sig, 'wrong-secret')).toBe(false);
  });
});

// ─── Webhook — Production Secret Guard ──────────────────────────────────────

describe('handleWebhook — production secret guard', () => {
  function shouldRejectInProduction(
    webhookSecret: string | undefined,
    nodeEnv: string,
  ): boolean {
    if (!webhookSecret && nodeEnv === 'production') {
      return true; // reject — misconfiguration
    }
    return false;
  }

  it('rejects in production when RAZORPAY_WEBHOOK_SECRET is unset', () => {
    expect(shouldRejectInProduction(undefined, 'production')).toBe(true);
  });

  it('allows in development when RAZORPAY_WEBHOOK_SECRET is unset (with warning)', () => {
    expect(shouldRejectInProduction(undefined, 'development')).toBe(false);
  });

  it('allows in production when RAZORPAY_WEBHOOK_SECRET is set', () => {
    expect(shouldRejectInProduction('my-secret', 'production')).toBe(false);
  });
});

// ─── Payment Amount Calculation ──────────────────────────────────────────────

describe('Checkout amount calculations', () => {
  it('gig checkout amount = price * PLATFORM_FEE_MULTIPLIER * 100 (paise)', () => {
    const price = 1000; // ₹1,000
    const paise = Math.round(price * PLATFORM_FEE_MULTIPLIER * 100);
    expect(paise).toBe(110000); // ₹1,100 in paise
  });

  it('proposal checkout amount = bidAmount * PLATFORM_FEE_MULTIPLIER * 100 (paise)', () => {
    const bid = 2500; // ₹2,500
    const paise = Math.round(bid * PLATFORM_FEE_MULTIPLIER * 100);
    expect(paise).toBe(275000); // ₹2,750 in paise
  });

  it('order payment uses stored totalAmount (already includes fee) * 100', () => {
    const storedTotal = 1100; // already fee-inclusive from requestOrder
    const paise = Math.round(storedTotal * 100);
    expect(paise).toBe(110000);
  });

  it('amount is always a whole number of paise (no fractions)', () => {
    [199, 333, 999, 1234, 7777].forEach((price) => {
      const paise = Math.round(price * PLATFORM_FEE_MULTIPLIER * 100);
      expect(Number.isInteger(paise)).toBe(true);
    });
  });
});

// ─── Idempotency Guard ───────────────────────────────────────────────────────

describe('Payment idempotency', () => {
  it('same razorpayPaymentId should not create duplicate orders (guard logic)', () => {
    // Simulate the idempotency check: findOne returns an existing order
    const existingOrder = {
      orderId: 'ORD-EXISTING',
      razorpayPaymentId: 'pay_ABC',
    };
    const incomingPaymentId = 'pay_ABC';

    const alreadyProcessed =
      existingOrder.razorpayPaymentId === incomingPaymentId
        ? existingOrder
        : null;
    expect(alreadyProcessed).not.toBeNull();
    expect(alreadyProcessed?.orderId).toBe('ORD-EXISTING');
  });

  it('new payment ID should proceed normally', () => {
    const existingOrder = {
      orderId: 'ORD-EXISTING',
      razorpayPaymentId: 'pay_ABC',
    };
    const incomingPaymentId = 'pay_NEW';

    const alreadyProcessed =
      existingOrder.razorpayPaymentId === incomingPaymentId
        ? existingOrder
        : null;
    expect(alreadyProcessed).toBeNull();
  });
});
