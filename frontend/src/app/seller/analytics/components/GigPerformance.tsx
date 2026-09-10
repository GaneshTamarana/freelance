"use client";

import React, { useState, useMemo } from "react";
import {
    Star, ShoppingCart, IndianRupee, ArrowUpDown, MonitorPlay, CheckCircle, Clock
} from "lucide-react";
import { useRouter } from "next/navigation";

interface GigPerformanceProps {
    gigs: any[];          // from useMyGigs()
    analytics: any;       // from useSellerAnalytics()
    ordersData?: any;
}

type SortKey = "revenue" | "ordersCount" | "avgRating";

function StarRow({ rating, reviewCount }: { rating: number; reviewCount?: number }) {
    if (!rating || rating === 0) {
        return (
            <span className="text-[11px] font-medium text-slate-400 dark:text-zinc-500 italic">
                New · No reviews
            </span>
        );
    }

    return (
        <div className="flex items-center gap-1">
            <Star
                size={12}
                className="text-amber-500 fill-amber-500"
            />
            <span className="text-caption font-bold text-slate-700 dark:text-zinc-200">
                {rating.toFixed(1)}
            </span>
            {reviewCount !== undefined && reviewCount > 0 && (
                <span className="text-[11px] text-slate-400 dark:text-zinc-500">
                    ({reviewCount})
                </span>
            )}
        </div>
    );
}

export function GigPerformance({ gigs = [], analytics, ordersData }: GigPerformanceProps) {
    const router = useRouter();
    const [sortKey, setSortKey] = useState<SortKey>("revenue");

    const ordersList: any[] = useMemo(() => {
        return Array.isArray(ordersData?.data) ? ordersData.data : Array.isArray(ordersData) ? ordersData : [];
    }, [ordersData]);

    // Aggregate real orders and settled revenue per gig using stable gigId ObjectId strings
    const gigRows = useMemo(() => {
        return gigs.map((gig: any) => {
            const gigId = String(gig._id || gig.id);
            // Strict ID matching against authoritative order.gigId
            const linkedOrders = ordersList.filter((o: any) => String(o.gigId || o.gig?._id || o.gig) === gigId);
            const completedOrders = linkedOrders.filter((o: any) => ["completed", "COMPLETED"].includes(o.status));
            const revenue = completedOrders.reduce((sum: number, o: any) => sum + (o.totalAmount || 0), 0);

            return {
                id: gigId,
                title: gig.title,
                category: gig.category || "General",
                ordersCount: linkedOrders.length,
                completedCount: completedOrders.length,
                revenue,
                avgRating: Number(gig.rating || 0),
                reviewCount: Number(gig.reviewCount || 0),
            };
        });
    }, [gigs, ordersList]);

    const sortedRows = useMemo(() => {
        return [...gigRows].sort((a, b) => (b[sortKey] || 0) - (a[sortKey] || 0));
    }, [gigRows, sortKey]);

    const totalOrders = analytics?.completedOrders || 0;
    const activeOrders = analytics?.activeOrders || 0;
    const totalAllOrders = totalOrders + activeOrders;
    const completionRate = totalAllOrders > 0 ? Math.round((totalOrders / totalAllOrders) * 100) : 100;
    const totalRevenue = analytics?.lifetimeEarnings || 0;

    return (
        <div className="space-y-6">
            {/* Top KPI Header Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-slate-200/80 dark:border-zinc-800 shadow-2xs">
                    <div className="flex items-center gap-2 mb-2 text-emerald-600 dark:text-emerald-400">
                        <CheckCircle size={17} />
                        <span className="text-caption font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Completed Orders</span>
                    </div>
                    <span className="text-heading-h4 font-black font-mono tabular-nums text-slate-900 dark:text-zinc-50">
                        {totalOrders}
                    </span>
                    <p className="text-caption text-slate-400 dark:text-zinc-500 mt-0.5">Authoritative settlements</p>
                </div>

                <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-slate-200/80 dark:border-zinc-800 shadow-2xs">
                    <div className="flex items-center gap-2 mb-2 text-blue-600 dark:text-blue-400">
                        <Clock size={17} />
                        <span className="text-caption font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Active In-Progress</span>
                    </div>
                    <span className="text-heading-h4 font-black font-mono tabular-nums text-slate-900 dark:text-zinc-50">
                        {activeOrders}
                    </span>
                    <p className="text-caption text-slate-400 dark:text-zinc-500 mt-0.5">Under contract execution</p>
                </div>

                <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-slate-200/80 dark:border-zinc-800 shadow-2xs">
                    <div className="flex items-center gap-2 mb-2 text-indigo-600 dark:text-indigo-400">
                        <ShoppingCart size={17} />
                        <span className="text-caption font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Completion Rate</span>
                    </div>
                    <span className="text-heading-h4 font-black font-mono tabular-nums text-slate-900 dark:text-zinc-50">
                        {completionRate}%
                    </span>
                    <p className="text-caption text-slate-400 dark:text-zinc-500 mt-0.5">Delivered vs initiated</p>
                </div>

                <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-slate-200/80 dark:border-zinc-800 shadow-2xs">
                    <div className="flex items-center gap-2 mb-2 text-purple-600 dark:text-purple-400">
                        <IndianRupee size={17} />
                        <span className="text-caption font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Lifetime Revenue</span>
                    </div>
                    <span className="text-heading-h4 font-black font-mono tabular-nums text-slate-900 dark:text-zinc-50">
                        ₹{Number(totalRevenue).toLocaleString("en-IN")}
                    </span>
                    <p className="text-caption text-slate-400 dark:text-zinc-500 mt-0.5">Cumulative seller entitlement</p>
                </div>
            </div>

            {/* Consolidated Gig Performance Table */}
            <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-5 md:p-6 shadow-2xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-zinc-800/80 mb-4">
                    <div>
                        <h3 className="text-heading-h6 font-extrabold text-slate-900 dark:text-zinc-50 tracking-tight">
                            Gig Performance Breakdown
                        </h3>
                        <p className="text-caption text-slate-500 dark:text-zinc-400 mt-0.5">
                            Real-time order volumes and settled revenue per published service.
                        </p>
                    </div>

                    {/* Sort Selector */}
                    <div className="flex items-center gap-2">
                        <span className="text-caption font-bold text-slate-400 dark:text-zinc-500 flex items-center gap-1">
                            <ArrowUpDown size={12} />
                            <span>Sort:</span>
                        </span>
                        <select
                            value={sortKey}
                            onChange={(e) => setSortKey(e.target.value as SortKey)}
                            aria-label="Sort gigs by metric"
                            className="bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-700 dark:text-zinc-200 rounded-xl px-3 py-1.5 focus:outline-hidden focus:ring-2 focus:ring-blue-600 cursor-pointer"
                        >
                            <option value="revenue">Highest Revenue</option>
                            <option value="ordersCount">Most Orders</option>
                            <option value="avgRating">Highest Rating</option>
                        </select>
                    </div>
                </div>

                {sortedRows.length === 0 ? (
                    <div className="py-12 text-center text-xs text-slate-400 dark:text-zinc-500">
                        No active gigs found. Create your first gig to monitor service performance.
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead>
                                <tr className="border-b border-slate-100 dark:border-zinc-800 text-slate-400 dark:text-zinc-500 uppercase tracking-wider font-bold">
                                    <th className="pb-3 font-bold">Service / Gig</th>
                                    <th className="pb-3 font-bold text-center">Orders</th>
                                    <th className="pb-3 font-bold text-right">Settled Revenue</th>
                                    <th className="pb-3 font-bold text-right">Rating</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60 font-medium">
                                {sortedRows.map((gig) => (
                                    <tr key={gig.id} className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/40 transition-colors">
                                        <td className="py-3.5 pr-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 border border-indigo-200/50 dark:border-indigo-800/30 flex items-center justify-center shrink-0">
                                                    <MonitorPlay size={17} />
                                                </div>
                                                <div className="min-w-0">
                                                    <p
                                                        onClick={() => router.push(`/seller/gigs/${gig.id}`)}
                                                        className="font-bold text-slate-800 dark:text-zinc-200 truncate hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer max-w-sm sm:max-w-md"
                                                    >
                                                        {gig.title}
                                                    </p>
                                                    <p className="text-[11px] text-slate-400 dark:text-zinc-500 capitalize mt-0.5">
                                                        {gig.category}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="py-3.5 px-3 text-center font-mono font-bold text-slate-800 dark:text-zinc-200">
                                            {gig.ordersCount}
                                        </td>
                                        <td className="py-3.5 px-3 text-right font-mono font-extrabold text-slate-900 dark:text-zinc-100">
                                            ₹{Number(gig.revenue).toLocaleString("en-IN")}
                                        </td>
                                        <td className="py-3.5 pl-3 text-right">
                                            <div className="flex justify-end">
                                                <StarRow rating={gig.avgRating} reviewCount={gig.reviewCount} />
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
