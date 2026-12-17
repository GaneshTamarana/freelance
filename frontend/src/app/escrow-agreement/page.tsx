"use client";

import React from "react";
import LegalShell from "../_shared/components/legal/LegalShell";

export default function EscrowAgreementPage() {
  return (
    <LegalShell
      title="Escrow & Milestone Agreement"
      subtitle="This Escrow Agreement outlines the operational and financial procedures governing milestone pre-funding, review periods, dispute locks, and disbursement on FreelanceHub."
      lastUpdated="August 25, 2026"
      version="2.4"
    >
      {/* 1. Purpose */}
      <section className="space-y-3">
        <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-zinc-100">
          1. Purpose & Overview of Escrow
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-zinc-300">
          FreelanceHub operates a milestone escrow holding system to ensure fair and risk-free transactions for both clients and freelancers. Client funds are deposited securely in escrow before project work begins, and released only upon satisfactory completion and review of deliverables.
        </p>
      </section>

      {/* 2. Milestone Pre-Funding */}
      <section className="space-y-3">
        <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-zinc-100">
          2. Milestone Pre-Funding Requirements
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-zinc-300">
          Clients must fund each contract milestone prior to the freelancer commencing work on that specific milestone. The Workroom displays an active &quot;Funded in Escrow&quot; badge once payment authorization is confirmed.
        </p>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-zinc-300">
          Freelancers are strictly advised not to work on unfunded milestones.
        </p>
      </section>

      {/* 3. Release Conditions & 3-Day Rule */}
      <section className="space-y-3">
        <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-zinc-100">
          3. Deliverable Review & 3-Day Automated Acceptance
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-zinc-300">
          When a freelancer submits milestone deliverables in the Workroom, the client has three (3) business days to review the work, test files, and either:
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-sm sm:text-base text-slate-700 dark:text-zinc-300">
          <li><strong>Approve & Release:</strong> Confirm satisfaction and immediately disburse milestone funds to the freelancer.</li>
          <li><strong>Request Revisions:</strong> Specify required adjustments within the agreed scope.</li>
        </ul>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-zinc-300">
          If the client takes no action within three (3) business days, the milestone funds are automatically released to the freelancer.
        </p>
      </section>

      {/* 4. Disputes */}
      <section className="space-y-3">
        <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-zinc-100">
          4. Escrow Locks During Formal Disputes
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-zinc-300">
          If either party files a dispute, the associated escrow balance is locked. Disputed funds remain securely held in escrow until resolved through mutual agreement or binding determination by FreelanceHub mediation specialists.
        </p>
      </section>

      {/* 5. Taxes & TDS */}
      <section className="space-y-3">
        <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-zinc-100">
          5. Taxes, Invoicing & Tax Deducted at Source (TDS)
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-zinc-300">
          FreelanceHub complies with applicable tax regulations (including GST invoicing and Section 194-O TDS for Indian residents). Statutory withholding amounts are deducted upon disbursement and remitted to government authorities against the verified PAN on file.
        </p>
      </section>
    </LegalShell>
  );
}
