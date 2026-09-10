# Eduprova Freelance — Operational, Architectural & Compliance Documentation

This document establishes the official architectural overview, operational boundaries, **Terms & Conditions (T&C)**, and **Privacy Policy (PP)** for the dedicated Eduprova Freelance Marketplace platform. Built as a secure, high-integrity modular application, Eduprova Freelance combines Freelance Project Bidding, Fixed & Milestone Escrow Contracts, Gigs Marketplace, Order Workrooms, and End-to-End Encrypted (E2EE) messaging.

---

## 📖 Table of Contents
1. [Platform Architecture & Scope](#1-platform-architecture--scope)
2. [Terms and Conditions (T&C)](#2-terms-and-conditions-tc)
   - [2.1 User Accounts & Role-Based Access (RBAC)](#21-user-accounts--role-based-access-rbac)
   - [2.2 Escrow & Milestone Payment System Rules](#22-escrow--milestone-payment-system-rules)
   - [2.3 Freelance Commerce, Gigs, & Anti-Spam Protections](#23-freelance-commerce-gigs--anti-spam-protections)
   - [2.4 Dispute Resolution & Escrow Arbitration](#24-dispute-resolution--escrow-arbitration)
3. [Privacy Policy & Cryptography](#3-privacy-policy--cryptography)
   - [3.1 Data We Collect & Storage Boundaries](#31-data-we-collect--storage-boundaries)
   - [3.2 Advanced Cryptographic Protections (AES-256-CBC & Blind Indexing)](#32-advanced-cryptographic-protections-aes-256-cbc--blind-indexing)
   - [3.3 End-to-End Encrypted (E2EE) Messaging (WebCrypto X25519 & AES-GCM)](#33-end-to-end-encrypted-e2ee-messaging-webcrypto-x25519--aes-gcm)
   - [3.4 Real-time Socket & Push Notification Infrastructure](#34-real-time-socket--push-notification-infrastructure)
4. [Compliance Operational Matrix](#4-compliance-operational-matrix)

---

## 1. Platform Architecture & Scope

Eduprova Freelance operates as an independent, decoupled ecosystem:
- **Frontend (`frontend/`)**: Next.js 16 (App Router + Turbopack) on Port 3001, providing client/freelancer onboarding, gig browse & purchase, project posting & proposal submission, milestone workroom management, and localization support.
- **Backend (`backend/`)**: Dedicated NestJS 11 + Fastify API on Port 4000, powered by MongoDB (`freelance_db`) and Redis caching/session storage.

---

## 2. Terms and Conditions (T&C)

### 2.1 User Accounts & Role-Based Access (RBAC)
The platform enforces role separation between marketplace participants:
1. **Freelancers (Sellers)**: Authorized to create service gigs, submit proposals on client projects, fulfill orders in project workrooms, request milestone disbursements, and build verified seller profiles.
2. **Clients (Buyers)**: Authorized to post projects, review bids, fund milestone escrow balances, approve deliverables, release escrow payments, and leave ratings/reviews.
3. **Administrators**: Maintain system health, mediate escrow disputes, and enforce marketplace terms.

### 2.2 Escrow & Milestone Payment System Rules
1. **Milestone Escrow**: Client funds for active orders are held in dedicated escrow via Stripe/payment gateway integrations until milestone deliverables are approved.
2. **Deliverable Review Window**: Clients have an active review window upon deliverable submission to request revisions or approve completion.
3. **Auto-Acceptance**: If no revision is requested or action taken within the review window, automated cron schedulers release escrow funds to the seller's ledger balance to prevent indefinite fund lockups.

### 2.3 Freelance Commerce & Gigs
- All deliverables, source code, and digital assets transferred upon full payment become the intellectual property of the client, unless explicitly agreed otherwise.
- Off-platform payment requests, harassment, fee circumvention, or fraudulent identity representations result in immediate account suspension.

### 2.4 Dispute Resolution & Escrow Arbitration
- In the event of a deliverable dispute, either party may file a dispute through the platform's dispute module.
- Funds remain securely locked in escrow until mutual resolution or platform arbitration is completed.

---

## 3. Privacy Policy & Cryptography

### 3.1 Data We Collect
- **Profile & Identity**: Name, email, phone number, professional headline, skills, portfolio items, company information.
- **Financial Transactions**: Escrow funding records, payout requests, invoices, and ledger transaction histories.
- **Activity & Workroom Data**: Project proposals, milestone checklists, deliverable files, and communication records.

### 3.2 Advanced Cryptographic Protections
- **PII Encryption (AES-256-CBC)**: Sensitive personal information (emails, phone numbers) is encrypted at rest using AES-256-CBC before MongoDB persistence.
- **Blind Indexing (HMAC-SHA256)**: Deterministic search hashes allow fast, indexed lookups on encrypted fields without ever exposing plaintext PII in database indexes.

### 3.3 End-to-End Encrypted (E2EE) Messaging
- Workroom and direct messaging support client-side **WebCrypto E2EE** using ECDH (X25519) key exchange and AES-256-GCM message encryption.
- Private encryption keys reside strictly in client IndexedDB storage; message ciphertexts cannot be read by backend servers.

### 3.4 Real-time Socket & Push Infrastructure
- Live order status updates, proposal notifications, and workroom messages stream via WebSocket gateways.
- Optional browser Web Push notifications (Firebase Cloud Messaging) notify users of milestone approvals or new messages when offline.

---

## 4. Compliance Operational Matrix

| Domain | Enforcement Mechanism | Security Standard |
| :--- | :--- | :--- |
| **Authentication** | NextAuth JWT + Backend Passport Guards | 7-day HMAC-SHA256 Token Lifecycles |
| **Data at Rest** | MongoDB Field-Level AES-256-CBC | Zero plaintext PII in raw DB storage |
| **Search Queries** | Blind Index Hashes | HMAC-SHA256 Deterministic Lookups |
| **Financial Security** | Escrow Ledger LedgerTransaction Schemas | Double-entry ledger with atomic MongoDB sessions |
| **Messaging Privacy**| WebCrypto X25519 + AES-GCM | Client-side End-to-End Encryption (E2EE) |
| **Asset Storage** | Signed Cloudinary URLs & Secure Deliverable Buckets | Temporary signed URL access control |
