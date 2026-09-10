"use client";

import React from "react";
import { Skeleton } from "../Skeleton";
import { ShoppingBag, SlidersHorizontal, ChevronDown } from "lucide-react";

/**
 * OrderCardListSkeleton
 * Matches: /seller/orders AND /client/orders inside their content areas.
 * Layout: 2 sections, each with a header and a list of order cards.
 */
export function OrderCardListSkeleton({ count = 2, inline = false }: { count?: number; inline?: boolean }) {
  const content = (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5 pb-16 w-full">
      {Array.from({ length: count }).map((_, i) => (
        <OrderCardSkeleton key={i} />
      ))}
    </div>
  );

  if (inline) {
    return content;
  }

  return (
    <div className="min-h-screen bg-[#F8F9FA] font-plus-jakarta text-gray-900">
      <main className="max-w-[1400px] mx-auto px-4 sm:px-6 md:px-8 pt-24 pb-24">
        {/* Figma Design Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8 bg-white border border-gray-100 p-5 rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.01)]">
            <div className="flex items-center gap-4">
                {/* Blue Shopping Bag Icon Container */}
                <div className="size-12 rounded-xl bg-[#EFF6FF] border border-[#DBEAFE] flex items-center justify-center shadow-sm">
                    <ShoppingBag className="w-5 h-5 text-[#2563EB]" />
                </div>
                
                <div className="flex flex-col">
                    <h1 className="text-xl md:text-2xl font-black text-gray-900 tracking-tight leading-none">Orders</h1>
                    <p className="text-xs text-gray-400 font-semibold mt-1.5 leading-none">
                        Manage and track all your freelance orders in one place.
                    </p>
                </div>
            </div>

            {/* Filter Dropdown */}
            <div className="relative self-start sm:self-center">
                <button
                    className="h-10 px-4 bg-white border border-gray-200 text-gray-700 font-bold text-xs flex items-center gap-2 rounded-xl transition-all cursor-not-allowed shadow-sm opacity-70"
                >
                    <SlidersHorizontal size={14} className="text-gray-400" />
                    <span>All Requests</span>
                    <ChevronDown size={14} className="text-gray-400" />
                </button>
            </div>
        </div>
        {content}
      </main>
    </div>
  );
}

/**
 * Matches the structure of ActiveOrderCard.tsx
 */
function OrderCardSkeleton() {
  return (
    <div className="bg-white border border-gray-100 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-[0_2px_8px_rgba(0,0,0,0.01)]">
      {/* Client Column */}
      <div className="flex items-center gap-3 min-w-[200px]">
        <Skeleton className="size-10 rounded-full shrink-0" circle />
        <div className="flex flex-col min-w-0 gap-1 mt-1">
          <Skeleton className="h-[12px] w-24" />
          <Skeleton className="h-[9px] w-12" />
        </div>
      </div>

      {/* Project Title Block & Status Badge */}
      <div className="flex-1 min-w-0 flex items-center gap-3">
        <Skeleton className="h-[13px] w-48" />
        <Skeleton className="h-[18px] w-20 rounded-md shrink-0" />
      </div>

      {/* Detail Fields Area */}
      <div className="flex flex-wrap md:flex-nowrap items-center gap-6 md:gap-8 shrink-0">
        {/* Budget */}
        <div className="flex flex-col min-w-[90px] gap-1">
          <Skeleton className="h-[9px] w-12" />
          <Skeleton className="h-[12px] w-16" />
        </div>

        {/* Due Date */}
        <div className="flex flex-col min-w-[90px] gap-1">
          <Skeleton className="h-[9px] w-14" />
          <Skeleton className="h-[12px] w-20" />
        </div>

        {/* Progress Bar Column */}
        <div className="flex flex-col min-w-[130px]">
          <div className="flex justify-between items-center mb-1">
            <Skeleton className="h-[9px] w-16" />
            <Skeleton className="h-[9px] w-8" />
          </div>
          <Skeleton className="h-1.5 w-full rounded-full" />
        </div>

        {/* Deliverable/Comments count indicators */}
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-[52px] rounded-lg" />
          <Skeleton className="h-9 w-[52px] rounded-lg" />
        </div>
      </div>
    </div>
  );
}
