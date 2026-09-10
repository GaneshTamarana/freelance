"use client";

import React from "react";
import { Skeleton } from "../Skeleton";
import { ArrowLeft } from "lucide-react";

/**
 * PaymentsPageSkeleton
 * Matches: /client/payments
 * Layout: Local header → 4 stat cards → 2-col (refund account left + transaction table right)
 */
export function PaymentsPageSkeleton() {
  return (
    <div className="w-full overflow-x-hidden">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 pt-6 pb-12 space-y-4">
        
        {/* Local Header */}
        <div className="flex items-center gap-3">
            <button 
                className="p-1.5 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-full transition-colors text-slate-700 dark:text-zinc-300"
            >
                <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-xl font-black text-slate-900 dark:text-zinc-50">Payments & Refunds</h1>
        </div>

        {/* 4 Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((_, i) => (
            <div
              key={i}
              className="rounded-xl border border-slate-200/70 bg-white shadow-sm px-3 sm:px-4 py-3 flex flex-col justify-between min-h-[80px]"
            >
              <div className="flex items-center justify-between mb-3">
                <Skeleton className="w-6 h-6 rounded-md" rounded="rounded-md" />
                <Skeleton className="h-4 w-12 rounded-full" />
              </div>
              <div className="space-y-1">
                <Skeleton className="h-[10px] w-20" />
                <Skeleton className="h-6 w-24" />
              </div>
            </div>
          ))}
        </div>

        {/* 2-Column Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Left: Refund Account Card (col-span-1) */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
              <Skeleton className="h-5 w-40 mb-4" />
              <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 flex items-center gap-4 mb-4">
                <Skeleton className="w-10 h-10 rounded-full" circle />
                <div className="space-y-1.5 flex-1">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-3 w-16" />
                </div>
              </div>
              <Skeleton className="h-10 w-full rounded-xl mt-2" />
            </div>
            
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
              <Skeleton className="h-5 w-40 mb-4" />
              <Skeleton className="h-10 w-full rounded-xl" />
            </div>
          </div>

          {/* Right: Transaction Table (col-span-2) */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl border border-slate-200/70 overflow-hidden shadow-sm">
              {/* Header / Tabs */}
              <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-50/50">
                <div className="flex gap-2">
                  <Skeleton className="h-9 w-24 rounded-lg" />
                  <Skeleton className="h-9 w-24 rounded-lg" />
                </div>
                <Skeleton className="h-9 w-48 rounded-lg" />
              </div>

              {/* List */}
              <div className="p-4 sm:p-5 space-y-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="flex items-center justify-between p-3 sm:p-4 rounded-xl border border-slate-100 hover:border-slate-200">
                    <div className="flex items-center gap-4 flex-1">
                      <Skeleton className="w-10 h-10 rounded-full shrink-0" circle />
                      <div className="space-y-1.5">
                        <Skeleton className="h-4 w-48" />
                        <div className="flex gap-2">
                          <Skeleton className="h-3 w-20" />
                          <Skeleton className="h-3 w-20" />
                        </div>
                      </div>
                    </div>
                    <div className="text-right space-y-1.5 shrink-0 ml-4">
                      <Skeleton className="h-4 w-16 ml-auto" />
                      <Skeleton className="h-5 w-20 rounded-full ml-auto" />
                    </div>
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
