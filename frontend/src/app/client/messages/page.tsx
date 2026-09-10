"use client";

import React from "react";
import MarketplaceHeader from "@/app/_shared/MarketplaceHeader";
import MessagingInterface from "@/components/messaging/MessagingInterface";

export default function ClientMessagesPage() {
    return (
        <div className="h-screen bg-gradient-to-tr from-[#f3f6fc] via-[#fbfcfe] to-[#f4f7fd] text-[#0A0A0A] font-plus-jakarta overflow-hidden flex flex-col relative pt-16 md:pt-18">
            {/* Ambient Background Glows */}
            <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-gradient-to-tr from-violet-200/15 to-blue-200/15 rounded-full blur-[120px] pointer-events-none z-0" />
            <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-gradient-to-tr from-blue-200/10 to-violet-200/10 rounded-full blur-[120px] pointer-events-none z-0" />
            
            <MarketplaceHeader />
            <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 md:px-8 lg:px-10 py-6 flex flex-col z-10 overflow-hidden">
                <MessagingInterface role="client" subtitle="General & Workroom conversations with freelancers" />
            </main>
        </div>
    );
}
