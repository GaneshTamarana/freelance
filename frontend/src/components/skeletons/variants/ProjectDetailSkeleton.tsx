"use client";

import React from "react";
import { Skeleton } from "../Skeleton";
import { ArrowLeft } from "lucide-react";

/**
 * ProjectDetailSkeleton
 * Matches: /seller/project/[id] (Project Detail for sellers browsing projects)
 * Layout: sticky nav bar → 2-col grid [left: project info | right: client card + bid card]
 */
export function ProjectDetailSkeleton({ 
  withLayout = true, 
  column 
}: { 
  withLayout?: boolean;
  column?: "left" | "right";
}) {
  const rightColumn = (
    <div className="space-y-6">
      {/* Client Card */}
      <div className="space-y-5">
        <div className="flex gap-4 items-center">
          <Skeleton className="w-12 h-12 shrink-0 rounded-full" />
          <div className="space-y-2 flex-1">
            <Skeleton className="h-4 w-32 rounded-[4px]" />
            <Skeleton className="h-3 w-20 rounded-[4px]" />
          </div>
        </div>
        
        {/* Verification List */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center gap-3">
             <Skeleton className="h-4 w-4 rounded-full shrink-0" />
             <Skeleton className="h-3 w-32 rounded-[4px]" />
          </div>
          <div className="flex items-center gap-3">
             <Skeleton className="h-4 w-4 rounded-full shrink-0" />
             <Skeleton className="h-3 w-36 rounded-[4px]" />
          </div>
          <div className="flex items-center gap-3">
             <Skeleton className="h-4 w-4 rounded-full shrink-0" />
             <Skeleton className="h-3 w-28 rounded-[4px]" />
          </div>
        </div>
        
        <div className="h-[1px] w-full bg-slate-100 dark:bg-zinc-800 my-5" />
        
        {/* Hiring Stats */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Skeleton className="h-5 w-16 rounded-[4px]" />
            <Skeleton className="h-3 w-24 rounded-[4px]" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-5 w-16 rounded-[4px]" />
            <Skeleton className="h-3 w-24 rounded-[4px]" />
          </div>
        </div>
        
        <div className="h-[1px] w-full bg-slate-100 dark:bg-zinc-800 my-5" />
        
        {/* Action Buttons */}
        <div className="space-y-3">
          <Skeleton className="h-11 w-full rounded-[9px]" />
          <div className="grid grid-cols-2 gap-3">
            <Skeleton className="h-10 rounded-[9px]" />
            <Skeleton className="h-10 rounded-[9px]" />
          </div>
          <div className="flex justify-center mt-3">
            <Skeleton className="h-3 w-48 rounded-[4px]" />
          </div>
        </div>
      </div>
    </div>
  );

  const leftColumn = (
    <div className="bg-white dark:bg-zinc-900 rounded-[9px] p-6 sm:p-8 shadow-2xs border border-slate-200/80 dark:border-zinc-800 space-y-8 sm:space-y-10">
      <div className="space-y-6">
        <Skeleton className="h-8 sm:h-10 w-3/4 max-w-[600px] rounded-lg" />
        
        {/* 4 Stats */}
        <div className="flex flex-wrap items-center gap-x-8 gap-y-5 pt-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex flex-col gap-2">
              <Skeleton className="h-3 w-24 rounded-[4px]" />
              <Skeleton className="h-5 w-28 rounded-md" />
            </div>
          ))}
        </div>
      </div>

      <div className="h-[1px] w-full bg-slate-200/60 dark:bg-zinc-800/80" />

      {/* Description */}
      <div className="space-y-5">
        <Skeleton className="h-6 w-40 rounded-md" />
        <div className="space-y-3 max-w-3xl">
          <Skeleton className="h-4 w-full rounded-[4px]" />
          <Skeleton className="h-4 w-[92%] rounded-[4px]" />
          <Skeleton className="h-4 w-[96%] rounded-[4px]" />
          <Skeleton className="h-4 w-[88%] rounded-[4px]" />
          <Skeleton className="h-4 w-[65%] rounded-[4px]" />
        </div>
      </div>

      {/* Skills */}
      <div className="space-y-5">
        <Skeleton className="h-6 w-36 rounded-md" />
        <div className="flex flex-wrap gap-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-9 w-28 rounded-full" />
          ))}
        </div>
      </div>

      {/* Project Activity */}
      <div className="space-y-6 pt-3">
        <Skeleton className="h-6 w-48 rounded-md" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-0 bg-slate-50 dark:bg-zinc-950/50 rounded-[9px] p-6 border border-slate-100 dark:border-zinc-800/80">
          {[1, 2, 3].map((i) => (
            <div key={i} className={`flex flex-col gap-2 ${i > 1 ? 'sm:border-l sm:border-slate-200 dark:sm:border-zinc-800 sm:pl-8' : ''}`}>
              <Skeleton className="h-7 w-16 rounded-md" />
              <Skeleton className="h-3 w-28 rounded-[4px]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  if (!withLayout) {
    if (column === "right") return rightColumn;
    return leftColumn;
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-zinc-950 font-sans text-slate-900 dark:text-zinc-50 pb-12 transition-colors duration-200">
      {/* Top Navigation Bar */}
      <div className="sticky md:top-0 top-16 z-50 self-stretch bg-white/80 dark:bg-zinc-900/80 shadow-sm backdrop-blur-md border-b border-slate-200/80 dark:border-zinc-800">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 py-3.5 flex justify-between items-center">
          <button className="flex items-center gap-3 group transition-all cursor-not-allowed">
            <Skeleton className="w-9 h-9 rounded-full shrink-0" />
            <Skeleton className="h-5 w-32 rounded-md" />
          </button>
        </div>
      </div>

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 pt-8 sm:pt-10 pb-10 sm:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-8 items-start">
          {leftColumn}
          <div className="sticky top-24">
            <div className="bg-white dark:bg-zinc-900 rounded-[9px] p-6 shadow-2xs border border-slate-200/80 dark:border-zinc-800 flex flex-col gap-6">
              {rightColumn}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
