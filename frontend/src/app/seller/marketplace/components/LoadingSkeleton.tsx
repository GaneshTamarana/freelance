"use client";

import React from "react";

export function ProjectCardSkeleton() {
  return (
    <div className="bg-white dark:bg-slate-900/40 rounded-2xl p-5 border border-slate-100 dark:border-white/5 shadow-[0_2px_12px_rgba(0,0,0,0.02)] animate-pulse flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
      <div className="flex gap-4 items-start flex-1 min-w-0">
        <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 rounded-xl shrink-0" />
        <div className="flex-1 space-y-3 min-w-0">
          <div className="h-4.5 bg-slate-100 dark:bg-slate-800 rounded-md w-3/4" />
          <div className="h-3.5 bg-slate-100 dark:bg-slate-800 rounded-md w-1/2" />
          <div className="flex flex-wrap gap-2 pt-1">
            <div className="h-6 w-16 bg-slate-50 dark:bg-slate-800/50 rounded-lg" />
            <div className="h-6 w-20 bg-slate-50 dark:bg-slate-800/50 rounded-lg" />
            <div className="h-6 w-24 bg-slate-50 dark:bg-slate-800/50 rounded-lg" />
          </div>
        </div>
      </div>
      <div className="w-full sm:w-auto flex sm:flex-col items-end justify-between sm:justify-center gap-2 shrink-0">
        <div className="h-4 w-20 bg-slate-100 dark:bg-slate-800 rounded-md" />
        <div className="h-9 w-28 bg-slate-100 dark:bg-slate-800 rounded-xl" />
      </div>
    </div>
  );
}

export function FiltersSidebarSkeleton() {
  return (
    <div className="bg-white dark:bg-slate-900/40 rounded-2xl p-5 border border-slate-100 dark:border-white/5 shadow-[0_2px_12px_rgba(0,0,0,0.02)] animate-pulse space-y-6">
      <div className="flex justify-between items-center pb-2 border-b border-slate-50 dark:border-white/5">
        <div className="h-5 bg-slate-100 dark:bg-slate-800 rounded-md w-20" />
        <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded-md w-12" />
      </div>
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="space-y-2">
          <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded-md w-1/3" />
          <div className="h-8 bg-slate-50 dark:bg-slate-850 rounded-xl w-full" />
        </div>
      ))}
    </div>
  );
}

export function InsightsSidebarSkeleton() {
  return (
    <div className="bg-white dark:bg-slate-900/40 rounded-2xl p-5 border border-slate-100 dark:border-white/5 shadow-[0_2px_12px_rgba(0,0,0,0.02)] animate-pulse space-y-6">
      <div className="h-5 bg-slate-100 dark:bg-slate-800 rounded-md w-28" />
      {[1, 2, 3].map((i) => (
        <div key={i} className="flex items-center gap-3">
          <div className="w-8 h-8 bg-slate-100 dark:bg-slate-800 rounded-lg shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="h-3.5 bg-slate-100 dark:bg-slate-800 rounded-md w-5/6" />
            <div className="h-2.5 bg-slate-100 dark:bg-slate-800 rounded-md w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function LoadingSkeleton() {
  return (
    <div className="space-y-4">
      {[1, 2, 3, 4].map((i) => (
        <ProjectCardSkeleton key={i} />
      ))}
    </div>
  );
}
