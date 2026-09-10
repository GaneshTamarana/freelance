"use client";

import React from "react";
import { Skeleton } from "../Skeleton";

/**
 * ServiceDetailSkeleton
 * Matches: /service/[id] (Gig Detail Page)
 * Layout: sticky header → 2-col grid (main: seller info + title + gallery + tabs | sidebar: pricing card + seller card)
 * Pixel-perfect shimmer upgrade from the existing animate-pulse inline version.
 */
export function ServiceDetailSkeleton() {
  return (
    <div className="w-full">
      <div className="py-2">
        <main className="max-w-[1440px] mx-auto pt-6 sm:pt-8 pb-16 px-4 sm:px-6 md:px-8 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6 md:gap-10">

          {/* ─── Left / Main Column ─── */}
          <div className="space-y-6">

            {/* Seller Identity + Gig Title Card */}
            <div className="bg-white rounded-2xl md:rounded-3xl p-5 sm:p-7 md:p-9 border border-black/5">
              {/* Seller Row */}
              <div className="flex items-center gap-4 mb-6">
                <Skeleton className="w-12 h-12 shrink-0" circle />
                <div className="space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-24" />
                </div>
              </div>

              {/* Gig Title */}
              <Skeleton className="h-8 w-3/4 mb-3" />

              {/* Rating + metadata row */}
              <div className="flex items-center gap-4 mb-6">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-4 w-20" />
              </div>

              {/* Image Gallery */}
              <div className="space-y-3">
                {/* Main image */}
                <Skeleton className="w-full rounded-2xl" height="360px" rounded="rounded-2xl" />
                {/* Thumbnail strip */}
                <div className="flex gap-2">
                  {[1, 2, 3, 4].map((i) => (
                    <Skeleton key={i} className="w-20 h-14 rounded-xl flex-shrink-0" rounded="rounded-xl" />
                  ))}
                </div>
              </div>
            </div>

            {/* About Section */}
            <div className="bg-white rounded-2xl md:rounded-3xl p-5 sm:p-7 border border-black/5 space-y-5">
              <Skeleton className="h-5 w-32" />
              <div className="space-y-2.5">
                <Skeleton className="h-3.5 w-full" />
                <Skeleton className="h-3.5 w-full" />
                <Skeleton className="h-3.5 w-full" />
                <Skeleton className="h-3.5 w-4/5" />
                <Skeleton className="h-3.5 w-2/3" />
              </div>
            </div>

            {/* What's Included Table */}
            <div className="bg-white rounded-2xl md:rounded-3xl p-5 sm:p-7 border border-black/5 space-y-4">
              <Skeleton className="h-5 w-40" />
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Skeleton className="w-5 h-5 rounded-full" circle />
                      <Skeleton className="h-3.5 w-40" />
                    </div>
                    <div className="flex gap-8">
                      <Skeleton className="h-4 w-4 rounded-full" circle />
                      <Skeleton className="h-4 w-4 rounded-full" circle />
                      <Skeleton className="h-4 w-4 rounded-full" circle />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Reviews Section */}
            <div className="bg-white rounded-2xl md:rounded-3xl p-5 sm:p-7 border border-black/5 space-y-5">
              <div className="flex items-center justify-between">
                <Skeleton className="h-5 w-28" />
                <Skeleton className="h-4 w-20" />
              </div>
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="space-y-3 pb-4 border-b border-black/5 last:border-0 last:pb-0">
                  <div className="flex items-center gap-3">
                    <Skeleton className="w-10 h-10" circle />
                    <div className="space-y-1.5">
                      <Skeleton className="h-3.5 w-24" />
                      <Skeleton className="h-3 w-16" />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-3 w-4/5" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ─── Right / Sidebar Column ─── */}
          <div className="space-y-5">

            {/* Pricing Card (sticky) */}
            <div className="bg-white rounded-2xl border border-black/5 p-5 space-y-5">
              {/* Package Tabs */}
              <div className="flex gap-1 border border-black/5 rounded-xl p-1">
                {["Basic", "Standard", "Premium"].map((t) => (
                  <Skeleton key={t} className="h-9 flex-1 rounded-lg" rounded="rounded-lg" />
                ))}
              </div>

              {/* Package Info */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <Skeleton className="h-8 w-24" />
                  <Skeleton className="h-5 w-32" />
                </div>
                <Skeleton className="h-3.5 w-full" />
                <Skeleton className="h-3.5 w-3/4" />
              </div>

              {/* Features List */}
              <div className="space-y-2.5 pt-1">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Skeleton className="w-4 h-4 rounded-full" circle />
                    <Skeleton className="h-3.5 w-48" />
                  </div>
                ))}
              </div>

              {/* CTA Button */}
              <Skeleton className="h-12 w-full rounded-xl" />
              <Skeleton className="h-10 w-full rounded-xl" />
            </div>

            {/* Seller Card */}
            <div className="bg-white rounded-2xl border border-black/5 p-5 space-y-4">
              <Skeleton className="h-4 w-24" />
              <div className="flex items-center gap-3">
                <Skeleton className="w-14 h-14" circle />
                <div className="space-y-2">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-3 w-20" />
                </div>
              </div>
              <div className="flex gap-3">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-3 w-16" />
              </div>
              <div className="space-y-2">
                <Skeleton className="h-3.5 w-full" />
                <Skeleton className="h-3.5 w-full" />
                <Skeleton className="h-3.5 w-2/3" />
              </div>
              <Skeleton className="h-10 w-full rounded-xl" />
            </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
