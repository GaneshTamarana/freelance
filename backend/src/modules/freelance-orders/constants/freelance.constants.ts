/**
 * Freelance module business constants.
 * Single source of truth — change here to propagate everywhere.
 */

/** Multiplier applied to base price for client billing (1.10 = 10% platform surcharge). */
export const PLATFORM_FEE_MULTIPLIER = 1.1;

/** Days funds are held after a milestone release before the seller can claim them. */
export const MILESTONE_CLEARANCE_DAYS = 5;

/** Days funds are held after a full order completion before the seller can claim them. */
export const ORDER_CLEARANCE_DAYS = 3;

/** Days funds are held after a dispute partial-payout resolution. */
export const DISPUTE_CLEARANCE_DAYS = 3;

/** Hours a seller has to accept or decline an order request before it auto-cancels. */
export const REQUEST_EXPIRY_HOURS = 48;

/** Hours a client has to pay after seller acceptance before the order auto-cancels. */
export const PAYMENT_WINDOW_HOURS = 24;

/** Days without client action on a delivery before the system auto-accepts and releases funds. */
export const AUTO_ACCEPT_REVIEW_DAYS = 3;

/** Maximum number of times the scheduler retries a failed Razorpay gateway refund. */
export const MAX_REFUND_RETRY_ATTEMPTS = 3;
