"use client";

import React, { useState, useEffect, useCallback, useMemo, Suspense } from "react";
import { useSearchParamState } from "@/hooks/useSearchParamState";
import { motion, AnimatePresence } from "framer-motion";
import {
    Wallet, TrendingUp, Clock, Smartphone, Search, ChevronDown,
    Download, Maximize2, Loader2, Plus, ArrowLeft, ArrowUpRight, Info,
    ShieldCheck, X
} from "lucide-react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import SellerWorkspaceHeader from "@/app/seller/components/layout/SellerWorkspaceHeader";
import { freelanceApi } from "@/lib/freelance-api";
import { toast } from "sonner";
import PayoutAccountCard from "@/components/payments/PayoutAccountCard";
import type { PayoutAccountData } from "@/components/payments/LinkPayoutAccountModal";
import { downloadReceiptFile } from "@/components/payments/TransactionPreviewModal";
import StatCardWrapper from "@/components/shared/StatCardWrapper";
import { usePaymentSocket } from "@/hooks/freelance/usePaymentSocket";
import { EarningsPageSkeleton } from "@/components/skeletons/variants/EarningsPageSkeleton";

const WithdrawModal = dynamic(() => import("./WithdrawModal"), { ssr: false });
const LinkPayoutAccountModal = dynamic(() => import("@/components/payments/LinkPayoutAccountModal"), { ssr: false });
const TransactionPreviewModal = dynamic(() => import("@/components/payments/TransactionPreviewModal"), { ssr: false });

const ITEMS_PER_PAGE = 10;

function EarningsPageContent() {
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(true);
    const [balance, setBalance] = useState({ availableBalance: 0, pendingBalance: 0 });
    const [history, setHistory] = useState<any[]>([]);
    const [netEarnings, setNetEarnings] = useState(0);
    const [stats, setStats] = useState({
        withdrawn: 0,
        lifetime: 0,
        pendingClearance: 0,
    });
    const [trends, setTrends] = useState({
        earnings: "+0.0%",
        withdrawals: "+0.0%",
        pending: "+0.0%",
        lifetime: "+0.0%"
    });

    const [showWithdrawModal, setShowWithdrawModal] = useState(false);
    const [showLinkModal, setShowLinkModal] = useState(false);
    const [forceOpenPayoutForm, setForceOpenPayoutForm] = useState(false);
    const [selectedDetailItem, setSelectedDetailItem] = useState<{ item: any; type: 'transaction' | 'dispute' } | null>(null);
    const [payoutAccount, setPayoutAccount] = useState<PayoutAccountData | null>(null);
    const [disputes, setDisputes] = useState<any[]>([]);
    const [orders, setOrders] = useState<any[]>([]);
    const [activeTab, setActiveTab] = useState<'transactions' | 'refunds'>('transactions');

    const handleWithdrawClick = () => {
        if (!payoutAccount) {
            toast("Please link a payout account first to withdraw funds", {
                icon: <Info size={18} className="text-rose-500 shrink-0" />,
                duration: 4000,
            });
            setForceOpenPayoutForm(true);
            setTimeout(() => setForceOpenPayoutForm(false), 300);
            return;
        }
        setShowWithdrawModal(true);
    };

    const { value: searchQuery, setValue: setSearchQuery } = useSearchParamState({ param: "q", debounceMs: 400 });
    const [statusFilter, setStatusFilter] = useState('all');
    const [dateFilter, setDateFilter] = useState(90);

    // Pagination state
    const [currentPage, setCurrentPage] = useState(1);
    const ITEMS_PER_PAGE = 8;

    const fetchData = useCallback(async () => {
        try {
            const [walletData, disputesData, analyticsData, accountRes, ordersData] = await Promise.all([
                freelanceApi.getWalletBalance({
                    status: statusFilter === 'all' ? undefined : statusFilter,
                    days: dateFilter,
                }),
                freelanceApi.getDisputes(),
                freelanceApi.getSellerAnalytics().catch(() => ({ netEarnings: 0, withdrawnAmount: 0, lifetimeEarnings: 0, pendingClearance: 0, chartData: [] })),
                freelanceApi.getRefundAccount().catch(() => ({ refundAccount: null })),
                freelanceApi.getMyGigs().catch(() => [])
            ]);

            setBalance({
                availableBalance: walletData.availableBalance || 0,
                pendingBalance: walletData.pendingBalance || 0
            });
            setHistory(walletData.transactions || []);
            setDisputes(disputesData.data || []);
            setOrders(ordersData || []);
            setNetEarnings(analyticsData.netEarnings || 0);
            setStats({
                withdrawn: analyticsData.withdrawnAmount || 0,
                lifetime: analyticsData.lifetimeEarnings || 0,
                pendingClearance: analyticsData.pendingClearance || 0
            });

            if (analyticsData.chartData && analyticsData.chartData.length >= 2) {
                const data = analyticsData.chartData;
                const curr = data[data.length - 1].earnings;
                const prev = data[data.length - 2].earnings;
                if (prev > 0) {
                    const pct = ((curr - prev) / prev) * 100;
                    setTrends(t => ({ ...t, earnings: `${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%` }));
                } else if (curr > 0) {
                    setTrends(t => ({ ...t, earnings: "+100%" }));
                }
            }

            if (accountRes?.refundAccount) {
                setPayoutAccount(accountRes.refundAccount);
            } else {
                setPayoutAccount(null);
            }
        } catch {
            toast.error("Failed to load earnings data");
        } finally {
            setIsLoading(false);
        }
    }, [statusFilter, dateFilter]);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchQuery, statusFilter, dateFilter, activeTab]);

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 60000);
        return () => clearInterval(interval);
    }, [fetchData]);

    usePaymentSocket({
        onFundsReleased: useCallback(() => { fetchData(); }, [fetchData]),
        onFundsCleared: useCallback(() => { fetchData(); }, [fetchData]),
    });

    const filteredTransactions = useMemo(() => {
        return history.filter(tx => {
            const txId = tx.orderId?.orderId || tx.payoutId || (tx._id ? String(tx._id).slice(-8).toUpperCase() : "3ED7AF3E");
            const dateFormatted = new Date(tx.createdAt || Date.now()).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

            const matchesSearch = !searchQuery ||
                tx.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                tx.type?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                String(txId).toLowerCase().includes(searchQuery.toLowerCase()) ||
                dateFormatted.toLowerCase().includes(searchQuery.toLowerCase());

            const matchesStatus = statusFilter === 'all' ||
                (statusFilter === 'completed' && (tx.status === 'Available' || tx.isCleared || tx.status === 'completed')) ||
                (statusFilter === 'pending' && (!tx.isCleared && tx.status !== 'Available' && tx.status !== 'completed'));

            return matchesSearch && matchesStatus;
        });
    }, [history, searchQuery, statusFilter]);

    const filteredDisputes = useMemo(() => {
        return disputes.filter(d => {
            const disputeId = d._id ? String(d._id).slice(-8).toUpperCase() : "DISPUTE";
            const dateFormatted = new Date(d.createdAt || Date.now()).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

            const matchesSearch = !searchQuery ||
                d.orderId?.projectTitle?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                String(disputeId).toLowerCase().includes(searchQuery.toLowerCase()) ||
                dateFormatted.toLowerCase().includes(searchQuery.toLowerCase());

            return matchesSearch;
        });
    }, [disputes, searchQuery]);

    const totalPages = Math.ceil(
        (activeTab === 'transactions' ? filteredTransactions.length : filteredDisputes.length) / ITEMS_PER_PAGE
    ) || 1;

    const paginatedTransactions = useMemo(() => {
        const start = (currentPage - 1) * ITEMS_PER_PAGE;
        return filteredTransactions.slice(start, start + ITEMS_PER_PAGE);
    }, [filteredTransactions, currentPage]);

    const paginatedDisputes = useMemo(() => {
        const start = (currentPage - 1) * ITEMS_PER_PAGE;
        return filteredDisputes.slice(start, start + ITEMS_PER_PAGE);
    }, [filteredDisputes, currentPage]);

    if (isLoading) {
        return <EarningsPageSkeleton />;
    }

    return (
        <div className="min-h-screen bg-[#FBFCFF] font-plus-jakarta text-slate-800 dark:text-zinc-100 overflow-x-hidden">
            <SellerWorkspaceHeader />

            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 pt-20 sm:pt-24 pb-20 space-y-6">

                {/* Page Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-heading-h4 font-extrabold text-slate-900 dark:text-zinc-50 tracking-tight">
                            Earnings &amp; Finances
                        </h1>
                        <p className="text-body-sm font-medium text-slate-500 mt-1">
                            Manage your income, withdraw funds, and view transaction history.
                        </p>
                    </div>
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={handleWithdrawClick}
                            className="h-10 px-5 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-bold text-body-sm transition-all shadow-md shadow-blue-500/10 flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                        >
                            <Wallet size={16} strokeWidth={2} />
                            Withdraw Funds
                        </button>
                    </div>
                </div>

                {/* Top 4 Summary Cards Grid — using shared layout wrapper matching client/payments */}
                <StatCardWrapper>
                    <div className="rounded-2xl border border-slate-200/70 bg-white shadow-xs p-4 flex flex-col justify-between min-h-[96px] min-w-0 hover:border-slate-300 transition-all cursor-default overflow-hidden">
                        <div className="flex items-center justify-between gap-2 mb-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-8 h-8 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center shrink-0 border border-blue-100/80">
                                    <Wallet size={16} />
                                </div>
                                <p className="text-overline text-slate-500 font-semibold truncate">
                                    <span className="sm:hidden">Available</span>
                                    <span className="hidden sm:inline">Available for withdrawal</span>
                                </p>
                            </div>
                            <span className="shrink-0 text-[11px] font-semibold text-blue-700 bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 rounded-full uppercase tracking-wider">Ready</span>
                        </div>
                        <div className="pl-[42.5px]">
                            <p className="text-2xl font-extrabold tracking-tight text-slate-900 font-mono tabular-nums block">₹{balance.availableBalance.toLocaleString('en-IN')}</p>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200/70 bg-white shadow-xs p-4 flex flex-col justify-between min-h-[96px] min-w-0 hover:border-slate-300 transition-all cursor-default overflow-hidden">
                        <div className="flex items-center justify-between gap-2 mb-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-8 h-8 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center shrink-0 border border-emerald-100/80">
                                    <TrendingUp size={16} />
                                </div>
                                <p className="text-overline text-slate-500 font-semibold truncate">Net Earnings</p>
                            </div>
                            <span className="shrink-0 flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full uppercase tracking-wider font-mono tabular-nums">
                                <TrendingUp size={8} strokeWidth={3} /> {trends.earnings || "+0.0%"}
                            </span>
                        </div>
                        <div className="pl-[42.5px]">
                            <p className="text-2xl font-extrabold tracking-tight text-slate-900 font-mono tabular-nums block">₹{netEarnings.toLocaleString('en-IN')}</p>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200/70 bg-white shadow-xs p-4 flex flex-col justify-between min-h-[96px] min-w-0 hover:border-slate-300 transition-all cursor-default overflow-hidden">
                        <div className="flex items-center justify-between gap-2 mb-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-8 h-8 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center shrink-0 border border-amber-100/80">
                                    <Clock size={16} />
                                </div>
                                <p className="text-overline text-slate-500 font-semibold truncate">Pending Clearance</p>
                            </div>
                            <span className="shrink-0 text-[11px] font-semibold text-amber-700 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full uppercase tracking-wider">5-Day Hold</span>
                        </div>
                        <div className="pl-[42.5px]">
                            <p className="text-2xl font-extrabold tracking-tight text-slate-900 font-mono tabular-nums block">₹{balance.pendingBalance.toLocaleString('en-IN')}</p>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200/70 bg-white shadow-xs p-4 flex flex-col justify-between min-h-[96px] min-w-0 hover:border-slate-300 transition-all cursor-default overflow-hidden">
                        <div className="flex items-center justify-between gap-2 mb-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-8 h-8 bg-purple-50 text-purple-600 rounded-xl flex items-center justify-center shrink-0 border border-purple-100/80">
                                    <Smartphone size={16} />
                                </div>
                                <p className="text-overline text-slate-500 font-semibold truncate">
                                    <span className="sm:hidden">Lifetime</span>
                                    <span className="hidden sm:inline">Total lifetime earnings</span>
                                </p>
                            </div>
                            <span className="shrink-0 text-[11px] font-semibold text-purple-700 bg-purple-500/10 border border-purple-500/20 px-2 py-0.5 rounded-full uppercase tracking-wider">Revenue</span>
                        </div>
                        <div className="pl-[42.5px]">
                            <p className="text-2xl font-extrabold tracking-tight text-slate-900 font-mono tabular-nums block">₹{(stats.lifetime || 0).toLocaleString('en-IN')}</p>
                        </div>
                    </div>
                </StatCardWrapper>

                {/* Two-Column Main Content Section */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8 items-start">

                    {/* LEFT COLUMN: Transactions & Disputes Table (~2/3 width) */}
                    <div className="lg:col-span-2 bg-white border border-slate-200/70 rounded-2xl shadow-xs overflow-hidden">
                        {/* Filter & Controls Header Bar */}
                        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
                            {/* Left side: Tabs + Dropdown Filters */}
                            <div className="flex flex-wrap items-center gap-3">
                                <div className="flex items-center gap-1.5">
                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('transactions')}
                                        className={`relative px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${activeTab === 'transactions'
                                            ? 'bg-blue-50 text-blue-600 border border-blue-200/60 shadow-2xs'
                                            : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                                            }`}
                                    >
                                        Transactions
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('refunds')}
                                        className={`relative px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${activeTab === 'refunds'
                                            ? 'bg-blue-50 text-blue-600 border border-blue-200/60 shadow-2xs'
                                            : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                                            }`}
                                    >
                                        Refund Cases
                                    </button>
                                </div>

                                <div className="h-4 w-px bg-slate-200 hidden sm:block mx-1" />

                                <CustomDropdown
                                    value={statusFilter}
                                    onChange={setStatusFilter}
                                    options={[
                                        { value: 'all', label: 'Status: All' },
                                        { value: 'pending', label: 'Pending' },
                                        { value: 'completed', label: 'Completed' }
                                    ]}
                                />

                                <CustomDropdown
                                    value={dateFilter}
                                    onChange={setDateFilter}
                                    options={[
                                        { value: 90, label: 'Date: Last 90 days' },
                                        { value: 7, label: 'Date: This Week' },
                                        { value: 30, label: 'Date: This Month' },
                                        { value: 365, label: 'Date: This Year' }
                                    ]}
                                />
                            </div>

                            {/* Right side: Search Box */}
                            <div className="relative w-full md:w-56">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                                <input
                                    type="text"
                                    placeholder="Search transactions..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full h-9 pl-9 pr-3 bg-slate-50 border border-slate-200/80 rounded-xl text-body-sm font-medium outline-none focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all"
                                />
                            </div>
                        </div>

                        {/* Table Content */}
                        <div className="p-4 sm:p-5">
                            {/* Column Headers */}
                            <div className="hidden sm:grid grid-cols-12 gap-3 px-3 py-2 text-[11px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50/60 rounded-lg border border-slate-100 mb-3">
                                <div className="col-span-3">DATE</div>
                                <div className="col-span-4">TRANSACTION</div>
                                <div className="col-span-2 text-center">STATUS</div>
                                <div className="col-span-2 text-right">AMOUNT</div>
                                <div className="col-span-1 text-center">ACTIONS</div>
                            </div>

                            {/* Rows List */}
                            <div className="space-y-3">
                                {activeTab === 'transactions' ? (
                                    paginatedTransactions.length > 0 ? (
                                        paginatedTransactions.map((tx) => (
                                            <TransactionRow
                                                key={tx._id}
                                                tx={tx}
                                                onViewDetails={() => setSelectedDetailItem({ item: tx, type: 'transaction' })}
                                                onDownloadReceipt={() => downloadReceiptFile(tx, 'transaction', payoutAccount)}
                                            />
                                        ))
                                    ) : (
                                        <div className="py-16 text-center font-medium text-slate-400 bg-slate-50/40 rounded-xl border border-dashed border-slate-200 text-xs">
                                            No transactions found
                                        </div>
                                    )
                                ) : (
                                    paginatedDisputes.length > 0 ? (
                                        paginatedDisputes.map((d) => (
                                            <DisputeRow
                                                key={d._id}
                                                dispute={d}
                                                onViewDetails={() => setSelectedDetailItem({ item: d, type: 'dispute' })}
                                                onDownloadReceipt={() => downloadReceiptFile(d, 'dispute', payoutAccount)}
                                            />
                                        ))
                                    ) : (
                                        <div className="py-16 text-center font-medium text-slate-400 bg-slate-50/40 rounded-xl border border-dashed border-slate-200 text-xs">
                                            No refund cases found
                                        </div>
                                    )
                                )}
                            </div>

                            {/* Table Footer Pagination */}
                            {((activeTab === 'transactions' && filteredTransactions.length > 0) || (activeTab === 'refunds' && filteredDisputes.length > 0)) && (
                                <div className="mt-6 pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4 px-1">
                                    <p className="text-body-sm font-medium text-slate-500">
                                        <span className="text-body-sm font-semibold text-slate-700">
                                            Showing {activeTab === 'transactions' ? (filteredTransactions.length > 0 ? ((currentPage - 1) * ITEMS_PER_PAGE + 1) : 0) : (filteredDisputes.length > 0 ? ((currentPage - 1) * ITEMS_PER_PAGE + 1) : 0)} to {activeTab === 'transactions' ? Math.min(currentPage * ITEMS_PER_PAGE, filteredTransactions.length) : Math.min(currentPage * ITEMS_PER_PAGE, filteredDisputes.length)} of {activeTab === 'transactions' ? filteredTransactions.length : filteredDisputes.length} transactions
                                        </span>
                                    </p>

                                    {totalPages > 1 && (
                                        <div className="flex items-center gap-1.5">
                                            <button
                                                type="button"
                                                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                                                disabled={currentPage === 1}
                                                className="h-8 px-3 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-600 transition-all hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-white cursor-pointer"
                                            >
                                                Prev
                                            </button>
                                            <span className="text-xs font-semibold text-slate-600 px-2">
                                                {currentPage} / {totalPages}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                                                disabled={currentPage === totalPages}
                                                className="h-8 px-3 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-600 transition-all hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-white cursor-pointer"
                                            >
                                                Next
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* RIGHT COLUMN: Shared Payout Account Card (~1/3 width) */}
                    <div className="lg:col-span-1">
                        <PayoutAccountCard
                            account={payoutAccount}
                            onAccountUpdated={(updated) => setPayoutAccount(updated)}
                            userType="seller"
                            pendingOrders={orders}
                            disputes={disputes}
                            forceOpenForm={forceOpenPayoutForm}
                        />
                    </div>
                </div>

            </div>

            <WithdrawModal
                isOpen={showWithdrawModal}
                onClose={() => setShowWithdrawModal(false)}
                availableBalance={balance.availableBalance}
                savedMethod={payoutAccount ? {
                    type: payoutAccount.accountType,
                    label: payoutAccount.accountType === 'upi' ? 'UPI Bank Transfer' : 'Direct Bank Account',
                    detail: payoutAccount.upiId || payoutAccount.accountNumber || '',
                    raw: payoutAccount
                } : null}
                onSuccess={(newBalance) => setBalance(prev => ({ ...prev, availableBalance: newBalance }))}
                onChangeMethod={() => {
                    setShowWithdrawModal(false);
                    setShowLinkModal(true);
                }}
            />

            <LinkPayoutAccountModal
                isOpen={showLinkModal}
                onClose={() => setShowLinkModal(false)}
                onSaved={(updated) => {
                    setPayoutAccount(updated);
                    setShowLinkModal(false);
                }}
                currentAccount={payoutAccount}
            />

            <TransactionPreviewModal
                isOpen={!!selectedDetailItem}
                onClose={() => setSelectedDetailItem(null)}
                transaction={selectedDetailItem?.item || null}
                type={selectedDetailItem?.type || 'transaction'}
                payoutAccount={payoutAccount}
            />
        </div>
    );
}

export default function EarningsPage() {
    return (
        <Suspense fallback={null}>
            <EarningsPageContent />
        </Suspense>
    );
}

function TransactionRow({
    tx,
    onViewDetails,
    onDownloadReceipt
}: {
    tx: any;
    onViewDetails: () => void;
    onDownloadReceipt: () => void;
}) {
    const [downloading, setDownloading] = useState(false);
    const isCredit = tx.amount >= 0;
    const dateFormatted = new Date(tx.createdAt || Date.now()).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    const txId = tx.orderId?.orderId || tx.payoutId || tx._id?.slice(-8).toUpperCase() || "3ED7AF3E";

    const handleDownloadClick = async (e: React.MouseEvent) => {
        e.stopPropagation();
        setDownloading(true);
        try {
            await onDownloadReceipt();
        } finally {
            setDownloading(false);
        }
    };

    return (
        <div
            onClick={onViewDetails}
            className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center p-3.5 sm:px-4 sm:py-3 bg-white border border-slate-200/70 rounded-xl hover:border-blue-300 hover:bg-slate-50/50 transition-all cursor-pointer group"
        >
            {/* Date */}
            <div className="sm:col-span-3">
                <p className="text-body-sm font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">{dateFormatted}</p>
                <p className="text-xs text-slate-400 tracking-wide font-mono mt-0.5">
                    ID: {txId}
                </p>
            </div>

            {/* Transaction */}
            <div className="sm:col-span-4 min-w-0">
                <p className="text-body-sm font-semibold text-slate-900 leading-snug line-clamp-2">
                    {tx.description}
                </p>
                <span className="inline-block mt-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold bg-slate-100 text-slate-600">
                    {tx.type === 'seller_payout' ? "PAYMENT RECEIVED" : tx.type === 'platform_fee' ? "PLATFORM FEE" : "WITHDRAWAL"}
                </span>
            </div>

            {/* Status */}
            <div className="sm:col-span-2 text-left sm:text-center">
                <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-bold ${tx.status === 'Available' || tx.isCleared || tx.status === 'completed'
                    ? "bg-emerald-50 text-emerald-600"
                    : "bg-amber-50 text-amber-600"
                    }`}>
                    {tx.status === 'Available' || tx.isCleared || tx.status === 'completed' ? "COMPLETED" : "PENDING"}
                </span>
            </div>

            {/* Amount */}
            <div className="sm:col-span-2 text-left sm:text-right">
                <span className={`text-base sm:text-lg font-bold font-mono tabular-nums tracking-tight ${isCredit ? "text-emerald-600" : "text-rose-600"}`}>
                    {isCredit ? "+" : "-"}₹{Math.abs(tx.amount).toLocaleString()}
                </span>
            </div>

            {/* Actions */}
            <div className="sm:col-span-1 flex items-center justify-start sm:justify-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); onViewDetails(); }}
                    className="w-7 h-7 rounded-lg bg-slate-50 hover:bg-blue-50 text-slate-400 hover:text-blue-600 flex items-center justify-center border border-slate-200/80 transition-colors cursor-pointer"
                    title="View details"
                >
                    <Maximize2 size={12} />
                </button>
                <button
                    type="button"
                    onClick={handleDownloadClick}
                    disabled={downloading}
                    className="w-7 h-7 rounded-lg bg-slate-50 hover:bg-blue-50 text-slate-400 hover:text-blue-600 flex items-center justify-center border border-slate-200/80 transition-colors cursor-pointer disabled:opacity-50"
                    title="Download receipt"
                >
                    {downloading ? <Loader2 size={12} className="animate-spin text-blue-600" /> : <Download size={12} />}
                </button>
            </div>
        </div>
    );
}

function DisputeRow({
    dispute,
    onViewDetails,
    onDownloadReceipt
}: {
    dispute: any;
    onViewDetails: () => void;
    onDownloadReceipt: () => void;
}) {
    const [downloading, setDownloading] = useState(false);
    const dateFormatted = new Date(dispute.createdAt || Date.now()).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    const disputeId = dispute._id?.slice(-8).toUpperCase() || "DISPUTE";

    const handleDownloadClick = async (e: React.MouseEvent) => {
        e.stopPropagation();
        setDownloading(true);
        try {
            await onDownloadReceipt();
        } finally {
            setDownloading(false);
        }
    };

    return (
        <div
            onClick={onViewDetails}
            className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center p-3.5 sm:px-4 sm:py-3 bg-white border border-slate-200/70 rounded-xl hover:border-blue-300 hover:bg-slate-50/50 transition-all cursor-pointer group"
        >
            {/* Date */}
            <div className="sm:col-span-3">
                <p className="text-body-sm font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">{dateFormatted}</p>
                <p className="text-xs text-slate-400 tracking-wide font-mono mt-0.5">
                    ID: {disputeId}
                </p>
            </div>

            {/* Transaction */}
            <div className="sm:col-span-4 min-w-0">
                <p className="text-body-sm font-semibold text-slate-900 leading-snug line-clamp-2">
                    {dispute.orderId?.projectTitle || "Refund Request"}
                </p>
                <span className="inline-block mt-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold bg-slate-100 text-slate-600">
                    REFUND CASE
                </span>
            </div>

            {/* Status */}
            <div className="sm:col-span-2 text-left sm:text-center">
                <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-bold ${dispute.status?.includes('resolved')
                    ? "bg-emerald-50 text-emerald-600"
                    : "bg-rose-50 text-rose-600"
                    }`}>
                    {dispute.status?.replace(/_/g, ' ').toUpperCase() || "OPEN"}
                </span>
            </div>

            {/* Amount */}
            <div className="sm:col-span-2 text-left sm:text-right">
                <span className={`text-base sm:text-lg font-bold font-mono tabular-nums tracking-tight ${dispute.status?.includes('resolved') ? 'text-emerald-600' : 'text-slate-900'}`}>
                    ₹{(dispute.orderId?.totalAmount || 0).toLocaleString()}
                </span>
            </div>

            {/* Actions */}
            <div className="sm:col-span-1 flex items-center justify-start sm:justify-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); onViewDetails(); }}
                    className="w-7 h-7 rounded-lg bg-slate-50 hover:bg-blue-50 text-slate-400 hover:text-blue-600 flex items-center justify-center border border-slate-200/80 transition-colors cursor-pointer"
                    title="View details"
                >
                    <Maximize2 size={12} />
                </button>
                <button
                    type="button"
                    onClick={handleDownloadClick}
                    disabled={downloading}
                    className="w-7 h-7 rounded-lg bg-slate-50 hover:bg-blue-50 text-slate-400 hover:text-blue-600 flex items-center justify-center border border-slate-200/80 transition-colors cursor-pointer disabled:opacity-50"
                    title="Download receipt"
                >
                    {downloading ? <Loader2 size={12} className="animate-spin text-blue-600" /> : <Download size={12} />}
                </button>
            </div>
        </div>
    );
}

function CustomDropdown({ value, onChange, options }: { value: any, onChange: (v: any) => void, options: { value: any, label: string }[] }) {
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = React.useRef<HTMLDivElement>(null);
    const selectedOption = options.find(o => o.value === value) || options[0];

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    return (
        <div className="relative group" ref={containerRef}>
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className="flex items-center gap-2 bg-white border border-slate-200/80 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-700 outline-none hover:border-slate-300 transition-all cursor-pointer justify-between min-w-[130px]"
            >
                <span className="truncate">{selectedOption.label}</span>
                <ChevronDown size={12} className={`text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 4, scale: 0.98 }}
                        animate={{ opacity: 1, y: 2, scale: 1 }}
                        exit={{ opacity: 0, y: 4, scale: 0.98 }}
                        transition={{ duration: 0.15 }}
                        className="absolute top-full left-0 z-[100] bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden py-1 min-w-[160px] mt-1"
                    >
                        {options.map((option) => (
                            <button
                                key={option.value}
                                type="button"
                                onClick={() => {
                                    onChange(option.value);
                                    setIsOpen(false);
                                }}
                                className={`w-full text-left px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${value === option.value
                                    ? 'bg-blue-50 text-blue-600'
                                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                                    }`}
                            >
                                {option.label}
                            </button>
                        ))}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
