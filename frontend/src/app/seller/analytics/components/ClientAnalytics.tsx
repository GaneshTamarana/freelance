"use client";

import React, { useMemo } from "react";
import { Users, DollarSign, Repeat, ArrowUpDown, Building, User } from "lucide-react";
import { EmptyState } from "@/app/_shared/components/feedback/EmptyState";

interface ClientAnalyticsProps {
    ordersData?: any;
    analytics?: any;
}

export function ClientAnalytics({ ordersData, analytics }: ClientAnalyticsProps) {
    const ordersList: any[] = useMemo(() => {
        return Array.isArray(ordersData?.data) ? ordersData.data : Array.isArray(ordersData) ? ordersData : [];
    }, [ordersData]);

    // Authoritative client aggregation derived from actual orders
    const { clientsList, totalClients, avgSpend, totalSpent, repeatRate } = useMemo(() => {
        const clientMap = new Map<string, {
            id: string;
            name: string;
            companyName?: string;
            avatar?: string;
            ordersCount: number;
            completedCount: number;
            totalValue: number;
            lastActive: Date;
        }>();

        ordersList.forEach((order: any) => {
            const rawClient = order.clientId || order.client;
            const clientId = String(rawClient?._id || rawClient?.id || rawClient || order.clientEmail || "unknown");
            if (clientId === "unknown") return;

            const clientName = rawClient?.firstName
                ? `${rawClient.firstName} ${rawClient.lastName || ""}`.trim()
                : rawClient?.name || order.clientName || "Client";

            const companyName = rawClient?.clientProfile?.companyName || rawClient?.companyName;
            const orderDate = new Date(order.createdAt || Date.now());
            const isCompleted = ["completed", "COMPLETED"].includes(order.status);
            const amount = order.totalAmount || 0;

            if (!clientMap.has(clientId)) {
                clientMap.set(clientId, {
                    id: clientId,
                    name: clientName,
                    companyName,
                    avatar: rawClient?.avatar,
                    ordersCount: 1,
                    completedCount: isCompleted ? 1 : 0,
                    totalValue: isCompleted ? amount : 0,
                    lastActive: orderDate,
                });
            } else {
                const existing = clientMap.get(clientId)!;
                existing.ordersCount += 1;
                if (isCompleted) {
                    existing.completedCount += 1;
                    existing.totalValue += amount;
                }
                if (orderDate > existing.lastActive) {
                    existing.lastActive = orderDate;
                }
            }
        });

        const list = Array.from(clientMap.values()).sort((a, b) => b.totalValue - a.totalValue || b.ordersCount - a.ordersCount);
        const distinctCount = list.length;
        const repeatCount = list.filter((c) => c.ordersCount > 1).length;
        const totalCompletedSpend = list.reduce((sum, c) => sum + c.totalValue, 0);
        const avg = distinctCount > 0 ? Math.round(totalCompletedSpend / distinctCount) : 0;
        const rate = distinctCount > 0 ? Math.round((repeatCount / distinctCount) * 100) : 0;

        return {
            clientsList: list,
            totalClients: distinctCount,
            avgSpend: avg,
            totalSpent: totalCompletedSpend,
            repeatRate: rate,
        };
    }, [ordersList]);

    return (
        <div className="space-y-6">
            {/* 4 Client Overview KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-slate-200/80 dark:border-zinc-800 shadow-2xs">
                    <div className="flex items-center gap-2 mb-2 text-indigo-600 dark:text-indigo-400">
                        <Users size={17} />
                        <span className="text-caption font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Total Clients</span>
                    </div>
                    <span className="text-heading-h4 font-black font-mono tabular-nums text-slate-900 dark:text-zinc-50">
                        {totalClients}
                    </span>
                    <p className="text-caption text-slate-400 dark:text-zinc-500 mt-0.5">Distinct contractual buyers</p>
                </div>

                <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-slate-200/80 dark:border-zinc-800 shadow-2xs">
                    <div className="flex items-center gap-2 mb-2 text-emerald-600 dark:text-emerald-400">
                        <DollarSign size={17} />
                        <span className="text-caption font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Avg. Client Spend</span>
                    </div>
                    <span className="text-heading-h4 font-black font-mono tabular-nums text-slate-900 dark:text-zinc-50">
                        ₹{avgSpend.toLocaleString("en-IN")}
                    </span>
                    <p className="text-caption text-slate-400 dark:text-zinc-500 mt-0.5">Per client average</p>
                </div>

                <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-slate-200/80 dark:border-zinc-800 shadow-2xs">
                    <div className="flex items-center gap-2 mb-2 text-blue-600 dark:text-blue-400">
                        <DollarSign size={17} />
                        <span className="text-caption font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Total Client Spend</span>
                    </div>
                    <span className="text-heading-h4 font-black font-mono tabular-nums text-slate-900 dark:text-zinc-50">
                        ₹{totalSpent.toLocaleString("en-IN")}
                    </span>
                    <p className="text-caption text-slate-400 dark:text-zinc-500 mt-0.5">Settled contract volume</p>
                </div>

                <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-slate-200/80 dark:border-zinc-800 shadow-2xs">
                    <div className="flex items-center gap-2 mb-2 text-purple-600 dark:text-purple-400">
                        <Repeat size={17} />
                        <span className="text-caption font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Repeat Client Rate</span>
                    </div>
                    <span className="text-heading-h4 font-black font-mono tabular-nums text-slate-900 dark:text-zinc-50">
                        {repeatRate}%
                    </span>
                    <p className="text-caption text-slate-400 dark:text-zinc-500 mt-0.5">Buyers with &gt;1 order</p>
                </div>
            </div>

            {/* Top Clients Table */}
            <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-5 md:p-6 shadow-2xs">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-zinc-800/80 mb-4">
                    <div>
                        <h3 className="text-heading-h6 font-extrabold text-slate-900 dark:text-zinc-50 tracking-tight">
                            Client Relationships &amp; Volume
                        </h3>
                        <p className="text-caption text-slate-500 dark:text-zinc-400 mt-0.5">
                            Authoritative order history aggregated per client account.
                        </p>
                    </div>
                </div>

                {clientsList.length === 0 ? (
                    <EmptyState
                        icon={Users}
                        title="No client relationships yet"
                        description="Once clients hire you through gigs or accepted proposals, their engagement metrics will appear here."
                        compact
                    />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead>
                                <tr className="border-b border-slate-100 dark:border-zinc-800 text-slate-400 dark:text-zinc-500 uppercase tracking-wider font-bold">
                                    <th className="pb-3 font-bold">Client / Organization</th>
                                    <th className="pb-3 font-bold text-center">Orders</th>
                                    <th className="pb-3 font-bold text-right">Settled Value</th>
                                    <th className="pb-3 font-bold text-right">Last Active</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60 font-medium">
                                {clientsList.map((client) => {
                                    const initials = client.name
                                        .split(" ")
                                        .map((n: string) => n[0])
                                        .slice(0, 2)
                                        .join("")
                                        .toUpperCase() || "CL";

                                    return (
                                        <tr key={client.id} className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/40 transition-colors">
                                            <td className="py-3.5 pr-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-9 h-9 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 border border-purple-200/50 dark:border-purple-800/30 flex items-center justify-center font-bold font-mono shrink-0">
                                                        {initials}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="font-bold text-slate-800 dark:text-zinc-200 truncate">
                                                            {client.name}
                                                        </p>
                                                        {client.companyName && (
                                                            <p className="text-[11px] text-slate-400 dark:text-zinc-500 flex items-center gap-1 mt-0.5">
                                                                <Building size={11} />
                                                                <span>{client.companyName}</span>
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="py-3.5 px-3 text-center font-mono font-bold text-slate-800 dark:text-zinc-200">
                                                {client.ordersCount}
                                            </td>
                                            <td className="py-3.5 px-3 text-right font-mono font-extrabold text-slate-900 dark:text-zinc-100">
                                                ₹{client.totalValue.toLocaleString("en-IN")}
                                            </td>
                                            <td className="py-3.5 pl-3 text-right font-mono text-slate-500 dark:text-zinc-400">
                                                {client.lastActive.toLocaleDateString("en-IN", {
                                                    day: "numeric",
                                                    month: "short",
                                                    year: "numeric",
                                                })}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
