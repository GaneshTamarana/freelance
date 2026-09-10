"use client";

import React from "react";
import { XCircle, Info, ArrowRight } from "lucide-react";
import Link from "next/link";

interface RequestDeclinedPanelProps {
    isClient: boolean;
    isCancelled?: boolean;
}

export default function RequestDeclinedPanel({ isClient, isCancelled }: RequestDeclinedPanelProps) {
    const title = isCancelled ? "Order Cancelled" : "Request Declined";
    const statusTag = isCancelled ? "Cancelled" : "Declined";
    const bodyText = isCancelled
        ? (isClient
            ? "This order has been cancelled. Any funds held in escrow have been refunded to your account balance."
            : "This order has been cancelled. No further action is required on this project.")
        : (isClient
            ? "The freelancer has declined the order request. Don't worry! You can find many other talented experts in our marketplace."
            : "You have declined this order request. The client has been notified.");

    return (
        <div className="font-plus-jakarta bg-gradient-to-br from-rose-50/70 via-white to-rose-50/30 rounded-2xl p-4 sm:p-5 border border-rose-200/80 shadow-sm flex flex-col gap-3.5">
            <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 to-red-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                    <XCircle size={20} />
                </div>
                <div className="flex flex-col min-w-0">
                    <span className="text-[9.5px] font-bold text-rose-600 uppercase tracking-wider leading-none">
                        STATUS: {statusTag}
                    </span>
                    <h3 className="text-xs sm:text-sm font-bold text-[#111827] tracking-tight leading-tight mt-0.5">
                        {title}
                    </h3>
                </div>
            </div>

            <div className="p-3 bg-white/90 backdrop-blur-md rounded-xl border border-rose-200/70">
                <p className="text-xs font-medium text-slate-700 leading-relaxed">
                    {bodyText}
                </p>
            </div>

            <div className="flex flex-col gap-2 pt-0.5">
                {isClient && (
                    <Link 
                        href="/client/orders"
                        className="w-full py-2.5 bg-[#0066FF] hover:bg-[#0052cc] text-white rounded-xl text-xs font-bold transition-all shadow-sm shadow-blue-500/20 active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                    >
                        <span>View All Orders</span>
                        <ArrowRight size={14} />
                    </Link>
                )}
                <div className="flex items-start gap-2 p-2.5 bg-slate-50/80 rounded-xl border border-slate-200/60">
                    <Info size={13} className="text-slate-400 shrink-0 mt-0.5" />
                    <p className="text-[11px] font-medium text-slate-500 leading-normal italic">
                        You can still view project files and activity history for this order.
                    </p>
                </div>
            </div>
        </div>
    );
}
