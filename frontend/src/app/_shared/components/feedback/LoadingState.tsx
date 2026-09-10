"use client";

import React from "react";
import { Loader2 } from "lucide-react";

interface LoadingStateProps {
  title?: string;
  description?: string;
  className?: string;
  size?: "sm" | "md" | "lg";
  fullHeight?: boolean;
}

export const LoadingState: React.FC<LoadingStateProps> = ({
  title = "Loading data...",
  description,
  className = "",
  size = "md",
  fullHeight = false,
}) => {
  const iconSizes = {
    sm: 20,
    md: 28,
    lg: 36,
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center text-center p-6 sm:p-8 ${
        fullHeight ? "min-h-[360px]" : "py-12"
      } ${className}`}
    >
      <Loader2
        size={iconSizes[size]}
        className="animate-spin text-blue-600 dark:text-blue-400 mb-3"
        aria-hidden="true"
      />
      <p className="text-sm font-bold text-slate-800 dark:text-zinc-200 tracking-tight">
        {title}
      </p>
      {description && (
        <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1 max-w-sm">
          {description}
        </p>
      )}
    </div>
  );
};
