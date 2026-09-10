# Freelance Module Context

The Freelance Module is a core feature of Eduprova, designed to host a complete marketplace within the EdTech ecosystem.

## Financial Lifecycle (5-Step Model)
The platform uses a secure escrow-based model to handle payments between clients and sellers.

1. **Payment Initiation**: Client triggers checkout via Razorpay for a gig or a proposal.
2. **Escrow Funding**: Client pays through Razorpay; backend verifies the signature via HMAC-SHA256.
3. **Escrow Credit**: Funds are held in escrow. An order is atomically created in a MongoDB session along with a `ESCROW_CREDIT` entry in the `FreelanceLedger`.
4. **Escrow Release**: Upon delivery approval (or 3-day auto-accept), funds are credited to the seller's wallet with a 3-day clearance delay. This includes fee deduction (10%).
5. **Seller Withdrawal**: Sellers can withdraw cleared funds (min ₹100) to UPI or Bank Account via Razorpay Payouts.

## Key Backend Services
- **FreelanceOrdersService**: Manages the order lifecycle (pending, in_progress, delivered, completed, disputed, cancelled).
- **FreelanceLedgerService**: Handles double-entry accounting for all transactions.
- **ProposalsService**: Manages the bidding process with a 10-proposal-per-24h rate limit.
- **FreelanceDisputesService**: Handles conflict resolution and messaging threads.

## Real-time Interaction
The **Workroom** is the central hub for active orders, powered by `FreelanceGateway` (Socket.io) for:
- Live messaging.
- Real-time status updates (e.g., "Order Delivered").
- Milestone tracking.
- Dispute thread updates.

## Seller Dashboard & Analytics
- Track earnings, active orders, and performance metrics.
- Atomic average rating recalculation on review submission.
- Seller levels (Level 1, 2, Pro) based on performance metrics.
