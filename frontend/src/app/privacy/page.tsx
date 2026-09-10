"use client";

import React from "react";
import LegalShell from "../_shared/components/legal/LegalShell";

export default function PrivacyPolicyPage() {
  return (
    <LegalShell
      title="Privacy Policy"
      subtitle="This Privacy Policy explains how EduProva Freelance collects, uses, protects, and discloses your personal, transactional, and collaborative information when using our platform and services."
      lastUpdated="August 25, 2026"
      version="2.4"
    >
      {/* 1. Data Controller */}
      <section className="space-y-3">
        <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-zinc-100">
          1. Data Controller & Scope
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-zinc-300">
          EduProva Freelance Inc. operates as the Data Controller responsible for your personal information collected through the platform. This policy applies to all clients, freelancers, agency representatives, and visitors interacting with our web applications and mobile experiences.
        </p>
      </section>

      {/* 2. Information Collected */}
      <section className="space-y-3">
        <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-zinc-100">
          2. Information We Collect
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-zinc-300">
          We collect several categories of information to provide and safeguard our services:
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-sm sm:text-base text-slate-700 dark:text-zinc-300">
          <li><strong>Account & Profile Data:</strong> Full legal name, email address, password hashes, profile picture, country, and role preference.</li>
          <li><strong>Identity & KYC Records:</strong> Government IDs (Passport, PAN, National ID), business registration numbers, and tax identification for payout compliance.</li>
          <li><strong>Workroom & Communication Records:</strong> Direct messages, file attachments, project brief descriptions, proposal submissions, and call metadata.</li>
          <li><strong>Financial & Transaction Tokens:</strong> Payment gateway tokens, bank/UPI payout identifiers, invoice summaries, and escrow transaction histories (raw payment card numbers are processed directly by certified PCI-DSS gateways and never stored on our servers).</li>
          <li><strong>Technical & Usage Data:</strong> IP address, device type, browser metadata, session timestamps, and error logs.</li>
        </ul>
      </section>

      {/* 3. How We Use Information */}
      <section className="space-y-3">
        <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-zinc-100">
          3. How We Use Your Information & Lawful Basis
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-zinc-300">
          We process personal data based on legitimate contractual and legal obligations:
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-sm sm:text-base text-slate-700 dark:text-zinc-300">
          <li>To facilitate client-freelancer matching, project bidding, and contract execution.</li>
          <li>To operate secure milestone escrow holding and disburse earnings.</li>
          <li>To verify user identity and prevent fraud, spam, or multi-accounting.</li>
          <li>To provide real-time messaging and notifications infrastructure.</li>
          <li>To comply with statutory accounting, taxation, and regulatory reporting mandates.</li>
        </ul>
      </section>

      {/* 4. Security & Encryption */}
      <section className="space-y-3">
        <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-zinc-100">
          4. Security & Data Protection Measures
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-zinc-300">
          We employ industry-standard encryption protocols. Data in transit is protected using TLS 1.3 encryption, and sensitive data at rest is stored using AES-256 encryption. Workroom direct messages and file exchanges are secured with end-to-end encryption protocols.
        </p>
      </section>

      {/* 5. Data Sharing */}
      <section className="space-y-3">
        <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-zinc-100">
          5. Third-Party Sub-processors
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-zinc-300">
          We share data with authorized service providers strictly as necessary to operate platform services:
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-sm sm:text-base text-slate-700 dark:text-zinc-300">
          <li><strong>Payment Processors:</strong> Stripe and Razorpay for escrow payment processing and payouts.</li>
          <li><strong>Cloud Infrastructure:</strong> AWS and Cloudflare for scalable hosting, storage, and DDoS protection.</li>
        </ul>
      </section>

      {/* 6. Data Retention & User Rights */}
      <section className="space-y-3">
        <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-zinc-100">
          6. Data Retention & Your Rights (GDPR & DPDP Act)
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-zinc-300">
          Under applicable data protection laws (including the DPDP Act 2023 and GDPR), you have the right to access, export, correct, or delete your personal data.
        </p>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-zinc-300">
          You may request account deletion at any time through Account Settings. Note that transactional invoice records and escrow histories are retained for mandatory statutory tax periods (typically 7 years) prior to permanent deletion.
        </p>
      </section>

      {/* 7. Contact */}
      <section className="space-y-3">
        <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-zinc-100">
          7. Contact Information & Data Protection Officer
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-zinc-300">
          If you have questions about this policy or wish to exercise your data privacy rights, please contact our Data Protection Officer at <strong>privacy@eduprova.com</strong>.
        </p>
      </section>
    </LegalShell>
  );
}
