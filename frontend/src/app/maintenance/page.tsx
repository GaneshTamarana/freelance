"use client";

import React from "react";
import { Wrench, Clock, Activity, RefreshCw } from "lucide-react";

export default function MaintenancePage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-50 flex items-center justify-center p-4 sm:p-6 font-sans">
      <div
        role="status"
        aria-live="polite"
        className="w-full max-w-lg bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl shadow-xl p-6 sm:p-8 text-center animate-in fade-in zoom-in-95 duration-200"
      >
        {/* Visual Badge */}
        <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 border border-indigo-200/60 dark:border-indigo-800/40 flex items-center justify-center mx-auto mb-5 shadow-inner">
          <Wrench size={28} aria-hidden="true" />
        </div>

        {/* Heading & Subtitle */}
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-zinc-50 tracking-tight">
          System Maintenance in Progress
        </h1>
        <p className="text-sm text-slate-500 dark:text-zinc-400 mt-2 max-w-md mx-auto leading-relaxed">
          We are currently upgrading our platform infrastructure to provide enhanced performance and security. All escrow balances and contracts remain safe.
        </p>

        {/* Status Window Box */}
        <div className="mt-6 p-4 bg-slate-50 dark:bg-zinc-800/50 border border-slate-200/80 dark:border-zinc-700/60 rounded-xl text-left space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-zinc-400 flex items-center gap-1.5">
              <Clock size={13} className="text-slate-400" />
              <span>Estimated Window:</span>
            </span>
            <span className="font-bold text-slate-900 dark:text-zinc-100">~15 - 30 minutes</span>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-zinc-400 flex items-center gap-1.5">
              <Activity size={13} className="text-emerald-500" />
              <span>Database & Escrow:</span>
            </span>
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">Locked & Protected</span>
          </div>
        </div>

        {/* Retry Button */}
        <div className="mt-6">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold shadow-sm transition-all active:scale-98 cursor-pointer"
          >
            <RefreshCw size={15} aria-hidden="true" />
            <span>Check Platform Status</span>
          </button>
        </div>
      </div>
    </div>
  );
}
