"use client";

import React from "react";

export default function GigCardSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading gig card..."
      className="flex flex-col w-full h-full bg-white dark:bg-zinc-900 rounded-2xl group overflow-hidden border border-slate-200 dark:border-zinc-800 shadow-2xs"
    >
      <div className="mx-[6.5px] mt-[8px] relative rounded-lg overflow-hidden bg-slate-100 dark:bg-zinc-800 shrink-0 animate-pulse motion-reduce:animate-none" style={{ height: 152 }}>
        <div className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/60 dark:bg-zinc-700/60" />
      </div>

      <div className="flex flex-col flex-1 px-[13px] pt-[10px] pb-[8px] gap-0 animate-pulse motion-reduce:animate-none">
        <div className="flex flex-col flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-[10px] min-w-0">
              <div className="relative shrink-0 mt-[2px]">
                <div className="w-10 h-10 rounded-full bg-slate-200" />
                <div className="absolute bottom-[1.5px] right-[1.5px] w-2 h-2 bg-slate-300 rounded-sm border-[1.6px] border-white" />
              </div>
              <div className="flex flex-col min-w-0 mt-1">
                <div className="h-3.5 w-20 bg-slate-200 rounded mb-1.5" />
                <div className="h-2.5 w-16 bg-slate-200 rounded mb-1.5" />
                <div className="h-2 w-24 bg-slate-200 rounded" />
              </div>
            </div>
            <div className="flex items-center gap-[3px] shrink-0 mt-[2px]">
              <div className="h-3 w-10 bg-slate-200 rounded" />
            </div>
          </div>
          
          <div className="mt-[10px] space-y-1.5">
            <div className="h-3 w-full bg-slate-200 rounded" />
            <div className="h-3 w-4/5 bg-slate-200 rounded" />
          </div>

          <div className="flex flex-wrap items-center gap-[6px] mt-[8px] min-h-[16px]">
            <div className="h-4 w-12 bg-slate-100 rounded-full" />
            <div className="h-4 w-16 bg-slate-100 rounded-full" />
          </div>
        </div>

        <div className="mt-auto flex flex-col">
          <div className="flex items-end justify-between mt-[10px]">
            <div className="flex flex-col leading-none space-y-1.5">
              <div className="h-2 w-16 bg-slate-200 rounded" />
              <div className="h-5 w-20 bg-slate-200 rounded mt-1" />
            </div>
            <div className="flex items-center justify-between gap-[5px] mt-[10px]">
              <div className="h-3 w-16 bg-slate-200 rounded" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function FreelancerCardSkeleton() {
  return (
    <div className="w-[85vw] max-w-[320px] shrink-0 snap-start md:w-auto md:max-w-none relative bg-white rounded-2xl border border-slate-100 p-5 flex flex-col gap-0 shadow-[0px_2px_12px_rgba(0,0,0,0.04)] animate-pulse">
      <div className="absolute top-4 right-4 w-7 h-7 rounded-full bg-slate-200" />
      
      <div className="flex justify-center mb-4">
        <div className="relative">
          <div className="w-[88px] h-[88px] rounded-full bg-slate-200 border-4 border-white shadow-md" />
        </div>
      </div>
      
      <div className="h-4 w-32 bg-slate-200 rounded mx-auto mb-2" />
      
      <div className="flex items-center justify-center gap-2 mb-3">
        <div className="h-3 w-16 bg-slate-200 rounded" />
        <div className="h-3 w-20 bg-slate-200 rounded" />
      </div>
      
      <div className="space-y-1.5 mb-3">
        <div className="h-3 w-full bg-slate-200 rounded" />
        <div className="h-3 w-5/6 bg-slate-200 rounded" />
      </div>
      
      <div className="flex items-center gap-4 mb-4 mt-auto">
        <div className="h-3 w-12 bg-slate-200 rounded" />
        <div className="h-3 w-16 bg-slate-200 rounded" />
      </div>
      
      <div className="flex items-center justify-between">
        <div className="flex flex-col space-y-1">
          <div className="h-2 w-16 bg-slate-200 rounded" />
          <div className="h-5 w-20 bg-slate-200 rounded" />
        </div>
        <div className="h-8 w-24 bg-slate-200 rounded-lg" />
      </div>
    </div>
  );
}
