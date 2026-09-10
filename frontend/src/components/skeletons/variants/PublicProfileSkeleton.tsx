"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Skeleton } from "../Skeleton";

/**
 * PublicProfileSkeleton
 * Matches: /profile/freelancer/[id] (FreelancerProfileView.tsx)
 * Layout: Placeholder Header -> Hero Card -> 2-column grid
 */
export function PublicProfileSkeleton() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] font-plus-jakarta pb-12">
      <main className="max-w-[1440px] w-full mx-auto px-4 sm:px-8 pt-20 md:pt-24 pb-8 flex flex-col gap-6 relative z-10">
        <div className="w-full flex flex-col gap-6 font-sans select-none antialiased">
          
          {/* Main Profile Hero Card */}
          <div className="w-full bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-[0_2px_12px_rgba(0,0,0,0.03)] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            
            {/* Left Side: Avatar + Details */}
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 flex-1 min-w-0">
              {/* Avatar Area */}
              <div className="relative shrink-0">
                <Skeleton className="w-[110px] h-[110px] sm:w-[120px] sm:h-[120px]" circle />
                <Skeleton className="absolute bottom-1 right-1 w-[16px] h-[16px] border-2 border-white" circle />
              </div>
              
              {/* Details */}
              <div className="flex flex-col gap-2 w-full text-center sm:text-left min-w-0 pt-2 sm:pt-4">
                <div className="flex flex-wrap justify-center sm:justify-start items-center gap-2.5">
                  <Skeleton className="w-40 h-7" />
                  <Skeleton className="w-6 h-6 rounded-full" circle />
                  <Skeleton className="w-24 h-5 rounded" />
                </div>
                <Skeleton className="w-64 h-5 mt-1 mx-auto sm:mx-0" />
                
                <div className="flex flex-wrap justify-center sm:justify-start items-center gap-3 mt-1">
                  <Skeleton className="w-32 h-4" />
                  <Skeleton className="hidden sm:inline w-2 h-4" />
                  <Skeleton className="w-24 h-4" />
                </div>
              </div>
            </div>

            {/* Middle: Pricing / Stats */}
            <div className="flex flex-col items-center lg:items-start justify-center gap-1.5 shrink-0 w-full lg:w-auto text-center lg:text-left border-y lg:border-y-0 border-slate-100 py-4 lg:py-0 px-4">
              <Skeleton className="w-20 h-3" />
              <div className="flex items-baseline gap-1 justify-center lg:justify-start">
                <Skeleton className="w-24 h-7" />
                <Skeleton className="w-12 h-3" />
              </div>
              <Skeleton className="w-28 h-3 mt-1" />
            </div>

            {/* Right Side: CTA Action Buttons */}
            <div className="flex flex-col items-center sm:flex-row lg:flex-col gap-3 w-full lg:w-auto sm:justify-center lg:justify-end shrink-0">
              <div className="flex items-center gap-2.5 w-full sm:w-auto">
                <Skeleton className="flex-1 sm:flex-initial h-10 w-24 rounded-xl" />
                <Skeleton className="flex-1 sm:flex-initial h-10 w-24 rounded-xl" />
              </div>
              <div className="flex items-center gap-2.5 w-full sm:w-auto justify-center lg:justify-end">
                <Skeleton className="w-10 h-10 rounded-xl" />
                <Skeleton className="w-10 h-10 rounded-xl" />
              </div>
            </div>
          </div>

          {/* 2-Column Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">

            {/* LEFT COLUMN */}
            <div className="lg:col-span-2 flex flex-col gap-6 w-full">

              {/* About Me */}
              <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-[0_2px_8px_rgba(0,0,0,0.02)] space-y-4">
                <Skeleton className="w-32 h-6" />
                <div className="space-y-2.5">
                  <Skeleton className="w-full h-4" />
                  <Skeleton className="w-[95%] h-4" />
                  <Skeleton className="w-[85%] h-4" />
                  <Skeleton className="w-[60%] h-4" />
                </div>
              </div>

              {/* Services */}
              <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-[0_2px_8px_rgba(0,0,0,0.02)] space-y-5">
                <Skeleton className="h-6 w-28" />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="border border-slate-100 rounded-2xl p-4.5 flex gap-4 items-center">
                      <Skeleton className="w-14 h-14 rounded-xl shrink-0" rounded="rounded-xl" />
                      <div className="flex flex-col gap-2 w-full">
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-3 w-20" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Portfolio */}
              <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-[0_2px_8px_rgba(0,0,0,0.02)] space-y-5">
                <Skeleton className="h-6 w-28" />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {[1, 2].map((i) => (
                    <div key={i} className="border border-slate-200 rounded-2xl overflow-hidden flex flex-col">
                      <Skeleton className="w-full h-44 rounded-none shrink-0" rounded="rounded-none" />
                      <div className="p-5 flex flex-col flex-1 gap-3">
                        <Skeleton className="h-4 w-full" />
                        <div className="space-y-2">
                          <Skeleton className="h-3 w-full" />
                          <Skeleton className="h-3 w-5/6" />
                        </div>
                        <div className="flex gap-2 pt-1">
                          <Skeleton className="h-4 w-12 rounded" />
                          <Skeleton className="h-4 w-12 rounded" />
                        </div>
                        <div className="flex justify-between items-center border-t border-slate-100 pt-3 mt-1.5 shrink-0">
                          <Skeleton className="h-3 w-16" />
                          <Skeleton className="h-4 w-16" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Education, Certs, Experience */}
              <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-[0_2px_8px_rgba(0,0,0,0.02)] space-y-5">
                <Skeleton className="h-6 w-28" />
                <div className="space-y-4">
                  {[1, 2].map((i) => (
                    <div key={i} className="flex gap-4 pb-4 border-b border-slate-100 last:border-0 last:pb-0">
                      <Skeleton className="w-10 h-10 rounded-xl shrink-0" rounded="rounded-xl" />
                      <div className="flex flex-col gap-2 w-full">
                        <Skeleton className="h-4 w-40" />
                        <Skeleton className="h-3 w-32" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN */}
            <div className="lg:col-span-1 flex flex-col gap-6 w-full">
              {/* Skills */}
            <div className="bg-white rounded-[24px] p-6 shadow-[0_2px_12px_rgba(0,0,0,0.03)] border border-slate-100 space-y-4">
              <Skeleton className="h-5 w-20" />
              <div className="flex flex-wrap gap-2">
                {[64, 80, 56, 72, 60, 88, 52].map((w, i) => (
                  <Skeleton key={i} className="h-7 rounded-full" width={`${w}px`} />
                ))}
              </div>
            </div>

            {/* Languages */}
            <div className="bg-white rounded-[24px] p-6 shadow-[0_2px_12px_rgba(0,0,0,0.03)] border border-slate-100 space-y-4">
              <Skeleton className="h-5 w-24" />
              {[1, 2].map((i) => (
                <div key={i} className="flex justify-between items-center">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-3 w-16 rounded-full" />
                </div>
              ))}
            </div>

            {/* Education */}
            <div className="bg-white rounded-[24px] p-6 shadow-[0_2px_12px_rgba(0,0,0,0.03)] border border-slate-100 space-y-4">
              <Skeleton className="h-5 w-24" />
              <div className="space-y-3">
                <div className="flex gap-3">
                  <Skeleton className="w-10 h-10 rounded-xl shrink-0" rounded="rounded-xl" />
                  <div className="space-y-1.5">
                    <Skeleton className="h-3.5 w-40" />
                    <Skeleton className="h-3 w-28" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                </div>
              </div>
            </div>
          </div>
          </div>
        </div>
      </main>
    </div>
  );
}
