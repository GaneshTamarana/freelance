"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
    ArrowLeft,
    DollarSign,
    CheckCircle2,
    Clock,
    Star,
    BarChart3,
    Edit3,
    Activity,
    Target,
    Briefcase,
    TrendingUp,
    Zap,
    ExternalLink,
    Layers
} from "lucide-react";
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer
} from "recharts";
import { GigAnalyticsSkeleton } from "@/components/skeletons/variants/GigAnalyticsSkeleton";
import { freelanceApi } from "@/lib/freelance-api";
import SellerWorkspaceHeader from "@/app/seller/components/layout/SellerWorkspaceHeader";
import { toast } from "sonner";

export default function GigAnalyticsPage() {
    const { id } = useParams();
    const router = useRouter();
    const [analytics, setAnalytics] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [activeChartTab, setActiveChartTab] = useState<"earnings" | "orders">("earnings");

    useEffect(() => {
        const fetchAnalytics = async () => {
            try {
                const data = await freelanceApi.getGigAnalytics(id as string);
                setAnalytics(data);
            } catch (err: any) {
                toast.error(err.response?.data?.message || "Failed to load analytics");
            } finally {
                setLoading(false);
            }
        };

        if (id) fetchAnalytics();
    }, [id]);

    if (loading) {
        return <GigAnalyticsSkeleton />;
    }

    if (!analytics) return null;

    const { gig, stats, chartData } = analytics;

    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            maximumFractionDigits: 0
        }).format(val);
    };

    const formatMonthLabel = (label: string) => {
        if (!label || !label.includes('-')) return label;
        const [m] = label.split('-');
        const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        return monthNames[parseInt(m) - 1] || label;
    };

    const displayChartData = chartData && chartData.length > 0
        ? chartData.map((d: any) => ({
            ...d,
            monthLabel: formatMonthLabel(d.month)
        }))
        : [];

    return (
        <div className="min-h-screen bg-[#F4F6F9] dark:bg-zinc-950 font-plus-jakarta font-sans pb-20 overflow-x-hidden text-slate-900 dark:text-zinc-100">
            <SellerWorkspaceHeader />

            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 pt-[80px]">

                {/* ── Unboxed Minimal Page Header with Bottom Divider ── */}
                <div className="pb-5 border-b border-slate-200/80 dark:border-zinc-800 mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2 mb-1.5">
                            <button
                                onClick={() => router.push("/seller/gigs")}
                                className="text-body-sm font-semibold text-slate-500 dark:text-zinc-400 hover:text-blue-600 dark:hover:text-blue-400 flex items-center gap-1 transition-colors cursor-pointer"
                            >
                                <ArrowLeft size={14} />
                                <span>Gigs</span>
                            </button>
                            <span className="text-slate-300 dark:text-zinc-700">/</span>
                            <span className="text-caption font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 px-2 py-0.5 rounded uppercase tracking-wider">
                                {gig.category || "Analytics"}
                            </span>
                            {gig.rating > 0 && (
                                <div className="flex items-center gap-1 text-slate-600 dark:text-zinc-300 text-caption font-semibold">
                                    <Star size={12} className="fill-amber-400 text-amber-400" />
                                    <span>{gig.rating.toFixed(1)}</span>
                                </div>
                            )}
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-zinc-50 tracking-tight line-clamp-1">
                            {gig.title}
                        </h1>
                        <p className="text-body-sm text-slate-500 dark:text-zinc-400 font-medium mt-1">
                            Detailed performance analytics, conversion trends, and package health metrics.
                        </p>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center gap-2.5 w-full sm:w-auto shrink-0">
                        <button
                            onClick={() => router.push(`/service/${gig._id || id}?from=seller`)}
                            className="h-10 px-4 flex items-center gap-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-md text-sm font-bold text-slate-900 dark:text-zinc-100 hover:bg-slate-50 dark:hover:bg-zinc-800/80 shadow-2xs cursor-pointer transition-all"
                        >
                            <ExternalLink size={14} className="text-slate-500 dark:text-zinc-400" />
                            <span>View Storefront</span>
                        </button>
                        <button
                            onClick={() => router.push(`/seller/edit-gig/${gig._id || id}`)}
                            className="h-10 px-4 flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-sm font-bold shadow-xs shadow-blue-500/20 cursor-pointer transition-all"
                        >
                            <Edit3 size={14} />
                            <span>Edit Gig</span>
                        </button>
                    </div>
                </div>

                {/* ── STATS ROW (6 Clean Stat Boxes) ── */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 mb-6">
                    {[
                        { label: "Total Earnings", val: formatCurrency(stats?.totalEarnings || 0), icon: DollarSign, color: "text-blue-600 dark:text-blue-400", bg: "bg-blue-50 dark:bg-blue-950/40" },
                        { label: "Total Orders", val: stats?.totalOrders || 0, icon: Briefcase, color: "text-indigo-600 dark:text-indigo-400", bg: "bg-indigo-50 dark:bg-indigo-950/40" },
                        { label: "Active Orders", val: Math.max(0, (stats?.totalOrders || 0) - (stats?.completedOrders || 0) - (stats?.cancelledOrders || 0)), icon: Target, color: "text-amber-600 dark:text-amber-400", bg: "bg-amber-50 dark:bg-amber-950/40" },
                        { label: "Impressions", val: stats?.impressions >= 1000 ? `${(stats.impressions / 1000).toFixed(1)}k` : (stats?.impressions || 0), icon: BarChart3, color: "text-sky-600 dark:text-sky-400", bg: "bg-sky-50 dark:bg-sky-950/40" },
                        { label: "Avg. Price", val: formatCurrency(stats?.avgOrderValue || 0), icon: Zap, color: "text-purple-600 dark:text-purple-400", bg: "bg-purple-50 dark:bg-purple-950/40" },
                        { label: "Completion Rate", val: stats?.fulfillmentRate !== undefined ? `${Math.round(stats.fulfillmentRate)}%` : "100%", icon: CheckCircle2, color: "text-emerald-600 dark:text-emerald-400", bg: "bg-emerald-50 dark:bg-emerald-950/40" }
                    ].map((stat, i) => (
                        <div
                            key={i}
                            className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-xl p-4 shadow-2xs flex items-center gap-3"
                        >
                            <div className={`w-9 h-9 rounded-lg ${stat.bg} ${stat.color} flex items-center justify-center shrink-0`}>
                                <stat.icon size={16} />
                            </div>
                            <div className="min-w-0">
                                <p className="text-caption font-semibold text-slate-500 dark:text-zinc-400 truncate select-none leading-none">{stat.label}</p>
                                <p className="text-lg font-bold text-slate-900 dark:text-zinc-100 font-mono tabular-nums mt-1 leading-tight">{stat.val}</p>
                            </div>
                        </div>
                    ))}
                </div>

                {/* ── MAIN ANALYTICS GRID ── */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

                    {/* Left Column (8 Cols) */}
                    <div className="lg:col-span-8 space-y-6">

                        {/* Revenue & Volume Chart Card */}
                        <div className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-xl p-5 sm:p-6 shadow-2xs">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                                <div>
                                    <h3 className="text-heading-h6 font-bold text-slate-900 dark:text-zinc-100 tracking-tight">Performance Trends</h3>
                                    <p className="text-caption font-medium text-slate-500 dark:text-zinc-400 mt-0.5">Track revenue growth and order volume over time</p>
                                </div>
                                <div className="flex bg-slate-100 dark:bg-zinc-800 p-1 rounded-lg border border-slate-200/60 dark:border-zinc-700/60 w-full sm:w-fit">
                                    <button
                                        onClick={() => setActiveChartTab("earnings")}
                                        className={`flex-1 sm:flex-none px-4 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${
                                            activeChartTab === "earnings"
                                                ? "bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-2xs"
                                                : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200"
                                        }`}
                                    >
                                        Revenue (₹)
                                    </button>
                                    <button
                                        onClick={() => setActiveChartTab("orders")}
                                        className={`flex-1 sm:flex-none px-4 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${
                                            activeChartTab === "orders"
                                                ? "bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-2xs"
                                                : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200"
                                        }`}
                                    >
                                        Orders
                                    </button>
                                </div>
                            </div>

                            <div className="h-[260px] sm:h-[290px] w-full flex items-center justify-center relative">
                                {displayChartData.length > 0 ? (
                                    <ResponsiveContainer width="100%" height="100%">
                                        <AreaChart key={activeChartTab} data={displayChartData}>
                                            <defs>
                                                <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%" stopColor={activeChartTab === "earnings" ? "#2563EB" : "#10B981"} stopOpacity={0.2} />
                                                    <stop offset="95%" stopColor={activeChartTab === "earnings" ? "#2563EB" : "#10B981"} stopOpacity={0} />
                                                </linearGradient>
                                            </defs>
                                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" opacity={0.6} />
                                            <XAxis
                                                dataKey="monthLabel"
                                                axisLine={false}
                                                tickLine={false}
                                                tick={{ fill: '#64748B', fontSize: 11, fontWeight: 600 }}
                                                dy={10}
                                            />
                                            <YAxis
                                                axisLine={false}
                                                tickLine={false}
                                                tick={{ fill: '#64748B', fontSize: 11, fontWeight: 600 }}
                                                tickFormatter={(val) => activeChartTab === "earnings" ? `₹${val >= 1000 ? (val / 1000).toFixed(1) + 'k' : val}` : val}
                                            />
                                            <Tooltip
                                                contentStyle={{
                                                    backgroundColor: '#0F172A',
                                                    borderRadius: '8px',
                                                    border: 'none',
                                                    boxShadow: '0 10px 25px -5px rgba(0,0,0,0.3)',
                                                    padding: '8px 12px'
                                                }}
                                                itemStyle={{ fontSize: '12px', fontWeight: 700, color: '#F8FAFC' }}
                                                labelStyle={{ fontSize: '10px', fontWeight: 600, color: '#94A3B8', marginBottom: '2px', textTransform: 'uppercase' }}
                                                formatter={(value: any) => [activeChartTab === "earnings" ? formatCurrency(value) : `${value} Orders`, activeChartTab === "earnings" ? "Revenue" : "Orders"]}
                                            />
                                            <Area
                                                type="monotone"
                                                dataKey={activeChartTab}
                                                stroke={activeChartTab === "earnings" ? "#2563EB" : "#10B981"}
                                                strokeWidth={2.5}
                                                fillOpacity={1}
                                                fill="url(#colorValue)"
                                                animationDuration={1200}
                                            />
                                        </AreaChart>
                                    </ResponsiveContainer>
                                ) : (
                                    <div className="flex flex-col items-center gap-2.5 text-center">
                                        <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-zinc-800 flex items-center justify-center text-slate-400">
                                            <BarChart3 size={20} />
                                        </div>
                                        <div>
                                            <p className="text-body-sm font-bold text-slate-800 dark:text-zinc-200 mb-0.5">No trend data yet</p>
                                            <p className="text-caption font-medium text-slate-500 dark:text-zinc-400 max-w-[220px]">Orders will automatically generate performance charts.</p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Active Packages Pricing Card */}
                        <div className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-xl p-5 sm:p-6 shadow-2xs">
                            <div className="flex items-center justify-between mb-4">
                                <div>
                                    <h3 className="text-heading-h6 font-bold text-slate-900 dark:text-zinc-100 tracking-tight">Active Packages Pricing</h3>
                                    <p className="text-caption font-medium text-slate-500 dark:text-zinc-400 mt-0.5">Current pricing tiers configured for this gig</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                {[
                                    { name: "Basic", pkg: gig.basicPackage, border: "border-slate-200 dark:border-zinc-800", badgeBg: "bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300" },
                                    { name: "Standard", pkg: gig.standardPackage, border: "border-slate-200 dark:border-zinc-800", badgeBg: "bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300" },
                                    { name: "Premium", pkg: gig.premiumPackage, border: "border-blue-300 dark:border-blue-900/60 bg-blue-50/20 dark:bg-blue-950/20", badgeBg: "bg-blue-600 text-white" }
                                ].map((tier, i) => {
                                    const price = tier.pkg?.price ?? 0;
                                    const delivery = tier.pkg?.deliveryDays ?? "—";
                                    const revisions = tier.pkg?.revisions ?? "—";
                                    const desc = tier.pkg?.description || "No package description.";
                                    const title = tier.pkg?.name || tier.name;

                                    return (
                                        <div key={i} className={`p-4.5 border rounded-xl flex flex-col justify-between ${tier.border} transition-all`}>
                                            <div>
                                                <div className="flex items-center justify-between gap-2 mb-2 select-none">
                                                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${tier.badgeBg}`}>
                                                        {tier.name}
                                                    </span>
                                                    <span className="text-base font-black text-slate-900 dark:text-zinc-100 font-mono tabular-nums">
                                                        ₹{price.toLocaleString()}
                                                    </span>
                                                </div>
                                                <h4 className="text-body-sm font-bold text-slate-800 dark:text-zinc-200 line-clamp-1 mb-1">{title}</h4>
                                                <p className="text-caption font-medium text-slate-500 dark:text-zinc-400 leading-normal line-clamp-3">{desc}</p>
                                            </div>
                                            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between text-caption font-semibold text-slate-500 dark:text-zinc-400 select-none">
                                                <span className="flex items-center gap-1">
                                                    <Clock size={12} /> {delivery} Days
                                                </span>
                                                <span>{revisions === 99 || revisions === '99' || revisions === 'unlimited' ? 'Unlimited Revs' : `${revisions} Revs`}</span>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    {/* Right Column Section (4 Cols) */}
                    <div className="lg:col-span-4 space-y-6">

                        {/* Gig Health Card */}
                        <div className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-xl p-5 shadow-2xs">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-body-reg font-bold text-slate-900 dark:text-zinc-100">Gig Health Score</h3>
                                <div className="px-2.5 py-0.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-900/60 rounded-full text-caption font-bold select-none">
                                    Optimal
                                </div>
                            </div>

                            <div className="flex flex-col items-center py-2">
                                <div className="relative size-24 mb-4 select-none">
                                    <svg className="size-full" viewBox="0 0 36 36">
                                        <path
                                            className="text-slate-100 dark:text-zinc-800"
                                            strokeDasharray="100, 100"
                                            stroke="currentColor"
                                            strokeWidth="3"
                                            fill="none"
                                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                                        />
                                        <motion.path
                                            initial={{ strokeDasharray: "0, 100" }}
                                            animate={{ strokeDasharray: `${stats?.healthScore || 85}, 100` }}
                                            transition={{ duration: 1.2, ease: "easeOut" }}
                                            className="text-blue-600 dark:text-blue-500"
                                            stroke="currentColor"
                                            strokeWidth="3"
                                            strokeLinecap="round"
                                            fill="none"
                                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                                        />
                                    </svg>
                                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                                        <span className="text-xl font-black text-slate-900 dark:text-zinc-100 font-mono tabular-nums leading-none">
                                            {stats?.healthScore || 85}%
                                        </span>
                                        <span className="text-[9px] font-bold text-slate-400 dark:text-zinc-500 uppercase mt-0.5">Score</span>
                                    </div>
                                </div>
                                <p className="text-center text-caption font-medium text-slate-600 dark:text-zinc-400 leading-normal">
                                    {(stats?.healthScore || 85) > 80
                                        ? `Your gig is performing better than ${Math.min(99, (stats?.healthScore || 85) - 4)}% of similar services.`
                                        : "Optimizing your delivery time and response rate could boost your visibility."}
                                </p>
                            </div>

                            <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-slate-100 dark:border-zinc-800">
                                <div className="text-center">
                                    <div className="text-base font-bold text-slate-900 dark:text-zinc-100 font-mono tabular-nums">
                                        {stats?.impressions >= 1000 ? `${(stats.impressions / 1000).toFixed(1)}k` : (stats?.impressions || 0)}
                                    </div>
                                    <div className="text-caption font-semibold text-slate-400 dark:text-zinc-500">Impressions</div>
                                </div>
                                <div className="text-center border-l border-slate-100 dark:border-zinc-800">
                                    <div className="text-base font-bold text-slate-900 dark:text-zinc-100 font-mono tabular-nums">
                                        {stats?.totalOrders > 0 ? ((stats.totalOrders / (stats.impressions || 1)) * 100).toFixed(1) : "0.0"}%
                                    </div>
                                    <div className="text-caption font-semibold text-slate-400 dark:text-zinc-500">Conversion</div>
                                </div>
                            </div>
                        </div>

                        {/* Market Position Card */}
                        <div className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-xl p-5 shadow-2xs relative overflow-hidden">
                            <div className="flex items-center gap-2.5 mb-3">
                                <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                                    <TrendingUp size={16} />
                                </div>
                                <div>
                                    <p className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">Market Position</p>
                                    <h4 className="text-lg font-bold text-slate-900 dark:text-zinc-100 leading-tight">Top 15% in Category</h4>
                                </div>
                            </div>

                            <p className="text-caption font-medium text-slate-500 dark:text-zinc-400 mb-4">
                                Ranking among all active services in {gig.category || "this category"}.
                            </p>

                            <div className="space-y-1.5">
                                <div className="flex justify-between text-caption font-bold text-slate-600 dark:text-zinc-400">
                                    <span>Category Rank</span>
                                    <span className="text-blue-600 dark:text-blue-400 font-mono">85 / 100</span>
                                </div>
                                <div className="h-1.5 w-full bg-slate-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                                    <motion.div
                                        initial={{ width: 0 }}
                                        animate={{ width: '85%' }}
                                        transition={{ duration: 1.2, ease: "easeOut" }}
                                        className="h-full bg-blue-600 dark:bg-blue-500 rounded-full"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Order Performance Metrics */}
                        <div className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-xl p-5 shadow-2xs">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-body-reg font-bold text-slate-900 dark:text-zinc-100">Order Delivery Metrics</h3>
                                <div className="w-6 h-6 rounded-full bg-slate-100 dark:bg-zinc-800 flex items-center justify-center text-slate-500">
                                    <Activity size={13} />
                                </div>
                            </div>

                            <div className="space-y-4">
                                {[
                                    { label: "Completed Orders", val: stats?.completedOrders || 0, max: (stats?.completedOrders || 0) + (stats?.cancelledOrders || 0) || 1, color: "bg-blue-600" },
                                    { label: "Cancelled Orders", val: stats?.cancelledOrders || 0, max: (stats?.completedOrders || 0) + (stats?.cancelledOrders || 0) || 1, color: "bg-red-500", labelColor: "text-red-600 dark:text-red-400" },
                                    { label: "Response Rate", val: 100, max: 100, color: "bg-emerald-500", suffix: "%" },
                                    { label: "On-Time Delivery", val: 100, max: 100, color: "bg-blue-500", suffix: "%" }
                                ].map((m, i) => (
                                    <div key={i} className="space-y-1.5">
                                        <div className="flex justify-between items-center text-caption font-semibold">
                                            <span className="text-slate-500 dark:text-zinc-400">{m.label}</span>
                                            <span className={m.labelColor || "text-slate-800 dark:text-zinc-200 font-bold font-mono tabular-nums"}>
                                                {m.val}{m.suffix}
                                            </span>
                                        </div>
                                        <div className="h-1 w-full bg-slate-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                                            <motion.div
                                                initial={{ width: 0 }}
                                                animate={{ width: `${m.max > 0 ? (m.val / m.max) * 100 : 100}%` }}
                                                transition={{ delay: 0.2 + (i * 0.05), duration: 0.8 }}
                                                className={`h-full ${m.color} rounded-full`}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                    </div>
                </div>

            </div>
        </div>
    );
}
