"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Compass, FileText, ShoppingBag, HelpCircle } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-50 flex items-center justify-center p-4 sm:p-6 font-sans">
      <div
        role="region"
        aria-label="404 Page Not Found"
        className="w-full max-w-lg bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl shadow-xl p-6 sm:p-8 text-center animate-in fade-in zoom-in-95 duration-200"
      >
        {/* Visual Badge */}
        <div className="w-16 h-16 rounded-2xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-blue-200/60 dark:border-blue-800/40 flex items-center justify-center mx-auto mb-5 shadow-inner">
          <span className="text-2xl font-extrabold font-mono">404</span>
        </div>

        {/* Heading & Information */}
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-zinc-50 tracking-tight">
          Page or Resource Not Found
        </h1>
        <p className="text-sm text-slate-500 dark:text-zinc-400 mt-2 max-w-md mx-auto leading-relaxed">
          The requested page, contract, or project does not exist, has been archived, or you may need to check the link address.
        </p>

        {/* Quick Route Guidance */}
        <div className="mt-6 p-4 bg-slate-50 dark:bg-zinc-800/50 border border-slate-200/80 dark:border-zinc-700/60 rounded-xl text-left">
          <p className="text-xs font-bold text-slate-400 dark:text-zinc-400 uppercase tracking-wider mb-2">
            Suggested Destinations:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <Link
              href="/client/marketplace"
              className="flex items-center gap-2 px-3 py-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:text-blue-600 dark:hover:text-blue-400 hover:border-blue-300 dark:hover:border-blue-800 transition-colors"
            >
              <Compass size={14} className="text-blue-600 dark:text-blue-400" />
              <span>Explore Marketplace</span>
            </Link>
            <Link
              href="/client/orders"
              className="flex items-center gap-2 px-3 py-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:text-blue-600 dark:hover:text-blue-400 hover:border-blue-300 dark:hover:border-blue-800 transition-colors"
            >
              <ShoppingBag size={14} className="text-emerald-600 dark:text-emerald-400" />
              <span>Active Orders</span>
            </Link>
            <Link
              href="/client/contracts"
              className="flex items-center gap-2 px-3 py-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:text-blue-600 dark:hover:text-blue-400 hover:border-blue-300 dark:hover:border-blue-800 transition-colors"
            >
              <FileText size={14} className="text-amber-600 dark:text-amber-400" />
              <span>Contracts Ledger</span>
            </Link>
            <Link
              href="/support"
              className="flex items-center gap-2 px-3 py-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:text-blue-600 dark:hover:text-blue-400 hover:border-blue-300 dark:hover:border-blue-800 transition-colors"
            >
              <HelpCircle size={14} className="text-purple-600 dark:text-purple-400" />
              <span>Help & Support</span>
            </Link>
          </div>
        </div>

        {/* Back Action */}
        <div className="mt-6">
          <Link
            href="/client/marketplace"
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-slate-900 hover:bg-slate-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-slate-900 rounded-xl text-sm font-bold shadow-sm transition-all active:scale-98"
          >
            <ArrowLeft size={16} />
            <span>Go to Homepage</span>
          </Link>
        </div>
      </div>
    </div>
  );
}