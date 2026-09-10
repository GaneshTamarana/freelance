"use client";

import React from "react";
import { Star, CheckCircle, ShieldCheck, ArrowUpRight } from "lucide-react";
import Link from "next/link";

interface OverviewPerformanceWidgetProps {
    analytics: any;
    ordersData?: any;
}

export function OverviewPerformanceWidget({ analytics, ordersData }: OverviewPerformanceWidgetProps) {
    const ordersList = Array.isArray(ordersData?.data) ? ordersData.data : Array.isArray(ordersData) ? ordersData : [];
    const completedOrdersCount = analytics?.completedOrders || 0;
    const totalOrdersCount = completedOrdersCount + (analytics?.activeOrders || 0);
    const completionRate = totalOrdersCount > 0 ? Math.round((completedOrdersCount / totalOrdersCount) * 100) : 100;
    const avgRating = Number(analytics?.avgRating || 0).toFixed(1);

    // Latest 3 completed or active orders
    const recentOrders = ordersList.slice(0, 3);

    return (
        <div className="space-y-4">
            {/* Top 3 Snapshot Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-white dark:bg-zinc-900 rounded-xl p-4 border border-slate-200/80 dark:border-zinc-800 shadow-2xs">
                    <div className="flex items-center gap-2 mb-2">
                        <CheckCircle size={15} className="text-emerald-600 dark:text-emerald-400" />
                        <span className="text-caption font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Completed</span>
                    </div>
                    <span className="text-heading-h4 font-black font-mono tabular-nums text-slate-900 dark:text-zinc-50">
                        {completedOrdersCount}
                    </span>
                    <p className="text-[11px] text-slate-400 dark:text-zinc-500 mt-0.5">Delivered contracts</p>
                </div>

                <div className="bg-white dark:bg-zinc-900 rounded-xl p-4 border border-slate-200/80 dark:border-zinc-800 shadow-2xs">
                    <div className="flex items-center gap-2 mb-2">
                        <Star size={15} className="text-amber-500 fill-amber-500" />
                        <span className="text-caption font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Rating</span>
                    </div>
                    <span className="text-heading-h4 font-black font-mono tabular-nums text-slate-900 dark:text-zinc-50">
                        {Number(avgRating) > 0 ? avgRating : "5.0"}
                    </span>
                    <p className="text-[11px] text-slate-400 dark:text-zinc-500 mt-0.5">Client satisfaction</p>
                </div>

                <div className="bg-white dark:bg-zinc-900 rounded-xl p-4 border border-slate-200/80 dark:border-zinc-800 shadow-2xs">
                    <div className="flex items-center gap-2 mb-2">
                        <ShieldCheck size={15} className="text-blue-600 dark:text-blue-400" />
                        <span className="text-caption font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Success Rate</span>
                    </div>
                    <span className="text-heading-h4 font-black font-mono tabular-nums text-slate-900 dark:text-zinc-50">
                        {completionRate}%
                    </span>
                    <p className="text-[11px] text-slate-400 dark:text-zinc-500 mt-0.5">Order fulfillment</p>
                </div>
            </div>

            {/* Recent Execution Activity */}
            <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-5 shadow-2xs">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800/80 mb-3">
                    <span className="text-caption font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                        Recent Activity
                    </span>
                    <Link
                        href="/seller/orders"
                        className="text-caption font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
                    >
                        <span>View Orders</span>
                        <ArrowUpRight size={13} />
                    </Link>
                </div>

                {recentOrders.length === 0 ? (
                    <div className="py-6 text-center text-xs text-slate-400 dark:text-zinc-500">
                        No recent order activity yet.
                    </div>
                ) : (
                    <div className="divide-y divide-slate-100 dark:divide-zinc-800/60">
                        {recentOrders.map((order: any) => (
                            <div key={order._id || order.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                                <div className="min-w-0">
                                    <p className="font-bold text-slate-800 dark:text-zinc-200 truncate">
                                        {order.title || order.gigTitle || "Freelance Order"}
                                    </p>
                                    <p className="text-[11px] text-slate-400 dark:text-zinc-500 capitalize">
                                        Status: <span className="font-semibold text-slate-600 dark:text-zinc-300">{order.status?.toLowerCase().replace(/_/g, " ")}</span>
                                    </p>
                                </div>
                                <span className="font-bold font-mono text-slate-900 dark:text-zinc-100 shrink-0">
                                    ₹{Number(order.totalAmount || 0).toLocaleString("en-IN")}
                                </span>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
