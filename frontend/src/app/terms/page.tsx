"use client";

import React from "react";
import LegalShell from "../_shared/components/legal/LegalShell";

export default function TermsOfServicePage() {
  return (
    <LegalShell
      title="Terms of Service"
      subtitle="These Master Terms of Service govern your access to and use of the FreelanceHub platform, workrooms, escrow services, and related applications. Please read these terms carefully before registering or transacting on the platform."
      lastUpdated="August 25, 2026"
      version="2.4"
    >
      {/* 1. Acceptance */}
      <section className="space-y-3">
        <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-zinc-100">
          1. Acceptance & User Eligibility
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-zinc-300">
          By registering an account, submitting a project brief, bidding on projects, or funding milestones on FreelanceHub, you agree to be bound by these Terms of Service. You certify that you are at least 18 years of age and possess full legal capacity to enter into binding contracts. If you are acting on behalf of a company or legal entity, you represent and warrant that you possess corporate authority to bind that entity.
        </p>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-zinc-300">
          If you do not agree to all terms and conditions contained herein, you must not access or use the platform.
        </p>
      </section>

      {/* 2. Platform Role */}
      <section className="space-y-3">
        <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-zinc-100">
          2. Platform Relationship & Independent Contractor Status
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-zinc-300">
          FreelanceHub provides an online marketplace venue enabling independent business clients (&quot;Clients&quot;) and independent freelance professionals or agencies (&quot;Freelancers&quot;) to discover each other, negotiate terms, fund milestone deliverables, and collaborate.
        </p>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-zinc-300">
          Freelancers are independent contractors and not employees, agents, or partners of FreelanceHub. FreelanceHub does not supervise, direct, or control the execution, working hours, location, or methods of any Freelancer.
        </p>
      </section>

      {/* 3. Accounts & KYC */}
      <section className="space-y-3">
        <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-zinc-100">
          3. Accounts, Security & KYC Verification
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-zinc-300">
          To hire talent or receive project payouts, users must maintain an accurate profile and complete identity verification (KYC/AML) when prompted. You must provide truthful legal names, tax identifiers (PAN/GST/VAT), and valid government-issued identification.
        </p>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-zinc-300">
          Account sharing, leasing, or selling credentials is strictly prohibited and constitutes grounds for immediate account suspension and escrow forfeiture.
        </p>
      </section>

      {/* 4. Project Contracts & Milestones */}
      <section className="space-y-3">
        <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-zinc-100">
          4. Service Contracts & Milestone Funding
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-zinc-300">
          When a Client accepts a proposal or purchases a Gig, a legally binding contract is established directly between the Client and the Freelancer based on agreed deliverables, pricing, and timelines.
        </p>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-zinc-300">
          Clients agree to pre-fund each milestone into FreelanceHub Escrow prior to the start of work. Freelancers are advised not to commence work on any milestone until verified escrow deposit status is confirmed in the Workroom.
        </p>
      </section>

      {/* 5. Escrow Release & 3-Day Rule */}
      <section className="space-y-3">
        <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-zinc-100">
          5. Escrow Release & 3-Day Automated Acceptance Rule
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-zinc-300">
          Upon deliverable submission by the Freelancer via the Workroom, the Client has three (3) business days to review the work and either approve fund release or request specific revisions.
        </p>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-zinc-300">
          If the Client fails to respond or request changes within three (3) business days of submission, the escrow system automatically marks the milestone approved and releases payment to the Freelancer.
        </p>
      </section>

      {/* 6. Intellectual Property Transfer */}
      <section className="space-y-3">
        <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-zinc-100">
          6. Intellectual Property & Work-for-Hire Assignment
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-zinc-300">
          Upon full and final release of the milestone payment, the Freelancer assigns and transfers all right, title, and intellectual property ownership in and to the custom deliverables to the Client.
        </p>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-zinc-300">
          The Freelancer retains ownership of pre-existing tools and background assets and grants the Client a perpetual, royalty-free license to use those elements as embedded within the deliverable. Freelancers may display work in their FreelanceHub portfolio unless a Non-Disclosure Agreement (NDA) was explicitly attached to the contract.
        </p>
      </section>

      {/* 7. Non-Circumvention */}
      <section className="space-y-3">
        <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-zinc-100">
          7. Non-Circumvention & Off-Platform Conduct (24-Month Rule)
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-zinc-300">
          For a period of twenty-four (24) months from the date of first contact between a Client and Freelancer on FreelanceHub, all payments, contracts, and invoicing arising from that business relationship must be processed exclusively through the FreelanceHub platform.
        </p>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-zinc-300">
          Soliciting or accepting off-platform payments is a material violation resulting in account closure and liability for compensatory platform fees.
        </p>
      </section>

      {/* 8. Disputes & Cancellations */}
      <section className="space-y-3">
        <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-zinc-100">
          8. Cancellations & Dispute Resolution Protocol
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-zinc-300">
          If deliverables do not meet agreed specifications, parties should first attempt direct resolution in the Workroom. If unresolved, either party may escalate to FreelanceHub Support for formal mediation based on workroom logs and agreed contract scope.
        </p>
      </section>

      {/* 9. AI & Content Standards */}
      <section className="space-y-3">
        <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-zinc-100">
          9. Content Standards, Generative AI & DMCA
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-zinc-300">
          Freelancers using generative AI tools warrant that deliverables are thoroughly verified, functional, and do not infringe third-party copyrights or licenses.
        </p>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-zinc-300">
          Copyright owners may submit DMCA takedown notices to legal@freelancehub.com with appropriate proof of ownership and identification of infringing material.
        </p>
      </section>

      {/* 10. Liability & Governing Law */}
      <section className="space-y-3">
        <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-zinc-100">
          10. Limitation of Liability & Governing Law
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-zinc-300">
          FreelanceHub provides the platform on an &quot;as is&quot; and &quot;as available&quot; basis. FreelanceHub shall not be liable for any indirect, incidental, or consequential damages resulting from user-to-user transactions.
        </p>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-zinc-300">
          These Terms are governed by and construed in accordance with the laws of India, subject to the exclusive jurisdiction of the courts of competent jurisdiction.
        </p>
      </section>
    </LegalShell>
  );
}
