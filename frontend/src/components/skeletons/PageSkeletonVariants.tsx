"use client";

import React from "react";

export function DashboardGridSkeleton() {
  return (
    <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 py-6 sm:py-8 space-y-6">
      {/* Page Title Header */}
      <div className="space-y-2">
        <div className="h-7 w-48 rounded-lg animate-shimmer dark:animate-shimmer-dark" />
        <div className="h-4 w-72 rounded-md animate-shimmer dark:animate-shimmer-dark" />
      </div>

      {/* 4 Summary Stat Cards — 2 cols on mobile, 4 from sm+ */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-[80px] bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-xl px-3 sm:px-4 py-3 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <div className="h-3.5 w-16 rounded animate-shimmer dark:animate-shimmer-dark" />
              <div className="w-5 h-5 rounded-full animate-shimmer dark:animate-shimmer-dark" />
            </div>
            <div className="h-6 w-20 rounded-lg mt-2 animate-shimmer dark:animate-shimmer-dark" />
          </div>
        ))}
      </div>

      {/* Main Content Grid (Table + Sidebar Card) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-zinc-800 pb-4">
            <div className="h-5 w-36 rounded animate-shimmer dark:animate-shimmer-dark" />
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="flex-1 sm:flex-none h-9 sm:w-48 rounded-lg animate-shimmer dark:animate-shimmer-dark" />
              <div className="h-9 w-9 rounded-lg shrink-0 animate-shimmer dark:animate-shimmer-dark" />
            </div>
          </div>
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-[72px] sm:h-[60px] rounded-xl border border-slate-100 dark:border-zinc-800/80 animate-shimmer dark:animate-shimmer-dark" />
          ))}
        </div>
        <div className="h-64 sm:h-80 bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl p-6 space-y-4">
          <div className="h-5 w-32 rounded animate-shimmer dark:animate-shimmer-dark" />
          <div className="h-20 rounded-xl animate-shimmer dark:animate-shimmer-dark" />
          <div className="h-10 min-h-[44px] rounded-xl mt-6 animate-shimmer dark:animate-shimmer-dark" />
        </div>
      </div>
    </div>
  );
}

export function ListFilterSkeleton() {
  return (
    <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 py-6 sm:py-8 space-y-6">
      {/* Title & Actions Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-40 rounded-lg animate-shimmer dark:animate-shimmer-dark" />
          <div className="h-4 w-64 rounded-md animate-shimmer dark:animate-shimmer-dark" />
        </div>
        <div className="h-10 min-h-[44px] w-full sm:w-36 rounded-xl animate-shimmer dark:animate-shimmer-dark" />
      </div>

      {/* Filter / Search Bar — stacked on mobile */}
      <div className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl p-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <div className="flex-1 h-8 rounded-lg animate-shimmer dark:animate-shimmer-dark" />
        <div className="flex items-center gap-2 sm:contents">
          <div className="flex-1 sm:flex-none h-8 sm:w-24 rounded-lg animate-shimmer dark:animate-shimmer-dark" />
          <div className="flex-1 sm:flex-none h-8 sm:w-24 rounded-lg animate-shimmer dark:animate-shimmer-dark" />
        </div>
      </div>

      {/* Cards List */}
      <div className="space-y-4">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-24 bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-4 flex-1 flex-wrap">
              <div className="w-12 h-12 rounded-xl shrink-0 animate-shimmer dark:animate-shimmer-dark" />
              <div className="space-y-2 flex-1 min-w-0">
                <div className="h-4 w-48 max-w-full rounded animate-shimmer dark:animate-shimmer-dark" />
                <div className="h-3 w-32 rounded animate-shimmer dark:animate-shimmer-dark" />
              </div>
            </div>
            <div className="h-8 w-24 rounded-xl shrink-0 animate-shimmer dark:animate-shimmer-dark" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function AnalyticsChartSkeleton() {
  return (
    <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 py-6 sm:py-8 space-y-6">
      {/* Title */}
      <div className="space-y-2">
        <div className="h-7 w-48 rounded-lg animate-shimmer dark:animate-shimmer-dark" />
        <div className="h-4 w-60 rounded-md animate-shimmer dark:animate-shimmer-dark" />
      </div>

      {/* 3 Metric Cards — 2 cols on tablet, 3 on desktop */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-28 bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl p-5 space-y-3">
            <div className="h-4 w-28 rounded animate-shimmer dark:animate-shimmer-dark" />
            <div className="h-8 w-32 rounded-lg animate-shimmer dark:animate-shimmer-dark" />
          </div>
        ))}
      </div>

      {/* Main Chart Box */}
      <div className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="h-5 w-40 rounded animate-shimmer dark:animate-shimmer-dark" />
          <div className="h-8 w-32 rounded-lg animate-shimmer dark:animate-shimmer-dark" />
        </div>
        <div className="h-[250px] sm:h-96 w-full rounded-xl border border-dashed border-slate-200 dark:border-zinc-800 animate-shimmer dark:animate-shimmer-dark" />
      </div>
    </div>
  );
}

export function FormSettingsSkeleton() {
  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Header Banner Skeleton */}
      <div className="h-28 sm:h-40 rounded-2xl animate-shimmer dark:animate-shimmer-dark" />

      {/* Profile Card Header */}
      <div className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl p-6 space-y-6">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="w-20 h-20 rounded-full shrink-0 animate-shimmer dark:animate-shimmer-dark" />
          <div className="space-y-2 flex-1 min-w-0">
            <div className="h-6 w-48 max-w-full rounded-lg animate-shimmer dark:animate-shimmer-dark" />
            <div className="h-4 w-36 rounded animate-shimmer dark:animate-shimmer-dark" />
          </div>
        </div>

        {/* Form Fields */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-100 dark:border-zinc-800 pt-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="space-y-2">
              <div className="h-3.5 w-24 rounded animate-shimmer dark:animate-shimmer-dark" />
              <div className="h-10 rounded-xl animate-shimmer dark:animate-shimmer-dark" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

import CreateGigSkeleton from "@/app/seller/create-gig/components/CreateGigSkeleton";
import { GigCardGridSkeleton } from "./variants/GigCardGridSkeleton";
import { GigAnalyticsSkeleton } from "./variants/GigAnalyticsSkeleton";
import { OrderCardListSkeleton } from "./variants/OrderCardListSkeleton";
import { SellerAnalyticsSkeleton } from "./variants/SellerAnalyticsSkeleton";
import { EarningsPageSkeleton } from "./variants/EarningsPageSkeleton";
import { PrivateProfileSkeleton } from "./variants/PrivateProfileSkeleton";
import { ProjectCardListSkeleton } from "./variants/ProjectCardListSkeleton";
import { ContractCardListSkeleton } from "./variants/ContractCardListSkeleton";
import { ProjectDetailSkeleton } from "./variants/ProjectDetailSkeleton";
import { ProjectDashboardSkeleton } from "./variants/ProjectDashboardSkeleton";
import { PaymentsPageSkeleton } from "./variants/PaymentsPageSkeleton";

import { FreelanceCheckoutSkeleton } from "./variants/FreelanceCheckoutSkeleton";
import GigCardSkeleton, { FreelancerCardSkeleton } from "@/app/_shared/components/skeletons/GigCardSkeleton";

import FreelanceHero from "@/app/_shared/FreelanceHero";
import { SellerMarketplaceSkeleton } from "./variants/SellerMarketplaceSkeleton";

function ClientMarketplaceSkeleton() {
  return (
    <div className="w-full bg-white font-sans overflow-x-hidden">
      <FreelanceHero />
      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 py-6 sm:py-8 space-y-12">
        <section className="pt-8 sm:pt-12">
          <div className="flex flex-row items-end justify-between mb-8">
            <div className="flex flex-col text-left">
              <span className="text-blue-600 text-[11px] sm:text-[12px] font-bold uppercase tracking-widest mb-2">
                FOR YOU
              </span>
              <h3 className="text-[28px] sm:text-[32px] md:text-[36px] font-extrabold text-[#0F172A] leading-tight">
                Recommended Gigs
              </h3>
              <p className="text-[14px] sm:text-[15px] font-normal text-slate-500 mt-2 leading-relaxed">
                Handpicked services from top freelancers, just for you. Explore and find the perfect match for your project.
              </p>
            </div>
            <button className="hidden sm:flex items-center text-blue-600 font-bold text-[14px] hover:text-blue-700 transition-colors shrink-0 mb-1">
              View All <span className="ml-1 text-[16px] leading-none">›</span>
            </button>
          </div>
          <div className="flex overflow-x-auto snap-x snap-mandatory scroll-smooth [-webkit-overflow-scrolling:touch] gap-4 pb-4 -mx-4 px-4 md:mx-0 md:px-0 md:grid md:grid-cols-2 lg:grid-cols-4 md:gap-6 md:overflow-visible md:snap-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="w-[85vw] max-w-[320px] shrink-0 snap-start md:w-auto md:max-w-none">
                <GigCardSkeleton />
              </div>
            ))}
          </div>
        </section>

        <section className="pt-10 sm:pt-14">
          <div className="flex flex-row items-end justify-between mb-8">
            <div className="flex flex-col text-left">
              <span className="text-blue-600 text-[11px] sm:text-[12px] font-bold uppercase tracking-widest mb-2">
                TOP PICKS
              </span>
              <h3 className="text-[28px] sm:text-[32px] md:text-[36px] font-extrabold text-[#0F172A] leading-tight flex items-center flex-wrap gap-2">
                Top Rated Freelancers
              </h3>
              <p className="text-[14px] sm:text-[15px] font-normal text-slate-500 mt-2 leading-relaxed max-w-[380px]">
                Explore highly rated professionals trusted by clients worldwide. Quality work. Happy clients. Guaranteed.
              </p>
            </div>
            <button className="hidden sm:flex items-center text-blue-600 font-bold text-[14px] hover:text-blue-700 transition-colors shrink-0 mb-1">
              View All <span className="ml-1 text-[16px] leading-none">›</span>
            </button>
          </div>
          <div className="flex overflow-x-auto snap-x snap-mandatory scroll-smooth [-webkit-overflow-scrolling:touch] gap-4 pb-4 -mx-4 px-4 md:mx-0 md:px-0 md:grid md:grid-cols-2 lg:grid-cols-4 md:gap-5 md:overflow-visible md:snap-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {[...Array(4)].map((_, i) => (
              <FreelancerCardSkeleton key={i} />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
import { SettingsPageSkeleton } from "./variants/SettingsPageSkeleton";

export {
  GigCardGridSkeleton,
  GigAnalyticsSkeleton,
  ClientMarketplaceSkeleton,
  SellerMarketplaceSkeleton,
  OrderCardListSkeleton,
  SellerAnalyticsSkeleton,
  EarningsPageSkeleton,
  PrivateProfileSkeleton,
  SettingsPageSkeleton,
  ProjectCardListSkeleton,
  ContractCardListSkeleton,
  PaymentsPageSkeleton,
  ProjectDetailSkeleton
};

export function getSkeletonForRoute(pathname: string, searchParams?: any) {
  const path = pathname || "";
  const stepParams = searchParams?.get('step');
  const parsedStep = stepParams ? parseInt(stepParams, 10) : 1;

  // ── Phase 2 Specific Route Mappings ──

  if (pathname === "/seller/gigs") return <GigCardGridSkeleton title="Service Management" />;
  if (pathname.startsWith("/seller/gigs/")) return <GigAnalyticsSkeleton />;
  if (pathname === "/seller/orders") return <OrderCardListSkeleton />;
  if (pathname === "/seller/analytics") return <SellerAnalyticsSkeleton />;
  if (pathname === "/seller/earnings") return <EarningsPageSkeleton />;

  if (pathname === "/seller/profile") return <PrivateProfileSkeleton />;
  if (pathname.startsWith("/seller/settings") || pathname.startsWith("/client/settings") || pathname.startsWith("/settings")) return <SettingsPageSkeleton />;
  if (pathname === "/seller/saved-projects") return <ProjectCardListSkeleton />;
  if (pathname === "/seller/contracts") return <ContractCardListSkeleton />;
  if (pathname.startsWith("/seller/project/")) return <ProjectDetailSkeleton />;

  if (pathname === "/client/payments") {
    if (searchParams && searchParams.get('serviceId')) {
      return <FreelanceCheckoutSkeleton />;
    }
    return <PaymentsPageSkeleton />;
  }
  if (pathname === "/client/orders") return <OrderCardListSkeleton />;
  if (pathname === "/client/projects") return <ProjectCardListSkeleton />;
  if (pathname.startsWith("/client/projects/")) return <ProjectDashboardSkeleton />;
  if (pathname === "/client/saved") return <GigCardGridSkeleton title="Saved & Favorites" />;

  if (path.includes("/seller/create-gig") || path.includes("/seller/edit-gig")) {
    return <CreateGigSkeleton step={parsedStep} />;
  }

  // Marketplace
  if (path.includes("/seller/marketplace")) {
    return <SellerMarketplaceSkeleton />;
  }
  if (path.endsWith("/client") || path.includes("/client/marketplace")) {
    return <ClientMarketplaceSkeleton />;
  }

  // Fallback for everything else (legacy routes outside the 14+2 list)
  if (path.includes("/earnings") || path.includes("/payments")) {
    return <DashboardGridSkeleton />;
  }
  if (path.includes("/analytics")) {
    return <AnalyticsChartSkeleton />;
  }
  if (path.includes("/settings") || path.includes("/profile")) {
    return <FormSettingsSkeleton />;
  }
  return <ListFilterSkeleton />;
}
