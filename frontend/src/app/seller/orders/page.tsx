"use client";

import React, { useState, useMemo } from "react";
import { useOrders } from "@/hooks/freelance/useOrders";
import { useMyProposals } from "@/hooks/freelance/useProposals";
import OrdersTab from "./components/OrdersTab";
import ProposalsTab, { ProposalFilterStatus } from "./components/ProposalsTab";
import { Package, FileText } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { usePaymentSocket } from "@/hooks/freelance/usePaymentSocket";
import { useSearchParams, useRouter } from "next/navigation";

export default function SellerOrdersPage() {
    const queryClient = useQueryClient();
    const router = useRouter();
    const searchParams = useSearchParams();

    const initialTab = searchParams.get("tab") === "proposals" ? "proposals" : "orders";
    const [mainTab, setMainTab] = useState<"orders" | "proposals">(initialTab);

    // Orders query & filter state
    const { data: ordersRaw, isLoading: ordersLoading, refetch: refetchOrders } = useOrders('seller');
    const [statusFilter, setStatusFilter] = useState<string>('all');

    // Proposals query & filter state
    const { data: proposalsData, isLoading: proposalsLoading, refetch: refetchProposals } = useMyProposals({ enabled: true });
    const [proposalFilter, setProposalFilter] = useState<ProposalFilterStatus>('all');

    usePaymentSocket({
        onPaymentVerified: () => {
            queryClient.invalidateQueries({ queryKey: ['seller-orders'] });
            refetchOrders();
        },
        onFundsReleased: () => {
            queryClient.invalidateQueries({ queryKey: ['seller-orders'] });
            refetchOrders();
        },
        onFundsCleared: () => {
            queryClient.invalidateQueries({ queryKey: ['seller-orders'] });
            refetchOrders();
        }
    });

    const allOrders = ordersRaw?.data || [];
    const requestsCount = allOrders.filter((o: any) => o.status?.toLowerCase() === 'pending_seller_acceptance').length;
    const awaitingPaymentCount = allOrders.filter((o: any) => o.status?.toLowerCase() === 'awaiting_payment').length;
    const activeStatuses = ['pending_requirements', 'in_progress', 'delivered', 'under_review', 'revision_requested', 'at_risk', 'disputed'];
    const activeOrdersCount = allOrders.filter((o: any) => activeStatuses.includes(o.status?.toLowerCase())).length;
    const completedOrdersCount = allOrders.filter((o: any) => o.status?.toLowerCase() === 'completed').length;

    const orderFilterOptions = [
        { key: 'all', label: 'All Orders', count: allOrders.length },
        { key: 'requests', label: 'Gig Requests', count: requestsCount },
        { key: 'awaiting_payment', label: 'Awaiting Payment', count: awaitingPaymentCount },
        { key: 'active', label: 'Active Orders', count: activeOrdersCount },
        { key: 'completed', label: 'Completed', count: completedOrdersCount }
    ];

    const proposals = proposalsData || [];
    const pendingProposalsCount = proposals.filter((p: any) => {
        const s = (p.status || '').trim().toLowerCase();
        return s === 'pending' || s === 'submitted' || s === 'in_review' || s === 'awaiting_review';
    }).length;
    const acceptedProposalsCount = proposals.filter((p: any) => {
        const s = (p.status || '').trim().toLowerCase();
        return s === 'accepted' || s === 'hired';
    }).length;
    const withdrawnProposalsCount = proposals.filter((p: any) => {
        const s = (p.status || '').trim().toLowerCase();
        return s === 'withdrawn' || s === 'cancelled';
    }).length;

    const proposalFilterOptions: { key: ProposalFilterStatus; label: string; count: number }[] = [
        { key: 'all', label: 'All Proposals', count: proposals.length },
        { key: 'pending', label: 'Pending Review', count: pendingProposalsCount },
        { key: 'accepted', label: 'Accepted', count: acceptedProposalsCount },
        { key: 'withdrawn', label: 'Withdrawn', count: withdrawnProposalsCount }
    ];

    const handleTabChange = (tab: "orders" | "proposals") => {
        setMainTab(tab);
        const params = new URLSearchParams(searchParams.toString());
        params.set("tab", tab);
        router.replace(`/seller/orders?${params.toString()}`, { scroll: false });
    };

    return (
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 pt-20 sm:pt-24 pb-24 font-plus-jakarta">
            {/* Orders Header Row */}
            <div className="pb-5 border-b border-slate-200/80 dark:border-zinc-800 mb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-zinc-50 tracking-tight">
                        {mainTab === "orders" ? "Orders" : "Proposals"}
                    </h1>
                    <p className="text-body-sm text-slate-500 dark:text-zinc-400 font-medium mt-1">
                        {mainTab === "orders"
                            ? "Manage and track all your gig order requests and client contracts."
                            : "Track all your submitted project proposals, bids, and client decisions in one place."}
                    </p>
                </div>

                {/* Main Tabs Switcher (Orders vs Proposals) */}
                <div className="bg-slate-100 dark:bg-zinc-900 p-1 rounded-xl flex items-center gap-1 border border-slate-200/60 dark:border-zinc-800 self-start sm:self-center shrink-0">
                    <button
                        type="button"
                        onClick={() => handleTabChange("orders")}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer border-0 ${
                            mainTab === "orders"
                                ? "bg-white dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 shadow-xs"
                                : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200 bg-transparent"
                        }`}
                    >
                        <Package size={14} />
                        <span>Orders & Requests</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => handleTabChange("proposals")}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer border-0 ${
                            mainTab === "proposals"
                                ? "bg-white dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 shadow-xs"
                                : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200 bg-transparent"
                        }`}
                    >
                        <FileText size={14} />
                        <span>Proposals</span>
                    </button>
                </div>
            </div>

            {/* Horizontal Filter Options Downside of the Heading */}
            {mainTab === "orders" ? (
                <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-6 no-scrollbar">
                    {orderFilterOptions.map((opt) => {
                        const isActive = statusFilter === opt.key;
                        return (
                            <button
                                key={opt.key}
                                type="button"
                                onClick={() => setStatusFilter(opt.key)}
                                className={`h-9 px-3.5 rounded-md text-xs font-bold transition-all flex items-center gap-2 shrink-0 cursor-pointer border ${
                                    isActive
                                        ? "bg-[#673DE6]/10 dark:bg-[#673DE6]/20 text-[#673DE6] dark:text-[#A78BFA] font-bold border-transparent"
                                        : "bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800/80 shadow-2xs"
                                }`}
                            >
                                <span>{opt.label}</span>
                                {opt.count !== undefined && (
                                    <span
                                        className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                                            isActive
                                                ? "bg-[#673DE6]/15 text-[#673DE6] dark:text-[#A78BFA]"
                                                : "text-slate-400 dark:text-zinc-500"
                                        }`}
                                    >
                                        {opt.count}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>
            ) : (
                <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-6 no-scrollbar">
                    {proposalFilterOptions.map((opt) => {
                        const isActive = proposalFilter === opt.key;
                        return (
                            <button
                                key={opt.key}
                                type="button"
                                onClick={() => setProposalFilter(opt.key)}
                                className={`h-9 px-3.5 rounded-md text-xs font-bold transition-all flex items-center gap-2 shrink-0 cursor-pointer border ${
                                    isActive
                                        ? "bg-[#673DE6]/10 dark:bg-[#673DE6]/20 text-[#673DE6] dark:text-[#A78BFA] font-bold border-transparent"
                                        : "bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800/80 shadow-2xs"
                                }`}
                            >
                                <span>{opt.label}</span>
                                {opt.count !== undefined && (
                                    <span
                                        className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                                            isActive
                                                ? "bg-[#673DE6]/15 text-[#673DE6] dark:text-[#A78BFA]"
                                                : "text-slate-400 dark:text-zinc-500"
                                        }`}
                                    >
                                        {opt.count}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>
            )}

            {/* Content Switcher */}
            {mainTab === "orders" ? (
                <OrdersTab orders={allOrders} statusFilter={statusFilter} isLoading={ordersLoading} />
            ) : (
                <ProposalsTab
                    proposals={proposals}
                    isLoading={proposalsLoading}
                    refetch={refetchProposals}
                    filter={proposalFilter}
                    setFilter={setProposalFilter}
                />
            )}
        </div>
    );
}
