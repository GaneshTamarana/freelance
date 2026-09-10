"use client";

import React from "react";
import { motion } from "framer-motion";
import {
    Wallet, Lock, TrendingUp, ShoppingBag
} from "lucide-react";

interface SellerStatsGridProps {
    analytics: any;
    sellerProfile?: any;
}

function buildPrimaryCards(analytics: any) {
    return [
        {
            label:       "Available Balance",
            value:       analytics?.availableBalance ?? 0,
            format:      "currency",
            sub:         "Ready to withdraw",
            comparison:  "available now",
            icon:        Wallet,
            color:       "text-emerald-600 dark:text-emerald-400",
            bg:          "bg-emerald-50 dark:bg-emerald-950/40",
            border:      "border-emerald-200/50 dark:border-emerald-800/30",
        },
        {
            label:       "Pending Clearance",
            value:       analytics?.pendingClearance ?? 0,
            format:      "currency",
            sub:         "3-day hold window",
            comparison:  "clears automatically",
            icon:        Lock,
            color:       "text-blue-600 dark:text-blue-400",
            bg:          "bg-blue-50 dark:bg-blue-950/40",
            border:      "border-blue-200/50 dark:border-blue-800/30",
        },
        {
            label:       "Lifetime Earnings",
            value:       analytics?.lifetimeEarnings ?? 0,
            format:      "currency",
            sub:         "Total payout entitlement",
            comparison:  "all time",
            icon:        TrendingUp,
            color:       "text-indigo-600 dark:text-indigo-400",
            bg:          "bg-indigo-50 dark:bg-indigo-950/40",
            border:      "border-indigo-200/50 dark:border-indigo-800/30",
        },
        {
            label:       "Active Workload",
            value:       analytics?.activeOrders ?? 0,
            format:      "number",
            sub:         `${analytics?.completedOrders ?? 0} completed orders`,
            comparison:  "in progress",
            icon:        ShoppingBag,
            color:       "text-purple-600 dark:text-purple-400",
            bg:          "bg-purple-50 dark:bg-purple-950/40",
            border:      "border-purple-200/50 dark:border-purple-800/30",
        },
    ];
}

function PrimaryCard({ stat, index }: { stat: ReturnType<typeof buildPrimaryCards>[0]; index: number }) {
    const Icon = stat.icon;
    const formatted = stat.format === "currency"
        ? `₹${Number(stat.value).toLocaleString("en-IN")}`
        : stat.value;

    return (
        <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            className={`bg-white dark:bg-zinc-900 rounded-2xl p-5 md:p-6 border border-slate-200/80 dark:border-zinc-800 shadow-2xs hover:shadow-md transition-all duration-200 min-w-0`}
        >
            <div className="flex items-center justify-between mb-3.5">
                <div className={`w-10 h-10 rounded-xl ${stat.bg} ${stat.color} ${stat.border} border flex items-center justify-center`}>
                    <Icon size={19} strokeWidth={2.2} />
                </div>
            </div>

            <div className="flex flex-col gap-0.5">
                <span className="text-overline font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 block">
                    {stat.label}
                </span>
                <span className="text-heading-h4 md:text-heading-h3 font-extrabold font-mono tabular-nums text-slate-900 dark:text-zinc-50 leading-tight truncate mt-0.5">
                    {formatted}
                </span>
                <span className="text-caption font-medium text-slate-500 dark:text-zinc-400 mt-1">
                    {stat.sub} · <span className="text-slate-400 dark:text-zinc-500">{stat.comparison}</span>
                </span>
            </div>
        </motion.div>
    );
}

export function SellerStatsGrid({ analytics }: SellerStatsGridProps) {
    const primaryCards = buildPrimaryCards(analytics);

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
            {primaryCards.map((stat, i) => (
                <PrimaryCard key={i} stat={stat} index={i} />
            ))}
        </div>
    );
}
