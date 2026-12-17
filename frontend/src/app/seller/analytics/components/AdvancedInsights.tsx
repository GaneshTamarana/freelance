"use client";

import React, { useMemo } from "react";
import { Sparkles, TrendingUp, CheckCircle2, ShieldCheck, ShoppingBag, Star, DollarSign } from "lucide-react";
import { EmptyState } from "@/app/_shared/components/feedback/EmptyState";

interface AdvancedInsightsProps {
    analytics?: any;
    ordersData?: any;
    gigs?: any[];
}

export function AdvancedInsights({ analytics, ordersData, gigs = [] }: AdvancedInsightsProps) {
    const ordersList: any[] = useMemo(() => {
        return Array.isArray(ordersData?.data) ? ordersData.data : Array.isArray(ordersData) ? ordersData : [];
    }, [ordersData]);

    const completedOrders = analytics?.completedOrders || 0;
    const lifetimeEarnings = analytics?.lifetimeEarnings || 0;
    const activeOrders = analytics?.activeOrders || 0;
    const avgRating = Number(analytics?.avgRating || 5.0);

    const insights = useMemo(() => {
        const list: { title: string; desc: string; type: "growth" | "tip" | "quality"; icon: any }[] = [];

        if (completedOrders > 0) {
            const avgOrderValue = Math.round(lifetimeEarnings / completedOrders);
            list.push({
                title: `Average Order Value: ₹${avgOrderValue.toLocaleString("en-IN")}`,
                desc: `Across ${completedOrders} completed contracts, your average ticket size is ₹${avgOrderValue.toLocaleString("en-IN")}. Consider offering multi-tier packages to increase revenue per client.`,
                type: "growth",
                icon: DollarSign,
            });
        }

        if (activeOrders > 0) {
            list.push({
                title: `Active Pipeline: ${activeOrders} In-Progress Contracts`,
                desc: `You currently have ${activeOrders} orders actively executing. Submitting early milestone deliverables consistently improves client satisfaction and increases repeat hire rates.`,
                type: "tip",
                icon: ShoppingBag,
            });
        }

        if (avgRating >= 4.5 && completedOrders > 0) {
            list.push({
                title: `Strong Quality Rating: ${avgRating.toFixed(1)} ★`,
                desc: `Your verified client rating is in top standing. High-rated sellers receive priority placement in the FreelanceHub marketplace search rankings.`,
                type: "quality",
                icon: Star,
            });
        }

        return list;
    }, [completedOrders, lifetimeEarnings, activeOrders, avgRating]);

    return (
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-5 md:p-6 shadow-2xs space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-zinc-800/80">
                <div>
                    <h3 className="text-heading-h6 font-extrabold text-slate-900 dark:text-zinc-50 tracking-tight">
                        Business &amp; Performance Insights
                    </h3>
                    <p className="text-caption text-slate-500 dark:text-zinc-400 mt-0.5">
                        Data-backed performance patterns derived from your active contracts and order completions.
                    </p>
                </div>
                <div className="w-9 h-9 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 border border-purple-200/50 dark:border-purple-800/30 flex items-center justify-center shrink-0">
                    <Sparkles size={18} />
                </div>
            </div>

            {insights.length === 0 ? (
                <EmptyState
                    icon={Sparkles}
                    title="No insights generated yet"
                    description="As you publish services, win bids, and complete client orders, actionable performance insights will populate here."
                    compact
                />
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {insights.map((item, idx) => {
                        const Icon = item.icon;
                        return (
                            <div
                                key={idx}
                                className="bg-slate-50/70 dark:bg-zinc-800/40 border border-slate-200/60 dark:border-zinc-800 rounded-xl p-4 flex flex-col justify-between space-y-3"
                            >
                                <div className="flex items-center gap-2.5">
                                    <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                                        <Icon size={16} />
                                    </div>
                                    <h4 className="text-xs font-bold text-slate-900 dark:text-zinc-100 leading-snug">
                                        {item.title}
                                    </h4>
                                </div>
                                <p className="text-[11px] text-slate-500 dark:text-zinc-400 leading-relaxed">
                                    {item.desc}
                                </p>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
