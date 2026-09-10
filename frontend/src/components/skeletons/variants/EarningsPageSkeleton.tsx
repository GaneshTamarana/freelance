"use client";

import React from "react";
import { Skeleton } from "../Skeleton";
import { Wallet } from "lucide-react";

/**
 * EarningsPageSkeleton
 * Matches: /seller/earnings
 * Layout: Page header → 4 stat cards in grid → 2-column layout (transactions + payout account)
 */
export function EarningsPageSkeleton() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] font-sans text-slate-900 overflow-x-hidden">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 pt-[96px] pb-20 space-y-6">

        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Earnings &amp; Finances
            </h1>
            <p className="text-xs sm:text-sm font-medium text-slate-500 mt-1">
              Manage your income, withdraw funds, and view transaction history.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              className="h-10 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs transition-all shadow-sm shadow-blue-500/20 flex items-center justify-center gap-2 cursor-pointer active:scale-95"
            >
              <Wallet size={16} strokeWidth={2} />
              Withdraw Funds
            </button>
          </div>
        </div>

        {/* 4 Stat / Balance Cards (StatCardWrapper grid) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5 lg:gap-6">
          {[1, 2, 3, 4].map((_, i) => (
            <div
              key={i}
              className="rounded-xl border border-slate-200/70 bg-white shadow-sm px-3 sm:px-4 py-3 flex flex-col justify-between min-h-[80px] min-w-0"
            >
              <div className="flex items-center justify-between mb-3">
                <Skeleton className="w-6 h-6 rounded-md" rounded="rounded-md" />
                {i === 1 && <Skeleton className="h-[18px] w-12 rounded-full" />}
                {i === 2 && <Skeleton className="h-[18px] w-14 rounded-full" />}
              </div>
              <div className="space-y-1.5">
                <Skeleton className="h-[10px] w-20" />
                <Skeleton className="h-6 w-24" />
                <Skeleton className="h-[10px] w-28" />
              </div>
            </div>
          ))}
        </div>

        {/* Two-Column Main Content Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8 items-start">
          
          {/* LEFT COLUMN: Transactions Table (~2/3 width) */}
          <div className="lg:col-span-2 bg-white border border-slate-200/70 rounded-2xl shadow-xs overflow-hidden">
            {/* Filter & Controls Header Bar */}
            <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                {/* Tabs */}
                <div className="flex items-center gap-2">
                  <Skeleton className="h-7 w-20 rounded-md" />
                  <Skeleton className="h-7 w-20 rounded-md" />
                </div>
                <div className="h-4 w-px bg-slate-200 hidden sm:block mx-1" />
                {/* Dropdowns */}
                <Skeleton className="h-7 w-24 rounded-md" />
                <Skeleton className="h-7 w-32 rounded-md" />
              </div>
              {/* Search Box */}
              <div className="w-full md:w-56">
                <Skeleton className="h-9 w-full rounded-xl" />
              </div>
            </div>

            {/* Table Content */}
            <div className="p-4 sm:p-5">
              {/* Column Headers */}
              <div className="hidden sm:grid grid-cols-12 gap-3 px-3 py-2 mb-3">
                <Skeleton className="col-span-3 h-3" />
                <Skeleton className="col-span-4 h-3" />
                <Skeleton className="col-span-2 h-3" />
                <Skeleton className="col-span-2 h-3" />
                <Skeleton className="col-span-1 h-3" />
              </div>

              {/* Rows List */}
              <div className="space-y-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="flex items-center justify-between p-3 border border-slate-100 rounded-xl">
                    <div className="flex items-center gap-3 w-1/3">
                      <Skeleton className="w-9 h-9 rounded-full" circle />
                      <div className="space-y-1.5 flex-1">
                        <Skeleton className="h-3 w-2/3" />
                        <Skeleton className="h-2.5 w-1/2" />
                      </div>
                    </div>
                    <Skeleton className="h-5 w-16 rounded-full" />
                    <Skeleton className="h-4 w-16" />
                    <Skeleton className="h-8 w-8 rounded-lg" rounded="rounded-lg" />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Payout Account Card (~1/3 width) */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-[20px] border border-slate-200 p-5 shadow-[0_2px_8px_rgba(0,0,0,0.02)]">
              <Skeleton className="h-5 w-32 mb-4" />
              <div className="border border-slate-100 bg-slate-50 rounded-xl p-4 mb-4">
                <div className="flex items-center gap-3">
                  <Skeleton className="w-10 h-10 rounded-xl" />
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-3 w-32" />
                  </div>
                </div>
              </div>
              <Skeleton className="h-10 w-full rounded-xl" />
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
