"use client";
 
import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { SellerStatsGrid } from "./SellerStatsGrid";
import { RevenueChart } from "./RevenueChart";
import { OverviewPerformanceWidget } from "./OverviewPerformanceWidget";
import { ProposalAnalytics } from "./ProposalAnalytics";
import { GigPerformance } from "./GigPerformance";
import { OrderPerformance } from "./OrderPerformance";
import { ClientFeedback } from "./ClientFeedback";
import { ClientAnalytics } from "./ClientAnalytics";
import { PayoutsPanel } from "./PayoutsPanel";
import { DashboardTabs, DashboardTab } from "./DashboardTabs";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { RefreshCw, TrendingUp, Sparkles } from "lucide-react";

// ─── Shared section heading ───────────────────────────────────────────────────

function SectionHeading({ title, sub }: { title: string; sub?: string }) {
    return (
        <div className="flex flex-col gap-0.5 mb-3 sm:mb-4">
            <h2 className="text-heading-h5 font-extrabold text-slate-900 dark:text-zinc-50 tracking-tight">{title}</h2>
            {sub && <span className="text-overline font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500 block mt-0.5">{sub}</span>}
        </div>
    );
}

// ─── Tab: Overview ────────────────────────────────────────────────────────────

function OverviewTab({
    analytics, sellerProfile, ordersData,
}: {
    analytics: any; sellerProfile: any; ordersData: any;
}) {
    const completedOrders = analytics?.completedOrders || 0;
    const activeOrders = analytics?.activeOrders || 0;
    const lifetimeEarnings = analytics?.lifetimeEarnings || 0;

    return (
        <motion.div
            key="overview"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3 }}
            className="space-y-6 md:space-y-8"
        >
            {/* Financial Overview */}
            <section>
                <SectionHeading title="Financial Overview" sub="Authoritative Balances & Earnings" />
                <SellerStatsGrid analytics={analytics} sellerProfile={sellerProfile} />
            </section>

            {/* Revenue Trend & Performance Snapshot */}
            <section>
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                    <div className="xl:col-span-7">
                        <SectionHeading title="Revenue Analytics" sub="Settled Ledger Progression" />
                        <RevenueChart analytics={analytics} />
                    </div>
                    <div className="xl:col-span-5">
                        <SectionHeading title="Performance Snapshot" sub="Live Order Fulfillment" />
                        <OverviewPerformanceWidget analytics={analytics} ordersData={ordersData} />
                    </div>
                </div>
            </section>

            {/* Contextual Observations (only when real contract data exists) */}
            {(completedOrders > 0 || activeOrders > 0) && (
                <section>
                    <SectionHeading title="Seller Observations" sub="Actionable performance patterns" />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {completedOrders > 0 && (
                            <div className="p-4 bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl shadow-2xs flex items-start gap-3">
                                <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-blue-200/50 dark:border-blue-800/30 flex items-center justify-center shrink-0 mt-0.5">
                                    <TrendingUp size={18} />
                                </div>
                                <div>
                                    <h4 className="text-xs font-bold text-slate-900 dark:text-zinc-100">
                                        Average Order Value: ₹{Math.round(lifetimeEarnings / completedOrders).toLocaleString("en-IN")}
                                    </h4>
                                    <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                                        Across {completedOrders} completed contracts. Maintaining high ratings and offering multi-tier packages helps increase ticket size per client.
                                    </p>
                                </div>
                            </div>
                        )}
                        {activeOrders > 0 && (
                            <div className="p-4 bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl shadow-2xs flex items-start gap-3">
                                <div className="w-9 h-9 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 border border-purple-200/50 dark:border-purple-800/30 flex items-center justify-center shrink-0 mt-0.5">
                                    <Sparkles size={18} />
                                </div>
                                <div>
                                    <h4 className="text-xs font-bold text-slate-900 dark:text-zinc-100">
                                        Active Workload: {activeOrders} In-Progress Contracts
                                    </h4>
                                    <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                                        Submitting deliverables on schedule protects your completion score and drives repeat contract opportunities.
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                </section>
            )}
        </motion.div>
    );
}

// ─── Tab: Performance ─────────────────────────────────────────────────────────

function PerformanceTab({
    gigs, analytics, ordersData,
}: {
    gigs: any[]; analytics: any; ordersData: any;
}) {
    return (
        <motion.div
            key="performance"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3 }}
            className="space-y-6 md:space-y-8"
        >
            <section>
                <SectionHeading title="Service & Gig Performance" sub="Real-time order volumes & revenue per published service" />
                <GigPerformance gigs={gigs} analytics={analytics} ordersData={ordersData} />
            </section>

            <section>
                <SectionHeading title="Contract Fulfillment & Quality" sub="Authoritative status distribution across closed contracts" />
                <OrderPerformance ordersData={ordersData} analytics={analytics} />
            </section>
        </motion.div>
    );
}

// ─── Tab: Clients ─────────────────────────────────────────────────────────────

function ClientsTab({
    analytics, sellerProfile, ordersData,
}: {
    analytics: any; sellerProfile: any; ordersData: any;
}) {
    return (
        <motion.div
            key="clients"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3 }}
            className="space-y-6 md:space-y-8"
        >
            <section>
                <SectionHeading title="Client Relationships" sub="Authoritative client base & repeat buyer metrics" />
                <ClientAnalytics ordersData={ordersData} analytics={analytics} />
            </section>

            <section>
                <SectionHeading title="Client Reputation" sub="Verified feedback and rating distribution" />
                <ClientFeedback analytics={analytics} sellerProfile={sellerProfile} />
            </section>
        </motion.div>
    );
}

// ─── Tab: Finance ─────────────────────────────────────────────────────────────

function FinanceTab({ analytics }: { analytics?: any }) {
    return (
        <motion.div
            key="finance"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3 }}
            className="space-y-6 md:space-y-8"
        >
            <section>
                <SectionHeading title="Payouts & Wallet Balances" sub="Available funds, clearance schedules & double-entry ledger" />
                <PayoutsPanel analytics={analytics} />
            </section>
        </motion.div>
    );
}

// ─── Main View ────────────────────────────────────────────────────────────────

interface SellerOverviewProps {
    analytics: any;
    sellerProfile: any;
    session: any;
    ordersData: any;
    ordersLoading?: boolean;
    myProposals: any[];
    gigs: any[];
    chartTab: any;
    setChartTab: any;
    activeTab: DashboardTab;
    setActiveTab: (t: DashboardTab) => void;
    onSelectProposal: (p: any) => void;
}

export function SellerOverview({
    analytics,
    sellerProfile,
    session,
    ordersData,
    ordersLoading,
    myProposals,
    gigs,
    chartTab,
    setChartTab,
    activeTab,
    setActiveTab,
    onSelectProposal,
}: SellerOverviewProps) {
    const router = useRouter();
    const [isRefreshing, setIsRefreshing] = useState(false);

    const handleRefresh = async () => {
        setIsRefreshing(true);
        try {
            router.refresh();
            toast.success("Analytics updated");
        } catch {
            toast.error("Failed to refresh analytics");
        } finally {
            setTimeout(() => setIsRefreshing(false), 600);
        }
    };

    return (
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 py-6 space-y-6">
            {/* Header Row Container strictly following Clean Minimal Page Header Rule */}
            <div className="pb-5 border-b border-slate-200/80 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-zinc-50 tracking-tight">
                        Analytics &amp; Performance
                    </h1>
                    <p className="text-body-sm text-slate-500 dark:text-zinc-400 font-medium mt-1">
                        Monitor revenue trends, active workloads, and authoritative ledger metrics.
                    </p>
                </div>

                <div className="flex items-center gap-2.5 w-full sm:w-auto">
                    <div className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-zinc-800 text-xs font-bold text-slate-700 dark:text-zinc-300 font-mono flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                        <span>Live Sync</span>
                    </div>

                    <button
                        type="button"
                        onClick={handleRefresh}
                        disabled={isRefreshing}
                        title="Refresh analytics data"
                        className="p-2 rounded-xl bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 border border-slate-200 dark:border-zinc-800 text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white transition-all active:scale-95 cursor-pointer flex items-center justify-center shadow-2xs"
                    >
                        <RefreshCw size={15} className={`transition-transform ${isRefreshing ? "animate-spin text-blue-600 dark:text-blue-400" : ""}`} />
                    </button>
                </div>
            </div>

            {/* Tab Navigation (4 Domain Tabs) */}
            <div className="mb-6">
                <DashboardTabs activeTab={activeTab} onChange={setActiveTab} />
            </div>

            {/* Tab Content */}
            <AnimatePresence mode="wait">
                {activeTab === "overview" && (
                    <OverviewTab
                        key="overview"
                        analytics={analytics}
                        sellerProfile={sellerProfile}
                        ordersData={ordersData}
                    />
                )}

                {activeTab === "performance" && (
                    <PerformanceTab
                        key="performance"
                        gigs={gigs}
                        analytics={analytics}
                        ordersData={ordersData}
                    />
                )}

                {activeTab === "clients" && (
                    <ClientsTab
                        key="clients"
                        analytics={analytics}
                        sellerProfile={sellerProfile}
                        ordersData={ordersData}
                    />
                )}

                {activeTab === "finance" && (
                    <FinanceTab analytics={analytics} />
                )}
            </AnimatePresence>
        </div>
    );
}
