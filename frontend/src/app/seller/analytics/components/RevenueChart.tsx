"use client";

import React, { useState } from "react";
import {
    AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    BarChart, Bar,
} from "recharts";
import { TrendingUp, ShoppingBag } from "lucide-react";

type ChartMetric = "revenue" | "orders";

interface RevenueChartProps {
    analytics: any;
}

function CustomTooltip({ active, payload, label, metric }: any) {
    if (!active || !payload?.length) return null;
    const value = payload[0]?.value ?? 0;
    const isRevenue = metric === "revenue";

    return (
        <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200 dark:border-zinc-800 shadow-lg p-3 min-w-[130px]">
            <p className="text-caption font-bold text-slate-600 dark:text-zinc-400 mb-0.5">{label}</p>
            <p className="text-body-reg font-black font-mono tabular-nums text-slate-900 dark:text-zinc-50 leading-tight">
                {isRevenue ? `₹${Number(value).toLocaleString("en-IN")}` : `${value} orders`}
            </p>
            <p className="text-caption font-semibold text-blue-600 dark:text-blue-400 mt-0.5">
                {isRevenue ? "Seller Entitlement" : "Completed Orders"}
            </p>
        </div>
    );
}

export function RevenueChart({ analytics }: RevenueChartProps) {
    const [metric, setMetric] = useState<ChartMetric>("revenue");

    const rawChartData: any[] = analytics?.chartData || [];
    const hasData = rawChartData.some((item) => (item.earnings || 0) > 0 || (item.orders || 0) > 0);

    const formattedData = rawChartData.map((item) => {
        // format "08-2026" to "Aug 2026"
        const [monthNum, year] = (item.month || "").split("-");
        const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        const monthName = monthNum ? monthNames[parseInt(monthNum, 10) - 1] || monthNum : "";
        const formattedLabel = `${monthName} ${year}`;

        return {
            ...item,
            label: formattedLabel,
            displayValue: metric === "revenue" ? item.earnings || 0 : item.orders || 0,
        };
    });

    const total6MonthsRevenue = rawChartData.reduce((acc, curr) => acc + (curr.earnings || 0), 0);
    const total6MonthsOrders = rawChartData.reduce((acc, curr) => acc + (curr.orders || 0), 0);

    return (
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-5 md:p-6 shadow-2xs">
            {/* Header row */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-zinc-800/80">
                <div>
                    <div className="flex items-center gap-2">
                        <span className="text-body-sm font-bold text-slate-800 dark:text-zinc-200 tracking-tight">
                            {metric === "revenue" ? "6-Month Revenue Trend" : "6-Month Order Volume"}
                        </span>
                    </div>
                    <p className="text-caption text-slate-500 dark:text-zinc-400 mt-0.5">
                        Authoritative rolling 6-month performance derived from ledger settlements.
                    </p>
                </div>

                {/* Metric Selector Toggle */}
                <div className="inline-flex items-center p-1 bg-slate-100 dark:bg-zinc-800 rounded-xl">
                    <button
                        type="button"
                        onClick={() => setMetric("revenue")}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                            metric === "revenue"
                                ? "bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-2xs"
                                : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200"
                        }`}
                    >
                        <TrendingUp size={13} />
                        <span>Revenue (₹)</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setMetric("orders")}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                            metric === "orders"
                                ? "bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-2xs"
                                : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200"
                        }`}
                    >
                        <ShoppingBag size={13} />
                        <span>Orders</span>
                    </button>
                </div>
            </div>

            {/* Total Highlight Bar */}
            <div className="flex items-center gap-6 py-4">
                <div>
                    <span className="text-overline font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500 block">
                        {metric === "revenue" ? "6-Month Total Earnings" : "6-Month Total Orders"}
                    </span>
                    <span className="text-heading-h4 font-black font-mono tabular-nums text-slate-900 dark:text-zinc-50">
                        {metric === "revenue"
                            ? `₹${total6MonthsRevenue.toLocaleString("en-IN")}`
                            : `${total6MonthsOrders} orders`}
                    </span>
                </div>
                <div className="h-8 w-[1px] bg-slate-200 dark:bg-zinc-800" />
                <div>
                    <span className="text-overline font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500 block">
                        Current Month
                    </span>
                    <span className="text-heading-h4 font-black font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                        {metric === "revenue"
                            ? `₹${(analytics?.netEarnings ?? 0).toLocaleString("en-IN")}`
                            : `${rawChartData[rawChartData.length - 1]?.orders ?? 0} orders`}
                    </span>
                </div>
            </div>

            {/* Chart Canvas */}
            <div className="w-full h-64 sm:h-72 mt-2">
                {!hasData ? (
                    <div className="w-full h-full flex flex-col items-center justify-center text-center p-6 bg-slate-50/50 dark:bg-zinc-800/20 rounded-xl border border-dashed border-slate-200 dark:border-zinc-800">
                        <ShoppingBag size={24} className="text-slate-400 mb-2" />
                        <p className="text-sm font-bold text-slate-700 dark:text-zinc-300">No revenue data in this period</p>
                        <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">Completed order earnings will populate here automatically.</p>
                    </div>
                ) : metric === "revenue" ? (
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={formattedData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                            <defs>
                                <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.25} />
                                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" className="text-slate-100 dark:text-zinc-800" />
                            <XAxis
                                dataKey="label"
                                axisLine={false}
                                tickLine={false}
                                tick={{ fill: "currentColor", fontSize: 12 }}
                                className="text-slate-400 dark:text-zinc-500"
                            />
                            <YAxis
                                axisLine={false}
                                tickLine={false}
                                tick={{ fill: "currentColor", fontSize: 12 }}
                                tickFormatter={(val) => `₹${val >= 1000 ? `${val / 1000}k` : val}`}
                                className="text-slate-400 dark:text-zinc-500"
                            />
                            <Tooltip content={<CustomTooltip metric="revenue" />} />
                            <Area
                                type="monotone"
                                dataKey="displayValue"
                                stroke="#2563eb"
                                strokeWidth={2.5}
                                fillOpacity={1}
                                fill="url(#revenueGrad)"
                                dot={{ fill: "#2563eb", strokeWidth: 2, r: 4 }}
                                activeDot={{ r: 6 }}
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                ) : (
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={formattedData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" className="text-slate-100 dark:text-zinc-800" />
                            <XAxis
                                dataKey="label"
                                axisLine={false}
                                tickLine={false}
                                tick={{ fill: "currentColor", fontSize: 12 }}
                                className="text-slate-400 dark:text-zinc-500"
                            />
                            <YAxis
                                axisLine={false}
                                tickLine={false}
                                tick={{ fill: "currentColor", fontSize: 12 }}
                                allowDecimals={false}
                                className="text-slate-400 dark:text-zinc-500"
                            />
                            <Tooltip content={<CustomTooltip metric="orders" />} />
                            <Bar
                                dataKey="displayValue"
                                fill="#3b82f6"
                                radius={[6, 6, 0, 0]}
                                barSize={32}
                            />
                        </BarChart>
                    </ResponsiveContainer>
                )}
            </div>
        </div>
    );
}
