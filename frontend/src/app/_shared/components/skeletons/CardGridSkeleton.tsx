"use client";

import React from "react";

interface CardGridSkeletonProps {
  count?: number;
  className?: string;
}

export const CardGridSkeleton: React.FC<CardGridSkeletonProps> = ({
  count = 6,
  className = "",
}) => {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading cards grid..."
      className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 ${className}`}
    >
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={`card-skel-${i}`}
          className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-4 shadow-2xs flex flex-col justify-between"
        >
          {/* Card Media Preview Placeholder */}
          <div className="w-full aspect-video bg-slate-100 dark:bg-zinc-800 rounded-xl mb-3.5 animate-pulse motion-reduce:animate-none" />

          {/* User Meta Row */}
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-7 h-7 rounded-full bg-slate-200 dark:bg-zinc-700 animate-pulse motion-reduce:animate-none shrink-0" />
            <div className="h-3.5 w-24 bg-slate-200 dark:bg-zinc-700 rounded-md animate-pulse motion-reduce:animate-none" />
          </div>

          {/* Title Placeholder */}
          <div className="space-y-2 mb-4">
            <div className="h-4 w-full bg-slate-200 dark:bg-zinc-700 rounded-md animate-pulse motion-reduce:animate-none" />
            <div className="h-4 w-3/4 bg-slate-100 dark:bg-zinc-800 rounded-md animate-pulse motion-reduce:animate-none" />
          </div>

          {/* Card Footer */}
          <div className="pt-3 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between">
            <div className="h-3 w-16 bg-slate-100 dark:bg-zinc-800 rounded-md animate-pulse motion-reduce:animate-none" />
            <div className="h-4 w-20 bg-slate-200 dark:bg-zinc-700 rounded-md animate-pulse motion-reduce:animate-none" />
          </div>
        </div>
      ))}
    </div>
  );
};
