"use client";

import React from "react";
import Link from "next/link";
import { Lock, ArrowLeft, ShieldCheck, Home } from "lucide-react";

export default function ForbiddenPage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-50 flex items-center justify-center p-4 sm:p-6 font-sans">
      <div
        role="alert"
        aria-live="assertive"
        className="w-full max-w-lg bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl shadow-xl p-6 sm:p-8 text-center animate-in fade-in zoom-in-95 duration-200"
      >
        {/* Security Badge */}
        <div className="w-16 h-16 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800/40 flex items-center justify-center mx-auto mb-5 shadow-inner">
          <Lock size={28} aria-hidden="true" />
        </div>

        {/* Heading & Subtitle */}
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-zinc-50 tracking-tight">
          Access Restricted
        </h1>
        <p className="text-sm text-slate-500 dark:text-zinc-400 mt-2 max-w-md mx-auto leading-relaxed">
          You do not have authorization to view this resource. This contract, workroom, or financial ledger is strictly restricted to assigned participants.
        </p>

        {/* Security Notice Box */}
        <div className="mt-5 p-4 bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/30 rounded-xl text-left flex items-start gap-3">
          <ShieldCheck size={18} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed font-medium">
            FreelanceHub enforces strict Zero-Trust resource isolation. If you believe this is in error, ensure you are logged into the correct authorized account.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/client/marketplace"
            className="w-full sm:w-auto px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 shadow-sm transition-all active:scale-98"
          >
            <Home size={15} aria-hidden="true" />
            <span>Go to My Workspace</span>
          </Link>

          <button
            type="button"
            onClick={() => window.history.back()}
            className="w-full sm:w-auto px-5 py-2.5 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 hover:bg-slate-50 dark:hover:bg-zinc-700/80 text-slate-700 dark:text-zinc-200 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all active:scale-98 cursor-pointer"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Go Back</span>
          </button>
        </div>
      </div>
    </div>
  );
}
