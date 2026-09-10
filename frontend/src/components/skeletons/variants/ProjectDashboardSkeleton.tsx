import React from "react";

export function ProjectDashboardSkeleton() {
  return (
    <div className="min-h-screen bg-[#FBFCFF] dark:bg-zinc-950 pb-24">
      <div className="max-w-[1440px] mx-auto pt-6 sm:pt-8 pb-16 px-4 sm:px-6 md:px-8 lg:px-10">
        
        {/* Navigation Breadcrumbs */}
        <div className="mb-6 flex items-center">
          <div className="w-32 h-4 bg-slate-200 dark:bg-zinc-800 rounded animate-shimmer dark:animate-shimmer-dark" />
        </div>

        {/* ── COMPACT HEADER CARD ── */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 sm:p-6 border border-slate-150/60 dark:border-zinc-800 shadow-xs mb-8 space-y-4">
          {/* Top Row: Category, Date, Status */}
          <div className="flex justify-between items-start gap-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="w-28 h-6 bg-slate-100 dark:bg-zinc-800 rounded animate-shimmer dark:animate-shimmer-dark" />
              <div className="w-20 h-3 bg-slate-100 dark:bg-zinc-800 rounded animate-shimmer dark:animate-shimmer-dark" />
              <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-zinc-700" />
              <div className="w-16 h-3 bg-slate-100 dark:bg-zinc-800 rounded animate-shimmer dark:animate-shimmer-dark" />
            </div>
            
            <div className="flex items-center gap-2">
              <div className="w-20 h-6 bg-slate-100 dark:bg-zinc-800 rounded-full animate-shimmer dark:animate-shimmer-dark" />
            </div>
          </div>
          
          {/* Title */}
          <div className="h-8 w-3/4 sm:w-1/2 bg-slate-200 dark:bg-zinc-800 rounded-lg animate-shimmer dark:animate-shimmer-dark" />

          {/* Bottom Stat Chips */}
          <div className="flex flex-wrap items-center gap-3 sm:gap-4 pt-1">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-14 w-36 bg-white dark:bg-zinc-900 border border-slate-150 dark:border-zinc-800 rounded-xl animate-shimmer dark:animate-shimmer-dark" />
            ))}
          </div>
        </div>

        {/* ── MAIN CONTENT GRID ── */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_390px] gap-8 items-start">
          
          {/* ── LEFT COLUMN (OVERVIEWS & PROPOSALS) ── */}
          <div className="space-y-8">
            
            {/* Custom Tab selector Navigation */}
            <div className="flex items-center gap-6 border-b border-slate-200 dark:border-zinc-800 mb-6">
              <div className="pb-3 border-b-2 border-slate-300 dark:border-zinc-700">
                <div className="h-4 w-20 bg-slate-200 dark:bg-zinc-800 rounded animate-shimmer dark:animate-shimmer-dark" />
              </div>
              <div className="pb-3 border-b-2 border-transparent">
                <div className="h-4 w-24 bg-slate-100 dark:bg-zinc-800 rounded animate-shimmer dark:animate-shimmer-dark" />
              </div>
            </div>

            <div className="space-y-8">
              {/* Project Description Container */}
              <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 sm:p-6 border border-slate-150/60 dark:border-zinc-800/80 shadow-xs space-y-6">
                <div>
                  <div className="h-4 w-40 bg-slate-200 dark:bg-zinc-800 rounded mb-4 animate-shimmer dark:animate-shimmer-dark" />
                  <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-zinc-800">
                    <div className="h-4 w-full bg-slate-100 dark:bg-zinc-800 rounded animate-shimmer dark:animate-shimmer-dark" />
                    <div className="h-4 w-11/12 bg-slate-100 dark:bg-zinc-800 rounded animate-shimmer dark:animate-shimmer-dark" />
                    <div className="h-4 w-full bg-slate-100 dark:bg-zinc-800 rounded animate-shimmer dark:animate-shimmer-dark" />
                    <div className="h-4 w-4/5 bg-slate-100 dark:bg-zinc-800 rounded animate-shimmer dark:animate-shimmer-dark" />
                  </div>
                </div>

                {/* Skill tags */}
                <div>
                  <div className="h-3 w-24 bg-slate-200 dark:bg-zinc-800 rounded mb-3.5 animate-shimmer dark:animate-shimmer-dark" />
                  <div className="flex flex-wrap gap-2">
                    {[...Array(6)].map((_, i) => (
                      <div key={i} className="h-8 w-20 bg-slate-50 dark:bg-zinc-800 rounded-xl animate-shimmer dark:animate-shimmer-dark" />
                    ))}
                  </div>
                </div>
              </div>

              {/* Proposed Payment Milestones structure */}
              <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 sm:p-6 border border-slate-150/60 dark:border-zinc-800/80 shadow-xs space-y-5">
                <div className="h-4 w-56 bg-slate-200 dark:bg-zinc-800 rounded mb-4 animate-shimmer dark:animate-shimmer-dark" />
                <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-zinc-800">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="flex gap-4">
                      <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-zinc-800 animate-shimmer dark:animate-shimmer-dark shrink-0" />
                      <div className="flex-1 bg-slate-50/50 dark:bg-zinc-900/40 border border-slate-100 dark:border-zinc-800/70 rounded-2xl p-4">
                        <div className="flex justify-between items-center mb-1.5">
                          <div className="h-4 w-1/3 bg-slate-200 dark:bg-zinc-800 rounded animate-shimmer dark:animate-shimmer-dark" />
                          <div className="h-3 w-20 bg-slate-100 dark:bg-zinc-800 rounded animate-shimmer dark:animate-shimmer-dark" />
                        </div>
                        <div className="h-3 w-2/3 bg-slate-100 dark:bg-zinc-800 rounded mt-2 animate-shimmer dark:animate-shimmer-dark" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Compact Attachments & links Section */}
              <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 sm:p-6 border border-slate-150/60 dark:border-zinc-800/80 shadow-xs space-y-6">
                <div className="h-4 w-40 bg-slate-200 dark:bg-zinc-800 rounded mb-4 animate-shimmer dark:animate-shimmer-dark" />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-zinc-800">
                  {[...Array(2)].map((_, i) => (
                    <div key={i} className="h-20 flex-1 bg-slate-50/30 dark:bg-zinc-900/40 rounded-2xl border border-slate-100 dark:border-zinc-800 animate-shimmer dark:animate-shimmer-dark" />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* ── RIGHT COLUMN (SIDEBAR) ── */}
          <div className="space-y-6">
            
            {/* Competition Activity */}
            <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 sm:p-6 border border-slate-150/60 dark:border-zinc-800/80 shadow-xs space-y-6">
              <div className="h-4 w-48 bg-slate-200 dark:bg-zinc-800 rounded animate-shimmer dark:animate-shimmer-dark" />
              <div className="space-y-4 pt-2">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-zinc-800 animate-shimmer dark:animate-shimmer-dark" />
                      <div className="h-3 w-24 bg-slate-100 dark:bg-zinc-800 rounded animate-shimmer dark:animate-shimmer-dark" />
                    </div>
                    <div className="h-4 w-16 bg-slate-200 dark:bg-zinc-800 rounded animate-shimmer dark:animate-shimmer-dark" />
                  </div>
                ))}
              </div>
            </div>

            {/* Reference Link */}
            <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 sm:p-6 border border-slate-150/60 dark:border-zinc-800/80 shadow-xs space-y-4">
              <div className="h-4 w-40 bg-slate-200 dark:bg-zinc-800 rounded animate-shimmer dark:animate-shimmer-dark" />
              <div className="h-12 w-full bg-slate-50 dark:bg-zinc-800/50 rounded-2xl border border-slate-100 dark:border-zinc-800 animate-shimmer dark:animate-shimmer-dark" />
              <div className="h-3 w-32 bg-slate-100 dark:bg-zinc-800 rounded animate-shimmer dark:animate-shimmer-dark" />
            </div>

            {/* Job Management */}
            <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 sm:p-6 border border-slate-150/60 dark:border-zinc-800/80 shadow-xs space-y-4">
              <div className="h-4 w-32 bg-slate-200 dark:bg-zinc-800 rounded animate-shimmer dark:animate-shimmer-dark" />
              <div className="h-12 w-full bg-slate-50 dark:bg-zinc-800/50 rounded-2xl border border-slate-100 dark:border-zinc-800 animate-shimmer dark:animate-shimmer-dark" />
            </div>

            {/* Payment Protection Box */}
            <div className="bg-slate-50/50 dark:bg-zinc-900/50 rounded-2xl p-5 border border-slate-100 dark:border-zinc-800/50 shadow-inner">
              <div className="h-4 w-32 bg-slate-200 dark:bg-zinc-800 rounded mb-2 animate-shimmer dark:animate-shimmer-dark" />
              <div className="h-3 w-full bg-slate-100 dark:bg-zinc-800 rounded animate-shimmer dark:animate-shimmer-dark mb-1" />
              <div className="h-3 w-4/5 bg-slate-100 dark:bg-zinc-800 rounded animate-shimmer dark:animate-shimmer-dark" />
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
