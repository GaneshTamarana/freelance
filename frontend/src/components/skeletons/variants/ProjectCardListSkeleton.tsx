"use client";

import React from "react";
import { Skeleton } from "../Skeleton";
import { usePathname } from "next/navigation";

import { Plus, Search, ChevronDown, SlidersHorizontal } from "lucide-react";

/**
 * ProjectCardListSkeleton
 * Matches: /seller/saved-projects AND /client/projects
 * Uses usePathname to render the correct layout structure for each.
 */
export function ProjectCardListSkeleton({ count = 4 }: { count?: number }) {
  const pathname = usePathname();
  const isClientPage = pathname?.includes("/client/projects");

  if (isClientPage) {
    return (
      <div className="min-h-screen bg-[#FBFCFF] dark:bg-zinc-950 text-slate-800 font-plus-jakarta pb-8">
        <main className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 pt-4 sm:pt-6">
          {/* Standardized Header Block */}
          <div className="pb-5 border-b border-slate-200/80 dark:border-zinc-800 mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-zinc-50 tracking-tight">Posted Projects</h1>
              <p className="text-body-sm text-slate-500 dark:text-zinc-400 font-medium mt-1">
                Manage your posted projects, track proposals, and launch workrooms.
              </p>
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button className="flex-1 sm:flex-none h-10 flex items-center justify-center gap-1.5 px-4 bg-[#6941C6] text-white rounded-md font-bold text-sm shadow-2xs cursor-not-allowed">
                <Plus size={15} strokeWidth={2.5} />
                <span>New Project</span>
              </button>
              <button className="h-10 px-3.5 flex items-center gap-2 rounded-md border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 text-sm font-bold shadow-2xs cursor-not-allowed shrink-0">
                <SlidersHorizontal size={15} className="text-slate-500 shrink-0" />
                <span>All Posts</span>
                <ChevronDown size={14} className="text-slate-500" />
              </button>
            </div>
          </div>

          {/* Clean 2-Column Card Grid Skeleton */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
            {Array.from({ length: count }).map((_, i) => (
              <ClientProjectCardSkeleton key={i} />
            ))}
          </div>
        </main>
      </div>
    );
  }

  // Seller Saved Projects layout
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 font-plus-jakarta text-slate-800">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 pt-6 sm:pt-8 pb-12">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-zinc-50 tracking-tight">Saved Projects</h1>
          <div className="w-full sm:max-w-xs shrink-0 relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input 
              type="text" 
              placeholder="Search saved projects..." 
              className="w-full pl-9 pr-4 h-10 text-sm text-gray-900 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-md outline-none cursor-not-allowed"
              disabled
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
          {Array.from({ length: count }).map((_, i) => (
            <SellerSavedProjectCardSkeleton key={i} />
          ))}
        </div>
      </div>
    </div>
  );
}

export function ClientProjectCardSkeleton() {
  return (
    <div className="bg-white dark:bg-zinc-950 rounded-xl p-5 sm:p-6 border border-slate-200/80 dark:border-zinc-800 shadow-xs flex flex-col justify-between animate-pulse">
      <div>
        {/* Top row */}
        <div className="flex items-center justify-between gap-2 mb-3.5 flex-wrap">
          <div className="flex items-center gap-2">
            <Skeleton className="h-6 w-16 rounded-md" />
            <Skeleton className="h-6 w-36 rounded-md" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-4 w-16 rounded-full" />
            <Skeleton className="h-4 w-24 rounded" />
          </div>
        </div>

        {/* Title */}
        <div className="mb-2 space-y-1.5">
          <Skeleton className="h-6 w-4/5 rounded-md" />
          <Skeleton className="h-4 w-32 rounded-md" />
        </div>

        {/* Description */}
        <div className="space-y-1.5 mb-4 mt-3">
          <Skeleton className="h-4 w-full rounded" />
          <Skeleton className="h-4 w-5/6 rounded" />
        </div>

        {/* Skill tags */}
        <div className="flex items-center flex-wrap gap-2 mb-4">
          <Skeleton className="h-6 w-20 rounded-md" />
          <Skeleton className="h-6 w-24 rounded-md" />
          <Skeleton className="h-6 w-16 rounded-md" />
        </div>
      </div>

      <div>
        <div className="h-px bg-slate-100 dark:bg-zinc-800/80 mb-4" />
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex items-center gap-6">
            <div className="space-y-1">
              <Skeleton className="h-5 w-16 rounded" />
              <Skeleton className="h-3 w-10 rounded" />
            </div>
            <div className="space-y-1">
              <Skeleton className="h-5 w-14 rounded" />
              <Skeleton className="h-3 w-12 rounded" />
            </div>
            <div className="space-y-1">
              <Skeleton className="h-5 w-14 rounded" />
              <Skeleton className="h-3 w-10 rounded" />
            </div>
          </div>
          <div className="flex flex-col items-end gap-2 shrink-0">
            <Skeleton className="h-4 w-20 rounded" />
            <div className="flex items-center gap-2">
              <Skeleton className="h-9 w-16 rounded-md" />
              <Skeleton className="h-9 w-28 rounded-md" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SellerSavedProjectCardSkeleton() {
  return (
    <div className="bg-white dark:bg-zinc-950 rounded-xl p-5 sm:p-6 border border-slate-200/80 dark:border-zinc-800 shadow-xs flex flex-col justify-between animate-pulse">
      <div>
        <div className="flex justify-between items-start gap-4 mb-3">
          <div className="flex items-center gap-3">
            <Skeleton className="w-8 h-8 rounded-full shrink-0" circle />
            <div className="flex flex-col gap-1.5">
              <Skeleton className="h-5 w-44 rounded" />
              <Skeleton className="h-3 w-20 rounded" />
            </div>
          </div>
          <Skeleton className="w-8 h-8 rounded-md shrink-0" />
        </div>

        <div className="space-y-1.5 mt-2 mb-4">
          <Skeleton className="h-4 w-full rounded" />
          <Skeleton className="h-4 w-4/5 rounded" />
        </div>

        <div className="flex flex-wrap gap-1.5 mb-4">
          <Skeleton className="h-6 w-16 rounded-md" />
          <Skeleton className="h-6 w-20 rounded-md" />
          <Skeleton className="h-6 w-24 rounded-md" />
        </div>
      </div>

      <div>
        <div className="h-px bg-slate-100 dark:bg-zinc-800 w-full mb-4" />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-5">
            <div className="flex flex-col gap-1">
              <Skeleton className="h-3 w-10" />
              <Skeleton className="h-5 w-16" />
            </div>
            <div className="w-px h-7 bg-slate-100 dark:bg-zinc-800" />
            <div className="flex flex-col gap-1">
              <Skeleton className="h-3 w-10" />
              <Skeleton className="h-5 w-14" />
            </div>
          </div>
          <Skeleton className="h-9 w-28 rounded-md" />
        </div>
      </div>
    </div>
  );
}
