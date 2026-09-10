"use client";

import { Sparkles } from "lucide-react";

interface AiSearchIndicatorProps {
  analyzing?: boolean;
  error?: boolean;
  label?: string;
}

export function AiSearchIndicator({
  analyzing = false,
  error = false,
  label = "AI-powered search",
}: AiSearchIndicatorProps) {
  if (error) {
    return (
      <div className="mt-2 p-2.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2">
        <div className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1 shrink-0" />
        <p className="text-[11px] font-medium text-red-600">
          AI search unavailable. Showing standard results.
        </p>
      </div>
    );
  }

  if (analyzing) {
    return (
      <div className="mt-2 p-2.5 rounded-xl bg-blue-50 border border-blue-100 flex items-center gap-2">
        <span className="relative inline-flex w-3 h-3">
          <span className="animate-ping absolute inset-0 rounded-full bg-blue-400/60" />
          <span className="relative rounded-full bg-blue-500 w-3 h-3" />
        </span>
        <span className="text-[11px] font-medium text-blue-700">{label}</span>
      </div>
    );
  }

  return null;
}
