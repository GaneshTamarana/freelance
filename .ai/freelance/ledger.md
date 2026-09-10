# Freelance Ledger & Financial Mechanics

The `FreelanceLedger` is a double-entry accounting system that tracks every rupee within the marketplace ecosystem.

## 💰 Transaction Types
- **ESCROW_CREDIT**: Money entered the system via Razorpay and is held for a specific order.
- **ESCROW_DEBIT**: Money moved out of escrow (either to seller wallet or refunded to client).
- **SELLER_PAYOUT**: Money credited to a seller's virtual wallet.
- **FEE_DEDUCTION**: Platform commission (fixed at 10%) deducted from the order total.
- **WALLET_DEBIT**: Money withdrawn by the seller to their bank account.
- **REFUND**: Money returned to the client's original payment method.

## 🛡️ Atomic Transactions (Sessions)
All financial operations must follow this pattern:
```typescript
const session = await this.connection.startSession();
session.startTransaction();
try {
  // 1. Create Ledger Entry
  // 2. Update Order Status
  // 3. Update User Balance
  await session.commitTransaction();
} catch (error) {
  await session.abortTransaction();
  throw error;
} finally {
  session.endSession();
}
```

## ⏳ Fund Clearance Logic
- **clearanceDelay**: 3 days.
- **Mechanism**: `SchedulerService` runs every 24 hours.
- It finds all `SELLER_PAYOUT` entries where `isCleared: false` and `clearsAt <= now`.
- It flips `isCleared: true`, making the funds available for withdrawal.

## 🏦 Withdrawal Flow
1. Seller requests withdrawal.
2. Backend checks `availableBalance` (Sum of cleared `SELLER_PAYOUT` - `WALLET_DEBIT`).
3. If valid, a `WALLET_DEBIT` entry is created (atomic).
4. `Razorpay Payouts` API is triggered to send real money.
