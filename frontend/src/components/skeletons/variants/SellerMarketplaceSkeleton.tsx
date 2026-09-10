import React from "react";
import { Search } from "lucide-react";

export function SellerMarketplaceSkeleton() {
  return (
    <div className="w-full bg-[#FBFCFF] dark:bg-zinc-950 font-plus-jakarta min-h-screen pb-20 overflow-x-hidden">
      {/* 1. Hero Section Skeleton */}
      <div className="bg-[#F4F7FB] dark:bg-zinc-900/60 relative overflow-hidden">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 pt-20 sm:pt-24 lg:pt-20 pb-8 relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-16 items-center">
          <div className="w-full lg:col-span-6 flex flex-col items-center lg:items-start space-y-4">
            {/* Title Skeleton */}
            <div className="h-10 sm:h-12 w-3/4 max-w-md bg-slate-200 dark:bg-zinc-800 rounded-xl animate-pulse" />
            <div className="h-10 sm:h-12 w-1/2 max-w-xs bg-slate-200 dark:bg-zinc-800 rounded-xl animate-pulse" />
            
            {/* Subtitle Skeleton */}
            <div className="h-4 w-full max-w-sm bg-slate-200 dark:bg-zinc-800 rounded-md animate-pulse mt-2" />
            
            {/* Search Bar Skeleton */}
            <div className="w-full max-w-xl bg-white dark:bg-zinc-900 rounded-2xl sm:rounded-full border border-slate-200 dark:border-zinc-800 p-2 flex items-center gap-3 shadow-xs mt-2">
              <Search className="w-5 h-5 text-slate-300 dark:text-zinc-600 ml-3 shrink-0" />
              <div className="h-5 w-48 bg-slate-100 dark:bg-zinc-800 rounded-md animate-pulse" />
              <div className="ml-auto h-10 w-28 bg-blue-600/40 rounded-xl sm:rounded-full animate-pulse" />
            </div>

            {/* Trending Tags Skeleton */}
            <div className="flex items-center gap-2 pt-2">
              <div className="h-4 w-16 bg-slate-200 dark:bg-zinc-800 rounded-md animate-pulse" />
              <div className="h-7 w-24 bg-slate-200 dark:bg-zinc-800 rounded-full animate-pulse" />
              <div className="h-7 w-20 bg-slate-200 dark:bg-zinc-800 rounded-full animate-pulse" />
              <div className="h-7 w-20 bg-slate-200 dark:bg-zinc-800 rounded-full animate-pulse" />
            </div>
          </div>

          {/* Hero Right Image Placeholder */}
          <div className="hidden lg:flex lg:col-span-6 w-full h-[380px] justify-center items-center">
            <div className="w-full h-full bg-slate-200/60 dark:bg-zinc-800/60 rounded-3xl animate-pulse" />
          </div>
        </div>
      </div>

      {/* Sticky Category Bar Skeleton */}
      <div className="border-b border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 sticky top-[72px] z-40 w-full">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-3.5 flex items-center gap-3 overflow-hidden">
          <div className="h-9 w-28 bg-blue-600/40 rounded-full animate-pulse shrink-0" />
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-9 w-28 bg-slate-100 dark:bg-zinc-800 rounded-full animate-pulse shrink-0" />
          ))}
        </div>
      </div>

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-10 space-y-12">
        {/* Section: Continue Working */}
        <section>
          <div className="flex justify-between items-end mb-6">
            <div className="space-y-2">
              <div className="h-7 w-48 bg-slate-200 dark:bg-zinc-800 rounded-lg animate-pulse" />
              <div className="h-4 w-64 bg-slate-100 dark:bg-zinc-800 rounded-md animate-pulse" />
            </div>
            <div className="h-4 w-20 bg-slate-200 dark:bg-zinc-800 rounded-md animate-pulse" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-5 h-[240px] animate-pulse flex flex-col justify-between">
                <div className="flex justify-between">
                  <div className="w-10 h-10 bg-slate-200 dark:bg-zinc-800 rounded-full" />
                  <div className="w-20 h-6 bg-slate-100 dark:bg-zinc-800 rounded-full" />
                </div>
                <div className="w-3/4 h-5 bg-slate-200 dark:bg-zinc-800 rounded" />
                <div className="w-full h-2 bg-slate-100 dark:bg-zinc-800 rounded-full" />
                <div className="w-full h-10 bg-slate-200 dark:bg-zinc-800 rounded-xl" />
              </div>
            ))}
          </div>
        </section>

        {/* Section: Recommended for You */}
        <section>
          <div className="flex justify-between items-end mb-6">
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <div className="h-7 w-56 bg-slate-200 dark:bg-zinc-800 rounded-lg animate-pulse" />
                <div className="h-5 w-20 bg-emerald-100 dark:bg-emerald-950/30 rounded-full animate-pulse" />
              </div>
              <div className="h-4 w-72 bg-slate-100 dark:bg-zinc-800 rounded-md animate-pulse" />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 h-[260px] animate-pulse flex flex-col justify-between">
                <div className="flex justify-between">
                  <div className="flex gap-3">
                    <div className="w-10 h-10 bg-slate-200 dark:bg-zinc-800 rounded-full" />
                    <div className="space-y-2">
                      <div className="w-24 h-4 bg-slate-200 dark:bg-zinc-800 rounded" />
                      <div className="w-16 h-3 bg-slate-100 dark:bg-zinc-800 rounded" />
                    </div>
                  </div>
                  <div className="w-5 h-5 bg-slate-200 dark:bg-zinc-800 rounded" />
                </div>
                <div className="w-full h-5 bg-slate-200 dark:bg-zinc-800 rounded" />
                <div className="w-4/5 h-4 bg-slate-100 dark:bg-zinc-800 rounded" />
                <div className="flex gap-2">
                  <div className="w-16 h-6 bg-slate-100 dark:bg-zinc-800 rounded-md" />
                  <div className="w-20 h-6 bg-slate-100 dark:bg-zinc-800 rounded-md" />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Section: Featured Client Projects */}
        <section>
          <div className="flex justify-between items-end mb-6">
            <div className="space-y-2">
              <div className="h-7 w-52 bg-slate-200 dark:bg-zinc-800 rounded-lg animate-pulse" />
              <div className="h-4 w-64 bg-slate-100 dark:bg-zinc-800 rounded-md animate-pulse" />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-5 h-[210px] animate-pulse flex flex-col justify-between">
                <div className="flex gap-3">
                  <div className="w-10 h-10 bg-slate-200 dark:bg-zinc-800 rounded-full" />
                  <div className="space-y-2">
                    <div className="w-32 h-3 bg-slate-100 dark:bg-zinc-800 rounded" />
                    <div className="w-48 h-4 bg-slate-200 dark:bg-zinc-800 rounded" />
                  </div>
                </div>
                <div className="flex gap-2">
                  <div className="w-16 h-5 bg-slate-100 dark:bg-zinc-800 rounded-md" />
                  <div className="w-20 h-5 bg-slate-100 dark:bg-zinc-800 rounded-md" />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Section: Recently Posted */}
        <section>
          <div className="flex justify-between items-end mb-6">
            <div className="space-y-2">
              <div className="h-7 w-44 bg-slate-200 dark:bg-zinc-800 rounded-lg animate-pulse" />
              <div className="h-4 w-56 bg-slate-100 dark:bg-zinc-800 rounded-md animate-pulse" />
            </div>
          </div>
          <div className="flex flex-col gap-4">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-5 h-[110px] animate-pulse flex items-center justify-between">
                <div className="flex items-center gap-4 w-full">
                  <div className="w-10 h-10 bg-slate-200 dark:bg-zinc-800 rounded-full shrink-0" />
                  <div className="space-y-2 w-full">
                    <div className="w-48 h-4 bg-slate-200 dark:bg-zinc-800 rounded" />
                    <div className="w-64 h-3 bg-slate-100 dark:bg-zinc-800 rounded" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Section: Recommended Clients */}
        <section>
          <div className="mb-6 space-y-2">
            <div className="h-7 w-48 bg-slate-200 dark:bg-zinc-800 rounded-lg animate-pulse" />
            <div className="h-4 w-64 bg-slate-100 dark:bg-zinc-800 rounded-md animate-pulse" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 animate-pulse flex flex-col items-center h-[250px] justify-between">
                <div className="w-14 h-14 bg-slate-200 dark:bg-zinc-800 rounded-full" />
                <div className="w-32 h-5 bg-slate-200 dark:bg-zinc-800 rounded" />
                <div className="w-20 h-3 bg-slate-100 dark:bg-zinc-800 rounded" />
                <div className="w-full h-9 bg-slate-100 dark:bg-zinc-800 rounded-xl" />
              </div>
            ))}
          </div>
        </section>

        {/* Section: Popular Skills */}
        <section>
          <div className="mb-6 space-y-2">
            <div className="h-7 w-52 bg-slate-200 dark:bg-zinc-800 rounded-lg animate-pulse" />
            <div className="h-4 w-64 bg-slate-100 dark:bg-zinc-800 rounded-md animate-pulse" />
          </div>
          <div className="flex flex-wrap gap-2.5 sm:gap-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="w-28 h-9 bg-slate-100 dark:bg-zinc-800 rounded-full animate-pulse" />
            ))}
          </div>
        </section>

        {/* Section: CTA Banner Placeholder */}
        <section className="w-full">
          <div className="bg-slate-900 dark:bg-zinc-900 w-full rounded-3xl p-8 sm:p-12 h-[260px] animate-pulse flex flex-col items-center justify-center space-y-4">
            <div className="w-32 h-6 bg-slate-800 dark:bg-zinc-800 rounded-full" />
            <div className="w-3/4 max-w-md h-8 bg-slate-800 dark:bg-zinc-800 rounded-xl" />
            <div className="w-1/2 max-w-sm h-4 bg-slate-800 dark:bg-zinc-800 rounded-md" />
          </div>
        </section>
      </div>
    </div>
  );
}
