# FreelanceHub — Freelance Platform Architecture (`freelance-web`)

The **FreelanceHub Platform** is a full-stack freelance marketplace and contract execution OS built on **Next.js 16 (App Router)** and **NestJS 11**. It orchestrates contract-driven project delivery, escrow-backed multi-milestone payments, append-only double-entry financial accounting, real-time collaboration workrooms, and cryptographically verifiable contractual artifacts.

---

### 🛡️ Production Readiness Status: `✅ Production Ready — Application Layer`
> **Audit Scope**: Verified against comprehensive application-level production criteria covering contract aggregate immutability, canonical SHA-256 verification, dynamic milestone tracking, official multi-page PDF generation with FreelanceHub digital seal, Razorpay webhook idempotency, double-entry ledger balancing, zero-trust IDOR authorization, failure recovery, and cross-domain business consistency. *(External infrastructure/DevOps orchestration managed independently).*

---

## 🏛️ High-Level System Architecture

```
                               FREELANCEHUB OS
                                         │
                   ┌─────────────────────┴─────────────────────┐
                   │                                           │
                CLIENT                                     FREELANCER
                   │                                           │
                   └─────────────────────┬─────────────────────┘
                                         ▼
                                GIG / PROJECT / BID
                                         │
                                         ▼
                                 CONTRACT CHECKOUT
                                         │
                                         ▼
                               ┌───────────────────┐
                               │   CONTRACT v1.0   │
                               │                   │
                               │  • Frozen SOW     │
                               │  • Canonical Hash │
                               │  • Fee Snapshot   │
                               │  • Digital Seal   │
                               └─────────┬─────────┘
                                         │
                                   ESCROW FUNDED
                                         │
                   ┌─────────────────────┼─────────────────────┐
                   ▼                     ▼                     ▼
              WORKROOM OS           MILESTONES            LEDGER ENTRY
            (Collab Canvas)     (Live Backend Map)     (Escrow Debit/Hold)
                   │                     │                     │
                   └─────────────────────┼─────────────────────┘
                                         ▼
                                  DELIVERY REVIEW
                                (72-Hour Inspection)
                                         │
                         ┌───────────────┴───────────────┐
                         ▼                               ▼
                      APPROVED                        DISPUTE
                         │                               │
                         ▼                               ▼
                   ESCROW RELEASE                    MEDIATION
                         │                               │
          ┌──────────────┴──────────────┐                ▼
          ▼              ▼              ▼          REFUND / SPLIT
     SELLER PAYOUT  PLATFORM FEE     GST (18%)
          │
          ▼
    SELLER CLEARANCE (3-Day Hold)
          │
          ▼
    RAZORPAY PAYOUT
```

---

## 📦 Domain Ownership & Architectural Boundaries

To prevent the monolithic "order page" anti-pattern where a single record manages negotiations, contracts, chat, payments, and settlements, FreelanceHub strictly separates responsibilities into distinct domain aggregates:

| Domain Aggregate | Backend Authority | Frontend Boundary | Core Responsibility |
| :--- | :--- | :--- | :--- |
| **Catalog & Briefs** | `freelance-gigs` / `projects` | `src/app/service/`, `src/app/client/marketplace` | Public discovery catalog and client job briefs. |
| **Bids & Negotiations**| `proposals` / `custom-offers`| `src/app/client/proposals/` | Commercial negotiation that instantiates contracts upon acceptance. |
| **Contract Aggregate** | `freelance-contracts` | `src/app/client/checkout/[id]`, `src/app/_shared/components/contracts/` | **Authoritative legal agreement, frozen SOW snapshot, canonical SHA-256 hash, and dynamic milestone binding.** |
| **Workroom Execution** | `freelance-orders` | `src/app/workroom/[orderId]/` | Live project execution, milestone progression, delivery submissions, and revision counters. |
| **Financial Ledger** | `freelance-ledger` | `src/app/_shared/components/contracts/SharedContractsView.tsx` | **Double-entry append-only accounting for all escrow credits, holds, releases, fees, and refunds.** |
| **Real-Time Gateway** | `socket/freelance.gateway` | `src/app/workroom/[orderId]/hooks/useWorkroomSocket.ts` | Authenticated real-time transport for chat, presence, and live status broadcasts. |
| **Dispute Resolution** | `freelance-disputes` | `src/app/workroom/[orderId]/components/dispute/` | Structured arbitration, escrow freezing, and payout/refund splits. |
| **Seller Settlement** | `seller-profiles` | `src/app/seller/wallet/` | 3-day clearance holding, available balance aggregation, and Razorpay bank payouts. |

> **Core Architectural Boundary**: The Contract Aggregate owns contractual truth, while the Order/Workroom owns execution state; neither directly mutates the other's authoritative state outside defined domain services and atomic transactions.

---

## 🔄 Decoupled Orthogonal State Machines

Traditional marketplaces collapse execution, contract, and financial state into a single overloaded status flag. FreelanceHub models four independent, orthogonal state dimensions:

```mermaid
graph TD
    subgraph 1. Contract Lifecycle
        C1["DRAFT"] --> C2["AWAITING_FUNDING"]
        C2 --> C3["ACTIVE"]
        C2 --> C6["EXPIRED (Unpaid Window)"]
        C3 --> C4["COMPLETED"]
        C3 --> C5["CANCELLED / TERMINATED"]
    end

    subgraph 2. Work & Milestone Execution
        W1["NOT_STARTED"] --> W2["IN_PROGRESS"]
        W2 --> W3["DELIVERY_SUBMITTED"]
        W3 --> W4["REVISION_REQUESTED"]
        W4 --> W2
        W3 --> W5["APPROVED"]
    end

    subgraph 3. Financial Escrow Ledger
        F1["UNFUNDED"] --> F2["FUNDED (Escrow Hold)"]
        F2 --> F3["PARTIALLY_RELEASED"]
        F3 --> F4["FULLY_RELEASED"]
        F2 --> F5["REFUNDED"]
        F3 --> F5
    end

    subgraph 4. Dispute Mediation
        D1["NONE"] --> D2["OPENED"]
        D2 --> D3["UNDER_MEDIATION"]
        D3 --> D4["RESOLVED"]
    end
```

---

## 📜 Legal Contracts Subsystem (`SharedContractsView.tsx`)

The contract subsystem delivers an executive, enterprise-grade legal workflow:

```
                 ┌────────────────────────────────┐
                 │       Canonical Contract       │
                 │   Agreed Price • SOW Snapshot  │
                 │   Client ID • Freelancer ID    │
                 └───────────────┬────────────────┘
                                 │
                   Deterministic Serialization (Key-Sorted)
                                 │
                                 ▼
                 ┌────────────────────────────────┐
                 │       SHA-256 Digest           │
                 │        canonicalHash           │
                 └───────────────┬────────────────┘
                                 │
                   ┌─────────────┴──────────────┐
                   ▼                            ▼
      ┌──────────────────────────┐ ┌──────────────────────────┐
      │    Verification API      │ │  Multi-Page Vector PDF   │
      │ GET /contracts/:id/verify│ │ • Complete MSA Terms     │
      │  Live Dynamic Recheck    │ │ • IP Assignment & NDA    │
      │                          │ │ • FreelanceHub Digital Seal  │
      └──────────────────────────┘ └──────────────────────────┘
```

### Core Features:
1. **Continuous Legal Document Canvas**: Unified, unboxed service agreement layout with structured numbered clauses:
   - **`1.0 Statement of Work & Project Scope`**: Immutable snapshot of requirements and deliverables.
   - **`2.0 Intellectual Property & Ownership Rights`**: Full work-for-hire assignment with real-time transfer tracking (`✓ Transferred` / `Pending Release`).
   - **`3.0 Standard Legal Terms & Platform Governance`**: Expandable provisions for escrow holds, revision limits, and dispute guarantees.
2. **Multi-Page Signed PDF with FreelanceHub Digital Seal**: Executive vector PDF generated via `jsPDF`:
   - Comprehensive legal terms, 72-hour auto-acceptance rules, and mutual NDA covenants.
   - First Party (Client) and Second Party (Contractor) digital signatures with auth IDs.
   - **Official Digital Seal of FreelanceHub Escrow & Trustee Services** with cryptographic canonical hash and IT Act 2000 compliance.
   - Dynamic page number tracking (`Page X of Y`) and canonical running footers.
3. **Dynamic Milestone Binding**: Connected directly to backend order records (`freelance-orders`), dynamically mapping titles, prices, descriptions, due dates, and live status badges.
4. **Deterministic Serialization (`calculateCanonicalHash`)**: Normalized, key-sorted fields (`agreedPrice`, `clientId`, `contractNumber`, `currency`, `description`, `freelancerId`, `title`) prevent metadata drift.

---

## 💼 Workroom Execution OS (`/workroom/[orderId]`)

The workroom coordinates real-time collaboration between clients and contractors:

```
                            WORKROOM OS
                                 │
         ┌───────────────────────┼───────────────────────┐
         ▼                       ▼                       ▼
   Chat & Collab          Files & Deliveries       Overview Documents
  • Live Socket.io        • Deliverables Vault     • Project Specs (Doc)
  • Bubble Animations     • Reference Files        • Payments Statement
  • Timestamps on Hover   • Inline Preview (Eye)   • Contract Snapshot
  • Action Cards          • "View Sent Files" Nav  • Policies & Dispute
```

### Key Capabilities:
* **Chat Micro-Animations**: Smooth message bubbles with hover-to-reveal timestamps and high-contrast action cards.
* **Separation of Files & Deliverables**: Clean visual split between final submission deliverables and reference attachments, complete with inline `Eye` modal previewing and download handlers.
* **Seamless Navigation**: "View Sent Files" on review cards transitions straight into the Files tab.
* **Unified Document Sheets**: Project Brief, Financial Statement, and Legal Policies rendered as unboxed document canvases adhering to the global design system.

---

## 👤 Profile & Real-Time Completion Engine

Dynamic profile completion percentages replace static placeholders across the UI:

* **Client Mode**: Computed from Company Name, Logo/Avatar, Industry Bio, Budget Preferences, and Hiring Skills.
* **Seller Mode**: Computed from Professional Title, Bio length, Skills list, Hourly Rate, and Profile Avatar.
* **Adaptive Indicator**: Dynamic thresholds render Emerald (≥80%), Amber (50%-79%), or Blue (<50%) badges in the `HeaderAvatarSidebar` and private profile views.

---

## 💳 Double-Entry Escrow & Financial Ledger

All monetary events append balanced double-entry ledger records:

```
                      CLIENT
                        │
                        │ 1. Checkout Escrow Payment
                        ▼
                     RAZORPAY
                        │
        ┌───────────────┴───────────────┐
        ▼                               ▼
  Payment Verification               Webhook
  (Client /verify endpoint)   (Server-to-Server HMAC-SHA256)
        │                               │
        └───────────────┬───────────────┘
                        │ 2. Authenticated Payload
                        ▼
                     BACKEND
                        │
                        │ 3. MongoDB ACID Transaction
                        ▼
               ┌─────────────────┬─────────────────┐
               ▼                                   ▼
        ESCROW_FUNDING (Credit)           ESCROW_HOLD (Debit)
               │                                   │
               │         4. Milestone Delivered    │
               ▼                                   ▼
        MILESTONE_RELEASE (Debit)         SELLER_PENDING (Credit)
               │
               │ 5. 3-Day Clearance Elapses
               ▼
        SELLER_AVAILABLE (Credit)
```

---

## 🚀 Running the Web Application

```bash
# Start Next.js Development Server (from frontend directory)
npm run dev
# Running on http://localhost:3001

# Start NestJS Backend Server (from backend directory)
cd ../backend
npm run dev
# Running on http://localhost:4000 (API at /api, Docs at /api/docs)
```

---

## 🔗 Related Resources

- [Root Architecture](../README.md)
- [Backend NestJS API Documentation](../backend/README.md)
- [Platform Documentation](../documentation.md)

---
*Maintained by the FreelanceHub Engineering Team. Verified for production excellence.*
