"use client";

import React from "react";
import { AlertCircle, RefreshCw } from "lucide-react";

interface ErrorStateProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
  className?: string;
  compact?: boolean;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = "Failed to load content",
  description = "An unexpected error occurred while communicating with the server. Please try again.",
  onRetry,
  className = "",
  compact = false,
}) => {
  return (
    <div
      role="alert"
      aria-live="assertive"
      className={`w-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 sm:p-8 text-center flex flex-col items-center justify-center ${
        compact ? "py-6" : "py-12"
      } ${className}`}
    >
      <div className="w-12 h-12 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200/60 dark:border-rose-800/40 flex items-center justify-center mb-3.5 shadow-xs">
        <AlertCircle size={24} aria-hidden="true" />
      </div>

      <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-100 tracking-tight">
        {title}
      </h3>
      <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 mt-1 max-w-md leading-relaxed">
        {description}
      </p>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 px-4 py-2 bg-slate-900 hover:bg-slate-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-slate-900 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 shadow-2xs transition-all active:scale-98 cursor-pointer"
        >
          <RefreshCw size={14} aria-hidden="true" />
          <span>Retry Request</span>
        </button>
      )}
    </div>
  );
};
