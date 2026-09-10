"use client";

import React, { useState, useMemo } from "react";
import {
    Wallet, Lock, TrendingUp, ArrowDownToLine, ArrowUpRight, ArrowDownRight,
    RefreshCw, AlertCircle, CheckCircle2, Clock, ShieldCheck, IndianRupee, Loader2, Send, Receipt
} from "lucide-react";
import { useWalletBalance } from "@/hooks/freelance/useSellerProfile";
import { freelanceApi } from "@/lib/freelance-api";
import { EmptyState } from "@/app/_shared/components/feedback/EmptyState";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

interface PayoutsPanelProps {
    analytics?: any;
}

export function PayoutsPanel({ analytics }: PayoutsPanelProps) {
    const queryClient = useQueryClient();
    const { data: walletData, isLoading, refetch } = useWalletBalance();

    const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
    const [withdrawAmount, setWithdrawAmount] = useState("");
    const [upiId, setUpiId] = useState("");
    const [bankAccount, setBankAccount] = useState("");
    const [ifsc, setIfsc] = useState("");
    const [payoutMethod, setPayoutMethod] = useState<"upi" | "bank">("upi");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const availableBalance = walletData?.availableBalance ?? analytics?.availableBalance ?? 0;
    const pendingBalance = walletData?.pendingBalance ?? analytics?.pendingClearance ?? 0;
    const lifetimeEarnings = analytics?.lifetimeEarnings ?? 0;
    const withdrawnAmount = analytics?.withdrawnAmount ?? 0;

    // Platform fee calculation (5% + 18% GST = 5.9%)
    const platformFees = Math.round(lifetimeEarnings * 0.059);

    const transactions: any[] = useMemo(() => {
        return walletData?.transactions || [];
    }, [walletData]);

    const handleWithdrawSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const amountNum = parseFloat(withdrawAmount);

        if (isNaN(amountNum) || amountNum < 1000) {
            toast.error("Minimum withdrawal amount is ₹1,000.");
            return;
        }

        if (amountNum > availableBalance) {
            toast.error("Withdrawal amount cannot exceed available balance.");
            return;
        }

        if (payoutMethod === "upi" && !upiId.trim()) {
            toast.error("Please enter a valid UPI ID (e.g. name@okhdfcbank).");
            return;
        }

        if (payoutMethod === "bank" && (!bankAccount.trim() || !ifsc.trim())) {
            toast.error("Please enter both Bank Account Number and IFSC Code.");
            return;
        }

        setIsSubmitting(true);
        try {
            const payload: any = {
                amount: amountNum,
                ...(payoutMethod === "upi" ? { upi: upiId.trim() } : { accountNumber: bankAccount.trim(), ifsc: ifsc.trim().toUpperCase() })
            };

            const res = await freelanceApi.requestWithdrawal(payload);
            if (res.success || res.newBalance !== undefined) {
                toast.success(res.message || "Withdrawal request submitted successfully.");
                setIsWithdrawModalOpen(false);
                setWithdrawAmount("");
                setUpiId("");
                setBankAccount("");
                setIfsc("");
                queryClient.invalidateQueries({ queryKey: ["wallet-balance"] });
                queryClient.invalidateQueries({ queryKey: ["seller-analytics"] });
            } else {
                toast.error(res.message || "Failed to process withdrawal.");
            }
        } catch (err: any) {
            toast.error(err?.response?.data?.message || "Failed to submit withdrawal request.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="space-y-6">
            {/* 1. Authoritative Financial Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-slate-200/80 dark:border-zinc-800 shadow-2xs">
                    <div className="flex items-center gap-2 mb-2 text-emerald-600 dark:text-emerald-400">
                        <Wallet size={17} />
                        <span className="text-caption font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Available Balance</span>
                    </div>
                    <span className="text-heading-h4 font-black font-mono tabular-nums text-slate-900 dark:text-zinc-50">
                        ₹{Number(availableBalance).toLocaleString("en-IN")}
                    </span>
                    <p className="text-caption text-slate-400 dark:text-zinc-500 mt-0.5">Ready for instant payout</p>
                </div>

                <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-slate-200/80 dark:border-zinc-800 shadow-2xs">
                    <div className="flex items-center gap-2 mb-2 text-blue-600 dark:text-blue-400">
                        <Lock size={17} />
                        <span className="text-caption font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Pending Clearance</span>
                    </div>
                    <span className="text-heading-h4 font-black font-mono tabular-nums text-slate-900 dark:text-zinc-50">
                        ₹{Number(pendingBalance).toLocaleString("en-IN")}
                    </span>
                    <p className="text-caption text-slate-400 dark:text-zinc-500 mt-0.5">3-day clearance hold</p>
                </div>

                <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-slate-200/80 dark:border-zinc-800 shadow-2xs">
                    <div className="flex items-center gap-2 mb-2 text-indigo-600 dark:text-indigo-400">
                        <TrendingUp size={17} />
                        <span className="text-caption font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Lifetime Earnings</span>
                    </div>
                    <span className="text-heading-h4 font-black font-mono tabular-nums text-slate-900 dark:text-zinc-50">
                        ₹{Number(lifetimeEarnings).toLocaleString("en-IN")}
                    </span>
                    <p className="text-caption text-slate-400 dark:text-zinc-500 mt-0.5">Cumulative seller entitlement</p>
                </div>

                <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-slate-200/80 dark:border-zinc-800 shadow-2xs">
                    <div className="flex items-center gap-2 mb-2 text-purple-600 dark:text-purple-400">
                        <ArrowDownToLine size={17} />
                        <span className="text-caption font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Total Withdrawn</span>
                    </div>
                    <span className="text-heading-h4 font-black font-mono tabular-nums text-slate-900 dark:text-zinc-50">
                        ₹{Number(withdrawnAmount).toLocaleString("en-IN")}
                    </span>
                    <p className="text-caption text-slate-400 dark:text-zinc-500 mt-0.5">Transferred to bank / UPI</p>
                </div>
            </div>

            {/* 2. Middle Row: Withdraw Action Card + Upcoming Clearances */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left: Withdraw Funds Action Card */}
                <div className="lg:col-span-6 bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-5 md:p-6 shadow-2xs space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800/80">
                        <div>
                            <h3 className="text-heading-h6 font-extrabold text-slate-900 dark:text-zinc-50 tracking-tight">
                                Withdraw Funds
                            </h3>
                            <p className="text-caption text-slate-500 dark:text-zinc-400 mt-0.5">
                                Transfer cleared earnings directly to your bank account or UPI ID.
                            </p>
                        </div>
                        <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200/50 dark:border-emerald-800/30 flex items-center justify-center shrink-0">
                            <IndianRupee size={18} />
                        </div>
                    </div>

                    <div className="p-4 bg-slate-50 dark:bg-zinc-800/40 rounded-xl border border-slate-200/60 dark:border-zinc-800 flex items-center justify-between">
                        <div>
                            <span className="text-caption font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider block">
                                Withdrawable Balance
                            </span>
                            <span className="text-heading-h4 font-black font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                                ₹{Number(availableBalance).toLocaleString("en-IN")}
                            </span>
                        </div>
                        <div className="text-right text-xs text-slate-500 dark:text-zinc-400">
                            <p className="font-semibold">Minimum Threshold: <span className="font-mono font-bold text-slate-800 dark:text-zinc-200">₹1,000</span></p>
                            <p className="text-[11px] text-slate-400 mt-0.5">Instant IMPS / UPI transfer</p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={() => setIsWithdrawModalOpen(true)}
                        disabled={availableBalance < 1000}
                        className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 dark:disabled:bg-zinc-800 text-white disabled:text-slate-400 dark:disabled:text-zinc-600 rounded-xl text-sm font-bold shadow-xs transition-all active:scale-98 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-2"
                    >
                        <Send size={15} />
                        <span>Request Payout</span>
                    </button>

                    {availableBalance < 1000 && (
                        <p className="text-[11px] text-center text-slate-400 dark:text-zinc-500">
                            Minimum balance of ₹1,000 required to initiate a payout.
                        </p>
                    )}
                </div>

                {/* Right: Upcoming Clearances */}
                <div className="lg:col-span-6 bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-5 md:p-6 shadow-2xs space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800/80">
                        <div>
                            <h3 className="text-heading-h6 font-extrabold text-slate-900 dark:text-zinc-50 tracking-tight">
                                Upcoming Clearances
                            </h3>
                            <p className="text-caption text-slate-500 dark:text-zinc-400 mt-0.5">
                                Funds currently in the 3-day hold window before moving to available balance.
                            </p>
                        </div>
                        <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-blue-200/50 dark:border-blue-800/30 flex items-center justify-center shrink-0">
                            <Clock size={18} />
                        </div>
                    </div>

                    {pendingBalance === 0 ? (
                        <div className="py-8 text-center p-4 bg-slate-50 dark:bg-zinc-800/40 rounded-xl border border-dashed border-slate-200 dark:border-zinc-800">
                            <CheckCircle2 size={22} className="text-emerald-500 mx-auto mb-1.5" />
                            <p className="text-xs font-bold text-slate-700 dark:text-zinc-300">
                                All funds cleared
                            </p>
                            <p className="text-[11px] text-slate-400 dark:text-zinc-500 mt-0.5">
                                Completed milestone earnings have moved into your available balance.
                            </p>
                        </div>
                    ) : (
                        <div className="p-4 bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200/60 dark:border-blue-900/30 rounded-xl flex items-center justify-between">
                            <div>
                                <span className="text-caption font-bold text-blue-800 dark:text-blue-300 uppercase tracking-wider block">
                                    Funds in Clearance Window
                                </span>
                                <span className="text-heading-h4 font-black font-mono tabular-nums text-blue-900 dark:text-blue-100">
                                    ₹{Number(pendingBalance).toLocaleString("en-IN")}
                                </span>
                            </div>
                            <div className="text-right text-xs text-blue-700 dark:text-blue-300">
                                <span className="px-2.5 py-1 rounded-lg bg-blue-100 dark:bg-blue-900/60 font-bold font-mono">
                                    3-Day Hold
                                </span>
                                <p className="text-[11px] text-blue-600/80 dark:text-blue-400 mt-1">Clears automatically</p>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* 3. Transaction History Ledger Table */}
            <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-5 md:p-6 shadow-2xs">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-zinc-800/80 mb-4">
                    <div>
                        <h3 className="text-heading-h6 font-extrabold text-slate-900 dark:text-zinc-50 tracking-tight">
                            Transaction History Ledger
                        </h3>
                        <p className="text-caption text-slate-500 dark:text-zinc-400 mt-0.5">
                            Authoritative, append-only double-entry financial transaction log.
                        </p>
                    </div>
                </div>

                {isLoading ? (
                    <div className="py-12 flex flex-col items-center justify-center text-center">
                        <Loader2 size={24} className="animate-spin text-blue-600 mb-2" />
                        <p className="text-xs text-slate-400">Loading ledger records...</p>
                    </div>
                ) : transactions.length === 0 ? (
                    <EmptyState
                        icon={Receipt}
                        title="No ledger transactions yet"
                        description="Once you complete contract milestones or process payouts, append-only double-entry records will display here."
                        compact
                    />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead>
                                <tr className="border-b border-slate-100 dark:border-zinc-800 text-slate-400 dark:text-zinc-500 uppercase tracking-wider font-bold">
                                    <th className="pb-3 font-bold">Date</th>
                                    <th className="pb-3 font-bold">Description</th>
                                    <th className="pb-3 font-bold">Type</th>
                                    <th className="pb-3 font-bold text-right">Amount</th>
                                    <th className="pb-3 font-bold text-right">Fee</th>
                                    <th className="pb-3 font-bold text-right">Net Impact</th>
                                    <th className="pb-3 font-bold text-center">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60 font-medium">
                                {transactions.map((tx: any) => {
                                    const isPayout = tx.type === "SELLER_PAYOUT";
                                    const isDebit = tx.type === "WALLET_DEBIT";
                                    const feeAmount = tx.fee || 0;
                                    const netAmount = isPayout ? (tx.amount - feeAmount) : tx.amount;

                                    return (
                                        <tr key={tx._id || tx.id} className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/40 transition-colors">
                                            <td className="py-3.5 pr-3 font-mono text-slate-500 dark:text-zinc-400 whitespace-nowrap">
                                                {new Date(tx.createdAt || Date.now()).toLocaleDateString("en-IN", {
                                                    day: "numeric",
                                                    month: "short",
                                                    year: "numeric",
                                                })}
                                            </td>
                                            <td className="py-3.5 px-3 font-bold text-slate-800 dark:text-zinc-200">
                                                {tx.description || (isPayout ? "Contract Milestone Clearance" : "Wallet Payout Transfer")}
                                            </td>
                                            <td className="py-3.5 px-3">
                                                <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold font-mono ${
                                                    isPayout
                                                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                                                        : isDebit
                                                        ? "bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300"
                                                        : "bg-slate-100 text-slate-700 dark:bg-zinc-800 dark:text-zinc-300"
                                                }`}>
                                                    {tx.type}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-3 text-right font-mono font-bold text-slate-700 dark:text-zinc-300">
                                                ₹{Number(tx.amount || 0).toLocaleString("en-IN")}
                                            </td>
                                            <td className="py-3.5 px-3 text-right font-mono text-slate-400 dark:text-zinc-500">
                                                {feeAmount > 0 ? `-₹${feeAmount.toLocaleString("en-IN")}` : "—"}
                                            </td>
                                            <td className={`py-3.5 px-3 text-right font-mono font-extrabold ${
                                                isPayout ? "text-emerald-600 dark:text-emerald-400" : "text-slate-900 dark:text-zinc-100"
                                            }`}>
                                                {isPayout ? `+₹${netAmount.toLocaleString("en-IN")}` : `-₹${Math.abs(netAmount).toLocaleString("en-IN")}`}
                                            </td>
                                            <td className="py-3.5 pl-3 text-center">
                                                <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                                                    tx.isCleared !== false
                                                        ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400"
                                                        : "bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400"
                                                }`}>
                                                    {tx.isCleared !== false ? "Cleared" : "Pending Hold"}
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Withdrawal Modal */}
            {isWithdrawModalOpen && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="withdraw-dialog-title"
                    className="fixed inset-0 z-50 bg-slate-900/60 dark:bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
                >
                    <div className="w-full max-w-md bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl shadow-2xl p-6 sm:p-8 animate-in zoom-in-95 duration-200">
                        <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/40 flex items-center justify-center mx-auto mb-4 shadow-xs">
                            <Send size={22} />
                        </div>

                        <h3 id="withdraw-dialog-title" className="text-lg font-bold text-center text-slate-900 dark:text-zinc-100">
                            Request Payout
                        </h3>
                        <p className="text-xs text-center text-slate-500 dark:text-zinc-400 mt-1">
                            Available with standard Razorpay IMPS/UPI transfer.
                        </p>

                        <form onSubmit={handleWithdrawSubmit} className="mt-5 space-y-3.5">
                            <div>
                                <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1">
                                    Withdrawal Amount (₹)
                                </label>
                                <input
                                    type="number"
                                    min="1000"
                                    max={availableBalance}
                                    value={withdrawAmount}
                                    onChange={(e) => setWithdrawAmount(e.target.value)}
                                    placeholder={`e.g. 1000 (Max: ₹${availableBalance.toLocaleString("en-IN")})`}
                                    required
                                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 rounded-xl text-sm font-mono font-bold text-slate-900 dark:text-zinc-100 focus:outline-hidden focus:ring-2 focus:ring-blue-600"
                                />
                            </div>

                            {/* Payout Destination Selector */}
                            <div>
                                <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1">
                                    Payout Method
                                </label>
                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setPayoutMethod("upi")}
                                        className={`py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                                            payoutMethod === "upi"
                                                ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 border-blue-300 dark:border-blue-800"
                                                : "bg-slate-50 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 border-slate-200 dark:border-zinc-700"
                                        }`}
                                    >
                                        UPI ID
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setPayoutMethod("bank")}
                                        className={`py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                                            payoutMethod === "bank"
                                                ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 border-blue-300 dark:border-blue-800"
                                                : "bg-slate-50 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 border-slate-200 dark:border-zinc-700"
                                        }`}
                                    >
                                        Bank Account
                                    </button>
                                </div>
                            </div>

                            {payoutMethod === "upi" ? (
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1">
                                        UPI ID
                                    </label>
                                    <input
                                        type="text"
                                        value={upiId}
                                        onChange={(e) => setUpiId(e.target.value)}
                                        placeholder="username@okhdfcbank"
                                        required
                                        className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 rounded-xl text-sm font-mono text-slate-900 dark:text-zinc-100 focus:outline-hidden focus:ring-2 focus:ring-blue-600"
                                    />
                                </div>
                            ) : (
                                <>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1">
                                            Bank Account Number
                                        </label>
                                        <input
                                            type="text"
                                            value={bankAccount}
                                            onChange={(e) => setBankAccount(e.target.value)}
                                            placeholder="Account number"
                                            required
                                            className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 rounded-xl text-sm font-mono text-slate-900 dark:text-zinc-100 focus:outline-hidden focus:ring-2 focus:ring-blue-600"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1">
                                            IFSC Code
                                        </label>
                                        <input
                                            type="text"
                                            value={ifsc}
                                            onChange={(e) => setIfsc(e.target.value.toUpperCase())}
                                            placeholder="HDFC0001234"
                                            required
                                            className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 rounded-xl text-sm font-mono text-slate-900 dark:text-zinc-100 focus:outline-hidden focus:ring-2 focus:ring-blue-600"
                                        />
                                    </div>
                                </>
                            )}

                            <div className="flex gap-2.5 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setIsWithdrawModalOpen(false)}
                                    className="flex-1 py-2.5 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 rounded-xl text-xs font-bold transition-all cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs transition-all active:scale-98 disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5"
                                >
                                    {isSubmitting ? (
                                        <>
                                            <Loader2 size={14} className="animate-spin" />
                                            <span>Submitting...</span>
                                        </>
                                    ) : (
                                        <span>Confirm Payout</span>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
