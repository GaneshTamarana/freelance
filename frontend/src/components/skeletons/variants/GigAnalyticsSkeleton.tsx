"use client";

import React from "react";
import { Skeleton } from "../Skeleton";

/**
 * GigAnalyticsSkeleton
 * Matches: /seller/gigs/[id] (Per-Gig Analytics page)
 */
export function GigAnalyticsSkeleton() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] font-plus-jakarta pb-20 overflow-x-hidden">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 pt-[80px]">
        {/* Back Button */}
        <div className="flex items-center gap-2 mb-4">
          <Skeleton className="size-7 rounded-full" />
          <Skeleton className="h-3 w-20" />
        </div>

        {/* ── TOP BANNER ── */}
        <div className="relative w-full rounded-2xl overflow-hidden mb-5 bg-slate-900 border border-slate-800">
          <div className="px-6 py-6 sm:px-8 sm:py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Skeleton className="h-[18px] w-16 rounded-full bg-white/20" />
                  <Skeleton className="h-3 w-10 bg-white/20" />
                </div>
                <Skeleton className="h-7 w-64 sm:w-96 bg-white/20 mb-0.5" />
                <Skeleton className="h-3.5 w-48 bg-white/20" />
              </div>
            </div>
            
            <div className="flex items-center gap-2 shrink-0">
              <Skeleton className="h-9 w-24 rounded-xl bg-white/20" />
              <Skeleton className="h-9 w-24 rounded-xl bg-white/20" />
            </div>
          </div>
        </div>

        {/* ── STATS ROW (Redesigned 6-Card Compact Layout) ── */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mb-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-white border border-slate-100 rounded-xl p-3.5 shadow-sm flex items-center gap-3">
              <Skeleton className="w-9 h-9 rounded-lg shrink-0" />
              <div className="min-w-0 flex-1 space-y-1.5">
                <Skeleton className="h-2.5 w-16" />
                <Skeleton className="h-4 w-20" />
              </div>
            </div>
          ))}
        </div>

        {/* ── MAIN ANALYTICS GRID ── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Left Column Section */}
          <div className="lg:col-span-8 space-y-6">
            {/* Graph Section */}
            <div className="bg-white border border-slate-100 rounded-xl p-5 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                  <Skeleton className="h-5 w-48 mb-1" />
                  <Skeleton className="h-3 w-32" />
                </div>
                <div className="flex gap-2">
                  <Skeleton className="h-8 w-20 rounded-md" />
                  <Skeleton className="h-8 w-20 rounded-md" />
                </div>
              </div>

              <div className="h-[250px] sm:h-[280px] w-full relative">
                 <Skeleton className="w-full h-full rounded-none" rounded="rounded-none" />
              </div>
            </div>
            
            {/* Active Packages Pricing (Placeholder space) */}
             <div className="flex items-center justify-between mb-4">
                 <div>
                     <Skeleton className="h-5 w-48 mb-1" />
                     <Skeleton className="h-3 w-32" />
                 </div>
             </div>
             <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                 {[1, 2, 3].map((_, i) => (
                    <div key={i} className="p-4 border rounded-xl flex flex-col justify-between border-slate-100 min-h-[160px]">
                        <div>
                            <div className="flex items-center justify-between gap-2 mb-2">
                                <Skeleton className="h-3 w-16" />
                                <Skeleton className="h-4 w-12" />
                            </div>
                            <Skeleton className="h-4 w-3/4 mb-1.5" />
                            <div className="space-y-1">
                                <Skeleton className="h-2.5 w-full" />
                                <Skeleton className="h-2.5 w-full" />
                            </div>
                        </div>
                        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                            <Skeleton className="h-3 w-12" />
                            <Skeleton className="h-3 w-16" />
                        </div>
                    </div>
                 ))}
             </div>
          </div>

          {/* Sidebar Section */}
          <div className="lg:col-span-4 space-y-6">
            {/* Gig Health Card */}
            <div className="bg-white border border-slate-100 rounded-xl p-5 shadow-sm relative overflow-hidden">
              <div className="flex items-center justify-between mb-4">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
              
              <div className="flex flex-col items-center py-2">
                <Skeleton className="size-24 mb-4 rounded-full" circle />
                <div className="space-y-1 w-full flex flex-col items-center">
                   <Skeleton className="h-2.5 w-[80%]" />
                   <Skeleton className="h-2.5 w-[60%]" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-slate-100">
                <div className="text-center flex flex-col items-center gap-1.5">
                  <Skeleton className="h-4 w-10" />
                  <Skeleton className="h-2.5 w-16" />
                </div>
                <div className="text-center border-l border-slate-100 flex flex-col items-center gap-1.5">
                  <Skeleton className="h-4 w-10" />
                  <Skeleton className="h-2.5 w-16" />
                </div>
              </div>
            </div>

            {/* Market Position Card */}
            <div className="bg-indigo-50/15 border border-indigo-100/60 rounded-xl p-5 relative overflow-hidden shadow-sm">
                <Skeleton className="w-8 h-8 rounded-lg mb-4" />
                <Skeleton className="h-2.5 w-24 mb-1" />
                <Skeleton className="h-6 w-32" />
                <Skeleton className="h-3 w-28 mt-1" />
                
                <div className="space-y-2 mt-5">
                    <div className="flex justify-between">
                        <Skeleton className="h-2.5 w-16" />
                        <Skeleton className="h-2.5 w-12" />
                    </div>
                    <Skeleton className="h-1.5 w-full rounded-full" />
                </div>
            </div>
            
            {/* Performance metrics */}
            <div className="bg-white border border-slate-100 rounded-xl p-5 shadow-sm relative overflow-hidden">
                <div className="flex items-center justify-between mb-4">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="w-6 h-6 rounded-full" circle />
                </div>
                
                <div className="space-y-4">
                    {[1, 2, 3].map((_, i) => (
                        <div key={i}>
                            <div className="flex justify-between mb-2">
                                <Skeleton className="h-3 w-20" />
                                <Skeleton className="h-3 w-10" />
                            </div>
                            <Skeleton className="h-1.5 w-full rounded-full" />
                        </div>
                    ))}
                </div>
            </div>
            
          </div>
        </div>
      </div>
    </div>
  );
}
