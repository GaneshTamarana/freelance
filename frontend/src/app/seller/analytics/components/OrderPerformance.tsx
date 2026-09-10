"use client";

import React from "react";
import {
    CheckCircle2, Clock, XCircle, AlertTriangle, ShieldCheck
} from "lucide-react";

interface OrderPerformanceProps {
    ordersData: any;   // from useOrders('seller')
    analytics: any;    // from useSellerAnalytics()
}

export function OrderPerformance({ ordersData, analytics }: OrderPerformanceProps) {
    const orders: any[] = Array.isArray(ordersData?.data) ? ordersData.data : Array.isArray(ordersData) ? ordersData : [];

    const completed = analytics?.completedOrders ?? orders.filter((o: any) => ["completed", "COMPLETED"].includes(o.status)).length;
    const active = analytics?.activeOrders ?? orders.filter((o: any) => ["in_progress", "pending_delivery", "revision_requested", "IN_PROGRESS", "DELIVERED", "REVISION_REQUESTED"].includes(o.status)).length;
    const cancelled = orders.filter((o: any) => ["cancelled", "CANCELLED"].includes(o.status)).length;
    const disputed = orders.filter((o: any) => 
        ["disputed", "DISPUTED"].includes(o.status) || 
        o.contract?.disputeStatus === "UNDER_MEDIATION" ||
        o.contractId?.disputeStatus === "UNDER_MEDIATION"
    ).length;

    const totalClosed = completed + cancelled + disputed;
    const completionRate = totalClosed > 0 ? Math.round((completed / totalClosed) * 100) : 100;

    return (
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-5 md:p-6 shadow-2xs space-y-6">
            <div>
                <h3 className="text-heading-h6 font-extrabold text-slate-900 dark:text-zinc-50 tracking-tight">
                    Order Delivery &amp; Fulfillment
                </h3>
                <p className="text-caption text-slate-500 dark:text-zinc-400 mt-0.5">
                    Authoritative status distribution across all historical and active client contracts.
                </p>
            </div>

            {/* 4 Status Distribution Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/30 rounded-xl p-4">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-caption font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider">Completed</span>
                        <CheckCircle2 size={16} className="text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <span className="text-heading-h4 font-black font-mono tabular-nums text-emerald-900 dark:text-emerald-100">
                        {completed}
                    </span>
                    <p className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-0.5">Funds released</p>
                </div>

                <div className="bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200/60 dark:border-blue-900/30 rounded-xl p-4">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-caption font-bold text-blue-800 dark:text-blue-300 uppercase tracking-wider">Active</span>
                        <Clock size={16} className="text-blue-600 dark:text-blue-400" />
                    </div>
                    <span className="text-heading-h4 font-black font-mono tabular-nums text-blue-900 dark:text-blue-100">
                        {active}
                    </span>
                    <p className="text-[11px] text-blue-700 dark:text-blue-400 mt-0.5">Workroom in progress</p>
                </div>

                <div className="bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200/60 dark:border-rose-900/30 rounded-xl p-4">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-caption font-bold text-rose-800 dark:text-rose-300 uppercase tracking-wider">Cancelled</span>
                        <XCircle size={16} className="text-rose-600 dark:text-rose-400" />
                    </div>
                    <span className="text-heading-h4 font-black font-mono tabular-nums text-rose-900 dark:text-rose-100">
                        {cancelled}
                    </span>
                    <p className="text-[11px] text-rose-700 dark:text-rose-400 mt-0.5">Refunded contracts</p>
                </div>

                <div className="bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/30 rounded-xl p-4">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-caption font-bold text-amber-800 dark:text-amber-300 uppercase tracking-wider">Disputed</span>
                        <AlertTriangle size={16} className="text-amber-600 dark:text-amber-400" />
                    </div>
                    <span className="text-heading-h4 font-black font-mono tabular-nums text-amber-900 dark:text-amber-100">
                        {disputed}
                    </span>
                    <p className="text-[11px] text-amber-700 dark:text-amber-400 mt-0.5">Mediation required</p>
                </div>
            </div>

            {/* Overall Order Fulfillment Summary */}
            <div className="p-4 bg-slate-50 dark:bg-zinc-800/40 rounded-xl border border-slate-200/60 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                        <ShieldCheck size={20} />
                    </div>
                    <div>
                        <h4 className="text-body-sm font-bold text-slate-900 dark:text-zinc-100">
                            Fulfillment Success Rate: {completionRate}%
                        </h4>
                        <p className="text-caption text-slate-500 dark:text-zinc-400 mt-0.5">
                            {completed} successfully completed out of {totalClosed > 0 ? totalClosed : completed} closed orders.
                        </p>
                    </div>
                </div>

                <div className="text-left sm:text-right">
                    <span className="text-caption font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider block">
                        Total Volume
                    </span>
                    <span className="text-body-reg font-black font-mono text-slate-900 dark:text-zinc-100">
                        {orders.length} total orders
                    </span>
                </div>
            </div>
        </div>
    );
}
