"use client";

import React from "react";
import { Inbox, RotateCcw } from "lucide-react";

interface EmptyStateProps {
  onReset: () => void;
}

export default function EmptyState({ onReset }: EmptyStateProps) {
  return (
    <div className="bg-white dark:bg-slate-900/40 border border-slate-100 dark:border-white/5 rounded-2xl p-10 md:p-16 flex flex-col items-center justify-center text-center shadow-[0_2px_12px_rgba(0,0,0,0.01)] transition-all duration-300">
      <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 flex items-center justify-center text-indigo-600 dark:text-indigo-400 mb-6">
        <Inbox size={32} strokeWidth={1.5} />
      </div>
      <h3 className="text-xl font-bold text-slate-800 dark:text-slate-200 mb-2 font-plus-jakarta">
        No matching projects found
      </h3>
      <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mb-8 leading-relaxed font-plus-jakarta">
        Try broadening your search term, resetting your budget/timeline ranges, or exploring other categories.
      </p>
      <button
        onClick={onReset}
        className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-semibold text-sm transition-all shadow-md shadow-indigo-600/10 active:scale-[0.98]"
      >
        <RotateCcw size={14} strokeWidth={2.5} />
        Reset Filters
      </button>
    </div>
  );
}
