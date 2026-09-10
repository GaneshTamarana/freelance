"use client";

import React from "react";
import { Skeleton } from "../Skeleton";
import { LayoutDashboard, TrendingUp, Users, Wallet, Sparkles } from "lucide-react";

/**
 * SellerAnalyticsSkeleton
 * Matches: /seller/analytics (Seller Dashboard)
 */
export function SellerAnalyticsSkeleton() {
  return (
    <div className="min-h-screen bg-background text-foreground font-plus-jakarta">
      <div className="pt-[72px] w-full max-w-full">
        <div className="w-full bg-[#F9FAFB] min-h-screen overflow-x-hidden">
          <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 pt-4 pb-24">
            
            {/* ── Seller Header (Static HTML representation) ── */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 md:gap-8 mb-8 md:mb-10 w-full">
                <div className="flex items-center gap-4">
                    <div className="relative shrink-0">
                        <div className="w-14 h-14 md:w-[68px] md:h-[68px] rounded-2xl overflow-hidden border-2 border-white shadow-md bg-gray-100 flex items-center justify-center">
                            <Skeleton className="w-full h-full" />
                        </div>
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Skeleton className="h-5 w-32" />
                        <div className="flex items-center flex-wrap gap-2">
                            <Skeleton className="h-[18px] w-16 rounded-md" />
                            <Skeleton className="hidden sm:block h-[12px] w-24" />
                        </div>
                    </div>
                </div>
            </div>

            {/* ── Dashboard Tabs (Static HTML representation) ── */}
            <div className="w-full mb-6 md:mb-8">
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-1 border-b border-gray-100">
                    <button className="relative shrink-0 flex items-center gap-2 px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-[#6366F1]">
                        <LayoutDashboard size={14} strokeWidth={2.5} />
                        <span className="hidden sm:block">Overview</span>
                        <span className="sm:hidden text-[10px]">Over</span>
                        <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#6366F1] rounded-full" />
                    </button>
                    <button className="relative shrink-0 flex items-center gap-2 px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                        <TrendingUp size={14} strokeWidth={2.5} />
                        <span className="hidden sm:block">Performance</span>
                        <span className="sm:hidden text-[10px]">Perf</span>
                    </button>
                    <button className="relative shrink-0 flex items-center gap-2 px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                        <Users size={14} strokeWidth={2.5} />
                        <span className="hidden sm:block">Clients</span>
                        <span className="sm:hidden text-[10px]">Clie</span>
                    </button>
                    <button className="relative shrink-0 flex items-center gap-2 px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                        <Wallet size={14} strokeWidth={2.5} />
                        <span className="hidden sm:block">Finance</span>
                        <span className="sm:hidden text-[10px]">Fina</span>
                    </button>
                    <button className="relative shrink-0 flex items-center gap-2 px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                        <Sparkles size={14} strokeWidth={2.5} />
                        <span className="hidden sm:block">Insights</span>
                        <span className="sm:hidden text-[10px]">Insi</span>
                        <span className="hidden sm:flex items-center px-1.5 py-0.5 bg-indigo-100 text-indigo-600 text-[8px] font-black rounded-md">
                            AI
                        </span>
                    </button>
                </div>
            </div>

            {/* ── Overview Tab ── */}
            <div className="space-y-6 md:space-y-8">
                {/* Financial Overview */}
                <section>
                    <div className="flex flex-col gap-0.5 mb-4 md:mb-5">
                        <Skeleton className="h-5 w-32 mb-1" />
                        <Skeleton className="h-3 w-28" />
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-5">
                        {Array.from({ length: 4 }).map((_, i) => (
                            <div key={i} className="bg-white rounded-2xl p-4 md:p-5 border border-gray-100 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
                                <div className="flex items-center gap-2.5 mb-3 md:mb-4">
                                    <Skeleton className="w-8 h-8 rounded-lg" />
                                    <Skeleton className="h-3 w-16" />
                                </div>
                                <Skeleton className="h-7 w-24" />
                            </div>
                        ))}
                    </div>
                </section>

                {/* Revenue Analytics */}
                <section>
                    <div className="flex flex-col gap-0.5 mb-4 md:mb-5">
                        <Skeleton className="h-5 w-32 mb-1" />
                        <Skeleton className="h-3 w-28" />
                    </div>
                    <div className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-4 md:gap-6 items-start">
                        {/* Chart Area */}
                        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-[0_2px_12px_rgba(0,0,0,0.02)] h-[400px]">
                            <Skeleton className="w-full h-full rounded-xl" rounded="rounded-xl" />
                        </div>
                        {/* Insights */}
                        <div className="bg-gradient-to-b from-indigo-50/50 to-white border border-indigo-100/60 rounded-2xl p-5 shadow-[0_2px_12px_rgba(0,0,0,0.02)] h-[400px]">
                            <Skeleton className="w-full h-full rounded-xl" rounded="rounded-xl" />
                        </div>
                    </div>
                </section>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
