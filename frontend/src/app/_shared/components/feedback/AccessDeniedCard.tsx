"use client";

import React from "react";
import { Lock, ShieldAlert } from "lucide-react";

interface AccessDeniedCardProps {
  title?: string;
  description?: string;
  className?: string;
}

export const AccessDeniedCard: React.FC<AccessDeniedCardProps> = ({
  title = "Restricted Access",
  description = "You do not have permission to view or manage this section. This data is restricted to authorized role participants.",
  className = "",
}) => {
  return (
    <div
      role="region"
      aria-label="Restricted Access"
      className={`w-full bg-slate-50/70 dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 sm:p-8 text-center flex flex-col items-center justify-center py-10 ${className}`}
    >
      <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400 border border-slate-200/80 dark:border-zinc-700/60 flex items-center justify-center mb-3.5 shadow-xs">
        <Lock size={22} aria-hidden="true" />
      </div>

      <h4 className="text-base font-bold text-slate-800 dark:text-zinc-200 tracking-tight">
        {title}
      </h4>
      <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1 max-w-sm leading-relaxed">
        {description}
      </p>

      <div className="mt-4 flex items-center gap-1.5 text-xs text-slate-400 dark:text-zinc-500 font-medium">
        <ShieldAlert size={13} aria-hidden="true" />
        <span>Participant Authorization Required</span>
      </div>
    </div>
  );
};
