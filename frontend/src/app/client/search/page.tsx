"use client";

import React, { Suspense } from "react";
import MarketplaceSearch from "@/app/_shared/MarketplaceSearch";

export default function ClientSearchPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-brand-primary border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <MarketplaceSearch />
    </Suspense>
  );
}
