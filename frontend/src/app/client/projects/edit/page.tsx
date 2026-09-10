"use client";

import React from "react";
import MarketplaceHeader from "@/app/_shared/MarketplaceHeader";
import ClientProjectEditView from "./ClientProjectEditView";

export default function EditProjectsPage() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] font-plus-jakarta pb-12 animate-fadeIn">
      <MarketplaceHeader />

      <div className="w-[90%] max-w-[1400px] mx-auto px-2 sm:px-4 md:px-6 pt-5 sm:pt-6 md:pt-8 pb-8">
        <ClientProjectEditView />
      </div>
    </div>
  );
}
