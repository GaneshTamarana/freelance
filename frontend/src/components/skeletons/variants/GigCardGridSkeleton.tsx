"use client";

import React from "react";
import { Skeleton } from "../Skeleton";

import { Search, Plus, ChevronDown } from "lucide-react";

/**
 * GigCardGridSkeleton
 * Matches: /seller/gigs (My Gigs page) and /client/saved
 */
export function GigCardGridSkeleton({ count = 8, title = "Service Management" }: { count?: number; title?: string }) {
  const isSavedPage = title.includes("Saved");
  return (
    <div className="min-h-screen bg-white font-sans text-[#0A0A0A]">
      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 pt-[84px] pb-24">
        {/* ── Header ── */}
        <div className="flex items-center justify-between mb-6">
          <Skeleton className="h-7 w-48 rounded-lg" />
          {!isSavedPage && (
            <Skeleton className="h-10 w-28 rounded-xl" />
          )}
        </div>

        {/* ── Filter Bar ── */}
        <div className="flex items-center justify-between mb-6 border-b border-gray-100 dark:border-zinc-800 pb-4">
          <Skeleton className="h-9 w-64 rounded-xl" />
          
          {!isSavedPage && (
            <div className="flex items-center gap-2">
              <Skeleton className="h-8 w-16 rounded-lg" />
              <Skeleton className="h-8 w-16 rounded-lg" />
              <Skeleton className="h-8 w-16 rounded-lg" />
            </div>
          )}
        </div>

        {/* ── Grid ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {Array.from({ length: count }).map((_, i) => (
            <GigCardSkeleton key={i} />
          ))}
        </div>
      </main>
    </div>
  );
}

/**
 * Single Gig Card Skeleton
 */
export function GigCardSkeleton() {
  return (
    <div className="group flex flex-col bg-white rounded-lg overflow-hidden border border-gray-100 shadow-sm">
      {/* Image Area - Full Width Cover */}
      <div className="h-[160px] relative overflow-hidden bg-slate-50">
        <Skeleton className="absolute inset-0 w-full h-full rounded-none" rounded="rounded-none" />

        {/* Minimal Status Pill */}
        <div className="absolute top-3 left-3">
          <Skeleton className="h-[22px] w-[60px] rounded-full bg-white/20" />
        </div>
      </div>

      {/* Details */}
      <div className="p-4 flex flex-col">
        <div className="space-y-1 mb-3 mt-1">
          <Skeleton className="h-[13px] w-full" />
          <Skeleton className="h-[13px] w-[80%]" />
        </div>

        <div className="flex flex-col gap-1 mt-1">
          <Skeleton className="h-2 w-16" />
          <Skeleton className="h-5 w-20" />
        </div>
      </div>
    </div>
  );
}
