"use client";

import React from "react";
import { Skeleton } from "../Skeleton";

/**
 * PrivateProfileSkeleton
 * Matches: /seller/profile (FreelancerPrivateProfile.tsx)
 * Layout: hero banner → 3-column grid (Left col-span-2: About, Services, Portfolio, Education, Experience, Certs, Stats; Right col-span-1: Skills, Languages, Video)
 */
export function PrivateProfileSkeleton() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] font-plus-jakarta pb-12 pt-[88px] sm:pt-[96px] px-4 sm:px-6 md:px-8 lg:px-10">
      <div className="max-w-[1368px] w-full mx-auto flex flex-col gap-9 sm:gap-[35.44px] py-12">
        
        {/* Hero Card: Banner + Avatar + Name + Stats */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
          {/* Banner */}
          <Skeleton className="w-full h-36 sm:h-48 rounded-none" rounded="rounded-none" />

          <div className="p-6 sm:p-8">
            {/* Avatar (overlapping banner) */}
            <div className="-mt-16 mb-4 flex items-end gap-4">
              <Skeleton className="w-24 h-24 sm:w-28 sm:h-28 border-4 border-white" circle />
              <div className="mb-2 space-y-2">
                <Skeleton className="h-6 w-40" />
                <Skeleton className="h-4 w-56" />
              </div>
            </div>

            {/* Stats Row */}
            <div className="flex flex-wrap gap-6 mt-4 pt-4 border-t border-slate-100">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="flex flex-col gap-1">
                  <Skeleton className="h-6 w-12" />
                  <Skeleton className="h-3 w-16" />
                </div>
              ))}
              <div className="ml-auto flex gap-3">
                <Skeleton className="h-9 w-24 rounded-xl" />
                <Skeleton className="h-9 w-24 rounded-xl" />
              </div>
            </div>
          </div>
        </div>

        {/* Main Columns */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-9 sm:gap-[35.44px] w-full items-start">
          
          {/* LEFT COLUMN */}
          <div className="lg:col-span-2 flex flex-col gap-9 sm:gap-[35.44px] w-full min-w-0">
            {/* About Me */}
            <ProfileSectionCard lines={4} title />
            
            {/* My Services (Gig Cards) */}
            <div className="bg-white rounded-2xl border border-slate-100 p-6 space-y-4">
              <div className="flex justify-between items-center">
                <Skeleton className="h-5 w-28" />
                <Skeleton className="h-4 w-16" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[1, 2].map((i) => (
                  <div key={i} className="flex gap-3">
                    <Skeleton className="w-16 h-16 rounded-xl shrink-0" rounded="rounded-xl" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-3.5 w-full" />
                      <Skeleton className="h-3 w-2/3" />
                      <Skeleton className="h-4 w-16" />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Portfolio Grid */}
            <div className="bg-white rounded-2xl border border-slate-100 p-6 space-y-4">
              <div className="flex justify-between items-center">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-4 w-16" />
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="aspect-square rounded-xl w-full" rounded="rounded-xl" />
                ))}
              </div>
            </div>

            {/* Education */}
            <ProfileSectionCard lines={2} title />
            {/* Experience */}
            <ProfileSectionCard lines={3} title />
            {/* Certifications */}
            <ProfileSectionCard lines={2} title />
            
            {/* Client Success Stories */}
            <div className="bg-white rounded-2xl border border-slate-100 p-6 space-y-4">
              <Skeleton className="h-5 w-48 mb-4" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[1, 2].map((i) => (
                  <div key={i} className="bg-slate-50 border border-slate-100 rounded-xl p-4 space-y-3">
                    <div className="flex gap-3 items-center">
                      <Skeleton className="w-10 h-10 rounded-full shrink-0" circle />
                      <div className="space-y-1.5 flex-1">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-3 w-32" />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Skeleton className="h-3 w-full" />
                      <Skeleton className="h-3 w-5/6" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN */}
          <div className="lg:col-span-1 flex flex-col gap-9 sm:gap-[35.44px] w-full min-w-0">
            {/* Skills */}
            <div className="bg-white rounded-2xl border border-slate-100 p-6 space-y-4">
              <Skeleton className="h-5 w-20" />
              <div className="flex flex-wrap gap-2">
                {[80, 60, 100, 72, 56, 88, 64, 76].map((w, i) => (
                  <Skeleton key={i} className="h-7 rounded-full" width={`${w}px`} />
                ))}
              </div>
            </div>

            {/* Languages */}
            <div className="bg-white rounded-2xl border border-slate-100 p-6 space-y-4">
              <Skeleton className="h-5 w-24" />
              <div className="space-y-3">
                {[1, 2].map((i) => (
                  <div key={i} className="flex justify-between items-center">
                    <Skeleton className="h-4 w-20" />
                    <Skeleton className="h-3 w-14 rounded-full" />
                  </div>
                ))}
              </div>
            </div>

            {/* Intro Video */}
            <div className="bg-white rounded-2xl border border-slate-100 p-6 space-y-3">
              <Skeleton className="h-5 w-28" />
              <Skeleton className="w-full rounded-xl" height="160px" rounded="rounded-xl" />
            </div>
            
            {/* Profile Visibility */}
            <div className="bg-white rounded-2xl border border-slate-100 p-6 space-y-4">
              <Skeleton className="h-5 w-36" />
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="flex justify-between items-center">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-6 w-10 rounded-full" />
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

function ProfileSectionCard({ lines, title }: { lines: number; title?: boolean }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-6 space-y-4">
      {title && <Skeleton className="h-5 w-28" />}
      <div className="space-y-2.5">
        {Array.from({ length: lines }).map((_, i) => (
          <Skeleton
            key={i}
            className="h-3.5"
            width={i === lines - 1 ? "60%" : "100%"}
          />
        ))}
      </div>
    </div>
  );
}
