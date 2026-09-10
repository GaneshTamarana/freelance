"use client";

import React from "react";

export default function ProfileSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading profile details..."
      className="w-full min-h-screen bg-slate-50 dark:bg-zinc-950 font-plus-jakarta animate-pulse motion-reduce:animate-none"
    >
      {/* Header spacer */}
      <div className="h-16 border-b border-slate-200/60 dark:border-zinc-800/80 bg-white dark:bg-zinc-900" />
      
      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 py-8 lg:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          
          {/* Left profile summary skeleton */}
          <div className="lg:col-span-4 bg-white dark:bg-zinc-900 rounded-[28px] border border-slate-200/60 dark:border-zinc-800/60 p-6 space-y-6">
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="w-24 h-24 rounded-full bg-slate-200 dark:bg-zinc-700" />
              <div className="space-y-2 w-full flex flex-col items-center">
                <div className="h-4.5 w-36 bg-slate-200 dark:bg-zinc-700 rounded" />
                <div className="h-3 w-28 bg-slate-100 dark:bg-zinc-800 rounded" />
              </div>
            </div>
            
            <div className="border-t border-slate-100 dark:border-zinc-800/80 pt-6 space-y-4">
              <div className="flex justify-between">
                <div className="h-3 w-16 bg-slate-100 dark:bg-zinc-800 rounded" />
                <div className="h-3 w-20 bg-slate-200 dark:bg-zinc-700 rounded" />
              </div>
              <div className="flex justify-between">
                <div className="h-3 w-16 bg-slate-100 dark:bg-zinc-800 rounded" />
                <div className="h-3 w-24 bg-slate-200 dark:bg-zinc-700 rounded" />
              </div>
            </div>
          </div>

          {/* Right details skeleton */}
          <div className="lg:col-span-8 space-y-8">
            <div className="bg-white dark:bg-zinc-900 rounded-[28px] border border-slate-200/60 dark:border-zinc-800/60 p-6 sm:p-8 space-y-6">
              <div className="space-y-3">
                <div className="h-5 w-24 bg-slate-200 dark:bg-zinc-700 rounded" />
                <div className="space-y-2">
                  <div className="h-3.5 w-full bg-slate-100 dark:bg-zinc-800 rounded" />
                  <div className="h-3.5 w-full bg-slate-100 dark:bg-zinc-800 rounded" />
                  <div className="h-3.5 w-2/3 bg-slate-100 dark:bg-zinc-800 rounded" />
                </div>
              </div>

              <div className="border-t border-slate-100 dark:border-zinc-800/80 pt-6 space-y-4">
                <div className="h-5 w-20 bg-slate-200 dark:bg-zinc-700 rounded" />
                <div className="flex gap-2 flex-wrap">
                  <div className="h-8 w-16 bg-slate-100 dark:bg-zinc-850 rounded-full" />
                  <div className="h-8 w-20 bg-slate-100 dark:bg-zinc-850 rounded-full" />
                  <div className="h-8 w-24 bg-slate-100 dark:bg-zinc-850 rounded-full" />
                </div>
              </div>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}
