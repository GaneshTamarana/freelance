"use client";

import React from "react";
import { Skeleton } from "../Skeleton";

/**
 * ContractCardListSkeleton
 * Matches: /seller/contracts
 * Layout: 2-column (contract list left + contract detail right)
 * Each list item: contract title + contract number + client name + amount + date
 * Detail panel: status badge + contract title + action buttons + tab navigation + content
 */
export function ContractCardListSkeleton({ withLayout = true }: { withLayout?: boolean }) {
  const content = (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left: Contract List (4 cols) */}
      <div className="lg:col-span-4 space-y-3">
        <Skeleton className="h-3 w-28 mb-1" />
        <div className="space-y-2.5">
          {Array.from({ length: 5 }).map((_, i) => (
            <ContractListItemSkeleton key={i} selected={i === 0} />
          ))}
        </div>
      </div>

      {/* Right: Contract Detail Panel (8 cols) */}
      <div className="lg:col-span-8">
        <ContractDetailSkeleton />
      </div>
    </div>
  );

  if (!withLayout) return content;

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-slate-800 font-plus-jakarta pt-28 pb-16 px-4 sm:px-8 lg:px-12">
      <div className="max-w-[1400px] mx-auto space-y-6">
        
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Seller Contracts</h1>
            <p className="text-sm text-slate-500 mt-1">Review active contracts, earnings, and completed milestone sheets</p>
          </div>
        </div>

        {/* Tab Filters */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200/60 pb-px">
          {(['active', 'completed', 'disputed', 'archived'] as const).map((tab) => {
            return (
              <button
                key={tab}
                className={`px-4 py-2.5 text-xs font-black uppercase tracking-wider border-b-2 transition-all cursor-not-allowed bg-transparent border-transparent text-slate-400 pb-3`}
              >
                {tab} (0)
              </button>
            );
          })}
        </div>

        {content}
      </div>
    </div>
  );
}

function ContractListItemSkeleton({ selected }: { selected?: boolean }) {
  return (
    <div
      className={`w-full p-4 rounded-2xl border flex flex-col gap-2.5 ${
        selected
          ? "bg-indigo-50/20 border-indigo-200/70"
          : "bg-white border-slate-200/60"
      }`}
    >
      {/* Title + Amount Row */}
      <div className="flex justify-between items-start gap-2">
        <div className="space-y-1 min-w-0">
          <Skeleton className="h-3.5 w-36" />
          <Skeleton className="h-3 w-24" />
        </div>
        <Skeleton className="h-4 w-14 shrink-0" />
      </div>

      {/* Client + Date Row */}
      <div className="flex justify-between items-center gap-2">
        <div className="flex items-center gap-1.5">
          <Skeleton className="h-3 w-3" circle />
          <Skeleton className="h-3 w-28" />
        </div>
        <Skeleton className="h-3 w-10" />
      </div>
    </div>
  );
}

function ContractDetailSkeleton() {
  return (
    <div className="bg-white border border-slate-200/80 rounded-3xl shadow-sm overflow-hidden flex flex-col">
      {/* Contract Header */}
      <div className="p-6 md:p-8 bg-slate-50/70 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Skeleton className="h-5 w-16 rounded-full" />
            <Skeleton className="h-4 w-24" />
          </div>
          <Skeleton className="h-6 w-56" />
        </div>
        <div className="flex items-center gap-3">
          <Skeleton className="h-10 w-28 rounded-xl" />
          <Skeleton className="h-10 w-32 rounded-xl" />
          <Skeleton className="h-10 w-10 rounded-xl" />
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-1 px-6 pt-4 border-b border-slate-100">
        {["Agreement", "Payment", "Milestones", "Attachments", "Activity"].map((tab) => (
          <Skeleton key={tab} className="h-8 w-20 rounded-t-lg rounded-b-none" rounded="rounded-t-lg rounded-b-none" />
        ))}
      </div>

      {/* Content Body */}
      <div className="p-6 md:p-8 space-y-6">
        {/* Parties Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[1, 2].map((i) => (
            <div key={i} className="bg-slate-50 rounded-2xl p-4 space-y-3">
              <Skeleton className="h-3.5 w-20" />
              <div className="flex items-center gap-3">
                <Skeleton className="w-10 h-10" circle />
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-3 w-20" />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Financial Summary */}
        <div className="bg-slate-50 rounded-2xl p-5 space-y-3">
          <Skeleton className="h-4 w-36" />
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex justify-between items-center">
              <Skeleton className="h-3.5 w-40" />
              <Skeleton className="h-3.5 w-20" />
            </div>
          ))}
        </div>

        {/* Scope of Work */}
        <div className="space-y-3">
          <Skeleton className="h-4 w-32" />
          <div className="space-y-2">
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3.5 w-3/4" />
          </div>
        </div>
      </div>
    </div>
  );
}
