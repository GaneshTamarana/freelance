"use client";

import React, { useEffect } from "react";
import { AlertTriangle, RefreshCw, Home, ShieldAlert } from "lucide-react";
import Link from "next/link";

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: ErrorProps) {
  useEffect(() => {
    // Log client runtime error for analytics/observability
    console.error("[RuntimeError]", error);
  }, [error]);

  const isDev = process.env.NODE_ENV !== "production";

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-50 flex items-center justify-center p-4 sm:p-6 font-sans">
      <div
        role="alert"
        aria-live="assertive"
        className="w-full max-w-lg bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl shadow-xl p-6 sm:p-8 text-center animate-in fade-in zoom-in-95 duration-200"
      >
        {/* Icon Badge */}
        <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200/60 dark:border-rose-800/40 flex items-center justify-center mx-auto mb-5 shadow-inner">
          <AlertTriangle size={28} aria-hidden="true" />
        </div>

        {/* Title & Subtitle */}
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-zinc-50 tracking-tight">
          Something unexpected happened
        </h1>
        <p className="text-sm text-slate-500 dark:text-zinc-400 mt-2 max-w-md mx-auto leading-relaxed">
          An application error occurred while processing your request. Your financial state and draft data remain secure.
        </p>

        {/* Error Digest (if available) */}
        {error.digest && (
          <div className="mt-4 inline-flex items-center gap-1.5 px-3 py-1 bg-slate-100 dark:bg-zinc-800/70 border border-slate-200 dark:border-zinc-700/60 rounded-md text-xs font-mono text-slate-600 dark:text-zinc-400">
            <span>Ref:</span>
            <span className="font-semibold">{error.digest}</span>
          </div>
        )}

        {/* Development Trace (only in dev) */}
        {isDev && error.message && (
          <div className="mt-4 p-3 bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200/40 dark:border-rose-900/30 rounded-lg text-left text-xs font-mono text-rose-700 dark:text-rose-300 max-h-32 overflow-y-auto">
            <p className="font-bold mb-1">Debug Error:</p>
            <p className="break-all">{error.message}</p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="w-full sm:w-auto px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 shadow-sm transition-all active:scale-98 cursor-pointer"
          >
            <RefreshCw size={15} aria-hidden="true" />
            <span>Try Again</span>
          </button>

          <Link
            href="/client/marketplace"
            className="w-full sm:w-auto px-5 py-2.5 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 hover:bg-slate-50 dark:hover:bg-zinc-700/80 text-slate-700 dark:text-zinc-200 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all active:scale-98"
          >
            <Home size={15} aria-hidden="true" />
            <span>Return to Workspace</span>
          </Link>
        </div>

        {/* Support helper */}
        <p className="text-xs text-slate-400 dark:text-zinc-500 mt-6 flex items-center justify-center gap-1">
          <ShieldAlert size={13} aria-hidden="true" />
          <span>If this persists, contact FreelanceHub Support.</span>
        </p>
      </div>
    </div>
  );
}
