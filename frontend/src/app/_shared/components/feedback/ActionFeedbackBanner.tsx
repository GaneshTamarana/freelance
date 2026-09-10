"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from "lucide-react";

export type FeedbackType = "success" | "warning" | "error" | "info";

interface ActionFeedbackBannerProps {
  type: FeedbackType;
  title: string;
  message?: string;
  onDismiss?: () => void;
  autoDismissMs?: number;
  className?: string;
}

export const ActionFeedbackBanner: React.FC<ActionFeedbackBannerProps> = ({
  type,
  title,
  message,
  onDismiss,
  autoDismissMs = 5000,
  className = "",
}) => {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (!autoDismissMs) return;
    const timer = setTimeout(() => {
      setVisible(false);
      onDismiss?.();
    }, autoDismissMs);
    return () => clearTimeout(timer);
  }, [autoDismissMs, onDismiss]);

  if (!visible) return null;

  const styles = {
    success: {
      bg: "bg-emerald-50 dark:bg-emerald-950/30",
      border: "border-emerald-200/80 dark:border-emerald-900/40",
      text: "text-emerald-900 dark:text-emerald-100",
      subtext: "text-emerald-700 dark:text-emerald-300",
      icon: <CheckCircle2 size={18} className="text-emerald-600 dark:text-emerald-400 shrink-0" />,
    },
    warning: {
      bg: "bg-amber-50 dark:bg-amber-950/30",
      border: "border-amber-200/80 dark:border-amber-900/40",
      text: "text-amber-900 dark:text-amber-100",
      subtext: "text-amber-700 dark:text-amber-300",
      icon: <AlertTriangle size={18} className="text-amber-600 dark:text-amber-400 shrink-0" />,
    },
    error: {
      bg: "bg-rose-50 dark:bg-rose-950/30",
      border: "border-rose-200/80 dark:border-rose-900/40",
      text: "text-rose-900 dark:text-rose-100",
      subtext: "text-rose-700 dark:text-rose-300",
      icon: <XCircle size={18} className="text-rose-600 dark:text-rose-400 shrink-0" />,
    },
    info: {
      bg: "bg-blue-50 dark:bg-blue-950/30",
      border: "border-blue-200/80 dark:border-blue-900/40",
      text: "text-blue-900 dark:text-blue-100",
      subtext: "text-blue-700 dark:text-blue-300",
      icon: <Info size={18} className="text-blue-600 dark:text-blue-400 shrink-0" />,
    },
  };

  const style = styles[type];

  return (
    <div
      role="status"
      aria-live="polite"
      className={`w-full p-4 rounded-xl border flex items-start justify-between gap-3 ${style.bg} ${style.border} ${className} animate-in fade-in slide-in-from-top-1 duration-200`}
    >
      <div className="flex items-start gap-2.5">
        <div className="mt-0.5">{style.icon}</div>
        <div>
          <h4 className={`text-xs sm:text-sm font-bold ${style.text}`}>
            {title}
          </h4>
          {message && (
            <p className={`text-xs mt-0.5 leading-relaxed ${style.subtext}`}>
              {message}
            </p>
          )}
        </div>
      </div>

      {onDismiss && (
        <button
          type="button"
          onClick={() => {
            setVisible(false);
            onDismiss();
          }}
          className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 p-1 rounded-md transition-colors cursor-pointer"
          aria-label="Dismiss feedback banner"
        >
          <X size={15} />
        </button>
      )}
    </div>
  );
};
