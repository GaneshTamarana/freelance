"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Loader2, Wallet, ShieldCheck, CheckCircle2, Lock, Clock, CreditCard } from "lucide-react";
import { freelanceApi } from "@/lib/freelance-api";
import { toast } from "sonner";

interface Props {
    isOpen: boolean;
    onClose: () => void;
    availableBalance: number;
    savedMethod?: { type: "upi" | "bank"; label: string; detail: string; raw: any } | null;
    onSuccess: (newBalance: number) => void;
    onChangeMethod?: () => void;
}

export default function WithdrawModal({ 
    isOpen, 
    onClose, 
    availableBalance, 
    savedMethod, 
    onSuccess,
    onChangeMethod 
}: Props) {
    const [amount, setAmount] = useState<string>("");
    const [upi, setUpi] = useState(savedMethod?.type === "upi" ? savedMethod.raw?.upi : "");
    const [isProcessing, setIsProcessing] = useState(false);

    useEffect(() => {
        if (savedMethod?.type === "upi") setUpi(savedMethod.raw?.upi || "");
    }, [savedMethod]);

    const isDisabled = !amount || (!savedMethod && !upi) || isProcessing;
    const numericAmount = parseFloat(amount) || 0;

    const handleWithdraw = async () => {
        if (numericAmount < 100) {
            toast.error("Minimum withdrawal is ₹100");
            return;
        }
        if (numericAmount > 1000000) {
            toast.error("Maximum withdrawal limit is ₹10,00,000");
            return;
        }
        if (numericAmount > availableBalance) {
            toast.error("Insufficient balance");
            return;
        }
        if (!upi.includes("@") && !savedMethod) {
            toast.error("Please enter a valid UPI ID");
            return;
        }

        setIsProcessing(true);
        try {
            const payload: any = { amount: numericAmount };
            if (savedMethod?.type === "upi") {
                payload.upi = savedMethod.raw?.upi;
            } else if (savedMethod?.type === "bank") {
                payload.accountNumber = savedMethod.raw?.accountNumber;
                payload.ifsc = savedMethod.raw?.ifsc;
                payload.bankName = savedMethod.raw?.bankName;
            } else {
                payload.upi = upi;
            }
            const res = await freelanceApi.requestWithdrawal(payload);
            if (res.success) {
                toast.success(res.message);
                onSuccess(res.newBalance);
                setAmount("");
                onClose();
            }
        } catch (err: any) {
            toast.error(err.response?.data?.message || "Withdrawal failed");
        } finally {
            setIsProcessing(false);
        }
    };

    const quickAmounts = [5000, 10000, 15000];

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center font-sans">
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="absolute inset-0 bg-[#0A0A0A]/40 backdrop-blur-sm"
                    />

                    {/* Modal Container */}
                    <motion.div
                        initial={{ opacity: 0, y: "100%" }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: "100%" }}
                        transition={{ type: "spring", damping: 25, stiffness: 350 }}
                        className="relative w-full max-w-[460px] bg-white rounded-t-2xl sm:rounded-2xl shadow-[0_-10px_40px_rgba(0,0,0,0.1)] sm:shadow-[0_32px_80px_-20px_rgba(0,0,0,0.15)] overflow-hidden flex flex-col max-h-[95vh] sm:max-h-[90vh]"
                    >
                        {/* Header */}
                        <div className="px-5 py-4 border-b border-gray-50 flex items-center justify-between shrink-0">
                            <div className="flex items-center gap-2.5">
                                <div className="w-9 h-9 rounded-lg bg-gray-50 flex items-center justify-center text-gray-500 border border-gray-100 shrink-0">
                                    <ShieldCheck size={18} />
                                </div>
                                <div className="flex flex-col">
                                    <h2 className="text-base font-bold text-[#0A0A0A]">Withdraw Earnings</h2>
                                    <p className="text-[10.5px] font-medium text-gray-400">Secure transfer to your verified account</p>
                                </div>
                            </div>
                            <button
                                onClick={onClose}
                                className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-50 rounded-full transition-all"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="p-5 sm:p-6 space-y-6 overflow-y-auto custom-scrollbar">
                            {/* Withdrawal Amount Section */}
                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <label className="text-xs font-bold text-[#0A0A0A]">Withdrawal Amount</label>
                                    <button 
                                        onClick={() => setAmount(Math.min(availableBalance, 1000000).toString())}
                                        className="text-xs font-bold text-[#0066FF] hover:underline"
                                    >
                                        Withdraw All
                                    </button>
                                </div>
                                
                                <div className="relative group">
                                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-base font-bold text-[#0A0A0A]">₹</div>
                                    <input
                                        type="number"
                                        placeholder="0"
                                        value={amount}
                                        onChange={(e) => {
                                            const val = e.target.value;
                                            if (val === "" || parseFloat(val) <= 1000000) {
                                                setAmount(val);
                                            }
                                        }}
                                        className="w-full h-11 pl-8 pr-4 bg-white border border-gray-200 rounded-xl text-base font-bold text-[#0A0A0A] outline-none focus:ring-4 focus:ring-[#0066FF]/5 focus:border-[#0066FF] transition-all placeholder:text-gray-200"
                                    />
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                    {quickAmounts.map((q) => (
                                        <button
                                            key={q}
                                            onClick={() => setAmount(q.toString())}
                                            className="px-3.5 py-2 rounded-lg border border-gray-100 text-xs font-bold text-[#0A0A0A] hover:bg-gray-50 hover:border-gray-200 transition-all active:scale-95"
                                        >
                                            ₹{q.toLocaleString()}
                                        </button>
                                    ))}
                                </div>
                                <p className="text-[11px] font-medium text-gray-400">
                                    Available balance: <span className="font-bold">₹{availableBalance.toLocaleString()}</span>
                                </p>
                            </div>

                            {/* Payment Method Section */}
                            <div className="space-y-3">
                                <label className="text-xs font-bold text-[#0A0A0A]">Payment Method</label>
                                
                                {savedMethod ? (
                                    <div className="p-3 bg-white border border-gray-100 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 group hover:border-gray-200 transition-all">
                                        <div className="flex items-center gap-3">
                                            <div className="w-9.5 h-9.5 rounded-lg bg-gray-50 flex items-center justify-center text-gray-400 border border-gray-100 shrink-0">
                                                {savedMethod.type === 'upi' ? <CreditCard size={18} /> : <Wallet size={18} />}
                                            </div>
                                            <div className="flex flex-col min-w-0">
                                                <span className="text-[13px] font-bold text-[#0A0A0A] truncate">{savedMethod.detail}</span>
                                                <div className="flex flex-wrap items-center gap-2 mt-0.5">
                                                    <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 text-[9px] font-black uppercase tracking-wider">
                                                        <CheckCircle2 size={8} />
                                                        Verified
                                                    </div>
                                                    <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">{savedMethod.type === 'upi' ? 'UPI' : 'Bank'}</span>
                                                </div>
                                            </div>
                                        </div>
                                        <button 
                                            onClick={onChangeMethod}
                                            className="text-xs font-bold text-[#0066FF] hover:underline self-start sm:self-auto"
                                        >
                                            Change
                                        </button>
                                    </div>
                                ) : (
                                    <div className="flex flex-col gap-2">
                                        <div className="relative">
                                            <input
                                                type="text"
                                                placeholder="Enter UPI ID (username@bank)"
                                                value={upi}
                                                onChange={(e) => setUpi(e.target.value)}
                                                className="w-full h-10 px-4 bg-slate-50 border border-transparent rounded-lg text-xs font-semibold text-[#0A0A0A] outline-none focus:bg-white focus:border-[#0066FF] transition-all placeholder:text-gray-300"
                                            />
                                        </div>
                                        <p className="text-[10px] font-medium text-gray-400 px-1">You haven't saved a payout method yet.</p>
                                    </div>
                                )}
                            </div>

                            {/* Security Badges */}
                            <div className="flex flex-col sm:flex-row items-center bg-gray-50/50 rounded-xl p-3 gap-3">
                                <div className="flex-1 flex items-center justify-center gap-2 sm:border-r border-gray-100 w-full sm:w-auto">
                                    <Lock size={12} className="text-gray-400" />
                                    <span className="text-[10px] font-bold text-gray-500">256-bit encryption</span>
                                </div>
                                <div className="flex-1 flex items-center justify-center gap-2 w-full sm:w-auto">
                                    <Clock size={12} className="text-gray-400" />
                                    <span className="text-[10px] font-bold text-gray-500">Processed within 24 hours</span>
                                </div>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="px-5 py-4 bg-white border-t border-gray-50 space-y-3 shrink-0">
                            <div className="flex items-center gap-3">
                                <button
                                    onClick={onClose}
                                    className="flex-1 h-10 rounded-lg text-xs font-bold text-gray-500 hover:bg-gray-50 transition-all"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleWithdraw}
                                    disabled={isDisabled}
                                    className={`flex-[2] h-10 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                                        isDisabled 
                                            ? "bg-gray-100 text-gray-300 cursor-not-allowed" 
                                            : "bg-[#0066FF] text-white shadow hover:opacity-90 active:scale-95"
                                    }`}
                                >
                                    {isProcessing ? (
                                        <Loader2 size={16} className="animate-spin" />
                                    ) : (
                                        `Withdraw ₹${numericAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                                    )}
                                </button>
                            </div>
                            <p className="text-center text-[10px] font-medium text-gray-400">
                                Funds will be transferred to your selected account
                            </p>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
