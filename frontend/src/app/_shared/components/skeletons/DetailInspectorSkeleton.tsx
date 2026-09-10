"use client";

import React from "react";

interface DetailInspectorSkeletonProps {
  className?: string;
}

export const DetailInspectorSkeleton: React.FC<DetailInspectorSkeletonProps> = ({
  className = "",
}) => {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading contract inspector..."
      className={`w-full space-y-6 ${className}`}
    >
      {/* Top Banner Skeleton */}
      <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="h-6 w-48 bg-slate-200 dark:bg-zinc-700 rounded-md animate-pulse motion-reduce:animate-none" />
            <div className="h-4 w-72 bg-slate-100 dark:bg-zinc-800 rounded-md animate-pulse motion-reduce:animate-none" />
          </div>

          <div className="flex items-center gap-2">
            <div className="h-8 w-24 bg-slate-100 dark:bg-zinc-800 rounded-lg animate-pulse motion-reduce:animate-none" />
            <div className="h-8 w-28 bg-slate-200 dark:bg-zinc-700 rounded-lg animate-pulse motion-reduce:animate-none" />
          </div>
        </div>

        {/* 4 Orthogonal State Badges Skeleton */}
        <div className="mt-5 pt-4 border-t border-slate-100 dark:border-zinc-800/80 flex flex-wrap items-center gap-2">
          <div className="h-6 w-28 bg-slate-100 dark:bg-zinc-800 rounded-full animate-pulse motion-reduce:animate-none" />
          <div className="h-6 w-32 bg-slate-100 dark:bg-zinc-800 rounded-full animate-pulse motion-reduce:animate-none" />
          <div className="h-6 w-28 bg-slate-100 dark:bg-zinc-800 rounded-full animate-pulse motion-reduce:animate-none" />
          <div className="h-6 w-24 bg-slate-100 dark:bg-zinc-800 rounded-full animate-pulse motion-reduce:animate-none" />
        </div>
      </div>

      {/* Main 2-Column Inspector Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Master Pane (4 Cols) */}
        <div className="lg:col-span-4 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-4 shadow-2xs space-y-3">
          <div className="h-5 w-32 bg-slate-200 dark:bg-zinc-700 rounded-md animate-pulse motion-reduce:animate-none mb-4" />
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={`nav-skel-${i}`}
              className="p-3 bg-slate-50 dark:bg-zinc-800/60 rounded-xl space-y-2"
            >
              <div className="h-4 w-3/4 bg-slate-200 dark:bg-zinc-700 rounded-md animate-pulse motion-reduce:animate-none" />
              <div className="h-3 w-1/2 bg-slate-100 dark:bg-zinc-800 rounded-md animate-pulse motion-reduce:animate-none" />
            </div>
          ))}
        </div>

        {/* Right Detail Pane (8 Cols) */}
        <div className="lg:col-span-8 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 shadow-2xs space-y-5">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-zinc-800">
            <div className="h-5 w-40 bg-slate-200 dark:bg-zinc-700 rounded-md animate-pulse motion-reduce:animate-none" />
            <div className="h-8 w-24 bg-slate-100 dark:bg-zinc-800 rounded-lg animate-pulse motion-reduce:animate-none" />
          </div>

          <div className="space-y-3">
            <div className="h-4 w-full bg-slate-100 dark:bg-zinc-800 rounded-md animate-pulse motion-reduce:animate-none" />
            <div className="h-4 w-5/6 bg-slate-100 dark:bg-zinc-800 rounded-md animate-pulse motion-reduce:animate-none" />
            <div className="h-4 w-2/3 bg-slate-100 dark:bg-zinc-800 rounded-md animate-pulse motion-reduce:animate-none" />
          </div>

          <div className="p-4 bg-slate-50 dark:bg-zinc-800/40 rounded-xl space-y-3">
            <div className="h-4 w-44 bg-slate-200 dark:bg-zinc-700 rounded-md animate-pulse motion-reduce:animate-none" />
            <div className="h-10 w-full bg-slate-200 dark:bg-zinc-700 rounded-lg animate-pulse motion-reduce:animate-none" />
          </div>
        </div>
      </div>
    </div>
  );
};
