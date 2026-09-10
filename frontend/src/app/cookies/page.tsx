"use client";

import React from "react";
import LegalShell from "../_shared/components/legal/LegalShell";

export default function CookiePolicyPage() {
  return (
    <LegalShell
      title="Cookie Policy"
      subtitle="This Cookie Policy explains how EduProva Freelance uses cookies, browser local storage, and related tracking technologies to provide secure authentication, maintain sessions, and optimize site performance."
      lastUpdated="August 25, 2026"
      version="2.4"
    >
      {/* 1. What are cookies */}
      <section className="space-y-3">
        <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-zinc-100">
          1. What Are Cookies & Local Storage?
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-zinc-300">
          Cookies are small text files stored on your browser when you visit a website. Local storage allows client-side data persistence for user session state, interface preferences, and real-time socket connections.
        </p>
      </section>

      {/* 2. Types of Cookies */}
      <section className="space-y-3">
        <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-zinc-100">
          2. Categories of Cookies We Use
        </h2>
        <ul className="list-disc pl-5 space-y-2 text-sm sm:text-base text-slate-700 dark:text-zinc-300">
          <li>
            <strong>Strictly Necessary Cookies:</strong> Essential for user authentication, NextAuth JWT session persistence, CSRF security tokens, and escrow payment processing. These cannot be disabled.
          </li>
          <li>
            <strong>Functional & Preference Cookies:</strong> Used to remember your active workspace mode (Client vs Freelancer), language preferences, and dark mode interface state.
          </li>
          <li>
            <strong>Performance & Analytics Cookies:</strong> Measure platform speed, search response times, and page load telemetry to identify performance bottlenecks.
          </li>
        </ul>
      </section>

      {/* 3. Session Security */}
      <section className="space-y-3">
        <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-zinc-100">
          3. Security Controls
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-zinc-300">
          Authentication and security cookies are marked with HttpOnly, SameSite=Lax, and Secure flags to prevent unauthorized access, session hijacking, or cross-site scripting (XSS) vulnerabilities.
        </p>
      </section>

      {/* 4. Managing Preferences */}
      <section className="space-y-3">
        <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-zinc-100">
          4. Managing Your Cookie Preferences
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-zinc-300">
          You may modify your cookie preferences at any time through your browser settings or via the Cookie Preferences link in the platform footer. Blocking strictly necessary cookies may impair platform functionality such as logging in or funding milestones.
        </p>
      </section>
    </LegalShell>
  );
}
