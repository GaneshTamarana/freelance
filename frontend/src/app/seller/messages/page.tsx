"use client";

import React from "react";
import MessagingInterface from "@/components/messaging/MessagingInterface";

export default function SellerMessagesPage() {
    return (
        <div className="h-screen bg-slate-50 dark:bg-zinc-950 font-plus-jakarta text-slate-900 dark:text-white pt-20 sm:pt-24 pb-4 flex flex-col overflow-hidden">
            <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 md:px-8 lg:px-10 flex flex-col z-10 min-h-0 overflow-hidden">
                <MessagingInterface role="seller" subtitle="General & Workroom conversations with clients" />
            </main>
        </div>
    );
}
