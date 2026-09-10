"use client";

import React from "react";
import { motion } from "framer-motion";
import {
    LayoutGrid,
    TrendingUp,
    Users,
    Wallet,
    Sparkles,
} from "lucide-react";

export type DashboardTab = "overview" | "performance" | "clients" | "finance";

const TABS: { id: DashboardTab; label: string; icon: React.ElementType; badge?: string }[] = [
    { id: "overview",     label: "Overview",     icon: LayoutGrid },
    { id: "performance",  label: "Performance",  icon: TrendingUp },
    { id: "clients",      label: "Clients",      icon: Users },
    { id: "finance",      label: "Finance",      icon: Wallet },
];

interface DashboardTabsProps {
    activeTab: DashboardTab;
    onChange: (tab: DashboardTab) => void;
}

export function DashboardTabs({ activeTab, onChange }: DashboardTabsProps) {
    return (
        <div className="w-full">
            <div className="bg-white dark:bg-zinc-950 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-2 shadow-2xs flex items-center justify-between sm:justify-start gap-1 overflow-x-auto no-scrollbar">
                {TABS.map((tab, idx) => {
                    const Icon = tab.icon;
                    const isActive = activeTab === tab.id;
                    const isLast = idx === TABS.length - 1;

                    return (
                        <React.Fragment key={tab.id}>
                            <button
                                onClick={() => onChange(tab.id)}
                                className={`relative shrink-0 flex items-center gap-2.5 px-4 sm:px-5 py-2.5 rounded-xl text-body-sm transition-all duration-200 cursor-pointer border-0 ${
                                    isActive
                                        ? "text-indigo-600 dark:text-indigo-400 font-extrabold bg-purple-100/70 dark:bg-purple-950/60 shadow-2xs"
                                        : "bg-transparent text-slate-600 dark:text-zinc-400 font-medium hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-zinc-900"
                                }`}
                            >
                                <Icon size={18} strokeWidth={isActive ? 2.2 : 1.8} className={isActive ? "text-indigo-600 dark:text-indigo-400" : "text-slate-500 dark:text-zinc-400"} />
                                <span>{tab.label}</span>

                                {tab.badge && (
                                    <span className="px-1.5 py-0.5 rounded-md bg-purple-100 dark:bg-purple-950 text-purple-600 dark:text-purple-400 text-[10px] font-bold leading-none ml-0.5">
                                        {tab.badge}
                                    </span>
                                )}

                                {isActive && (
                                    <motion.div
                                        layoutId="sellerDashboardTabActive"
                                        className="absolute inset-0 bg-purple-100/70 dark:bg-purple-950/60 rounded-xl -z-10"
                                        transition={{ type: "spring", stiffness: 400, damping: 35 }}
                                    />
                                )}
                            </button>

                            {!isLast && (
                                <div className="h-5 w-[1px] bg-slate-200/60 dark:bg-zinc-800 mx-1 shrink-0 hidden sm:block" />
                            )}
                        </React.Fragment>
                    );
                })}
            </div>
        </div>
    );
}

/* Coming-soon placeholder for unbuilt tabs */
export function ComingSoonTab({ tab }: { tab: DashboardTab }) {
    const LABELS: Record<DashboardTab, string> = {
        overview: "Overview",
        performance: "Performance",
        clients: "Clients",
        finance: "Finance",
    };
    return (
        <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="flex flex-col items-center justify-center py-24 text-center"
        >
            <div className="w-16 h-16 rounded-2xl bg-indigo-50 flex items-center justify-center mb-5">
                <Sparkles size={28} className="text-indigo-400" />
            </div>
            <h3 className="text-base font-bold text-[#0A0A0A] mb-1">{LABELS[tab]} — Coming in Phase 2</h3>
            <p className="text-[12px] text-gray-400 max-w-xs">
                This section is being built. In Phase 2 you will see full {LABELS[tab].toLowerCase()} analytics here.
            </p>
        </motion.div>
    );
}
