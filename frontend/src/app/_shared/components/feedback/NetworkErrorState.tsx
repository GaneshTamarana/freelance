"use client";

import React from "react";
import { WifiOff, RefreshCw } from "lucide-react";

interface NetworkErrorStateProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
  className?: string;
}

export const NetworkErrorState: React.FC<NetworkErrorStateProps> = ({
  title = "Connection Lost or Timed Out",
  description = "We couldn't connect to the server. Please check your internet connection or try again in a few moments.",
  onRetry,
  className = "",
}) => {
  return (
    <div
      role="alert"
      aria-live="assertive"
      className={`w-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 sm:p-8 text-center flex flex-col items-center justify-center py-10 sm:py-14 ${className}`}
    >
      <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800/40 flex items-center justify-center mb-4 shadow-xs">
        <WifiOff size={26} aria-hidden="true" />
      </div>

      <h3 className="text-lg font-bold text-slate-900 dark:text-zinc-100 tracking-tight">
        {title}
      </h3>
      <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 mt-1 max-w-md leading-relaxed">
        {description}
      </p>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 shadow-sm transition-all active:scale-98 cursor-pointer"
        >
          <RefreshCw size={14} aria-hidden="true" />
          <span>Check Connection & Retry</span>
        </button>
      )}
    </div>
  );
};
