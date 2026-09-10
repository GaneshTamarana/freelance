import React from "react";
import { ArrowUpRight, RefreshCw, CheckCircle2, AlertCircle } from "lucide-react";
import { PaymentPrefs } from "@/types/settings";

interface PaymentsTabProps {
    state: {
        paymentPrefs: PaymentPrefs;
        setPaymentPrefs: (prefs: PaymentPrefs) => void;
        verifyingPaymentFields: Record<string, "idle" | "loading" | "success" | "error">;
        handlePaymentFieldChange: (field: "bankAccount" | "upi", value: string) => void;
        router: any;
        triggerChange: () => void;
    };
}

export function PaymentsTab({ state }: PaymentsTabProps) {
    const {
        paymentPrefs,
        setPaymentPrefs,
        verifyingPaymentFields,
        handlePaymentFieldChange,
        router,
        triggerChange
    } = state;

    return (
        <div className="bg-white border border-slate-200/80 dark:border-zinc-800 rounded-[9px] p-6 shadow-2xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-zinc-800 pb-4">
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-50 tracking-tight">
                    Payments & Escrow Protection
                </h3>
                <button 
                    onClick={() => router.push("/seller/earnings")}
                    className="w-full sm:w-auto px-4 h-9 bg-white border border-indigo-200 hover:border-indigo-300 hover:bg-indigo-50/40 text-indigo-600 rounded-[9px] text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer shadow-2xs"
                >
                    Open Earnings Dashboard <ArrowUpRight size={14} className="text-indigo-600" />
                </button>
            </div>

            <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-zinc-950 border border-slate-100 dark:border-zinc-800 rounded-[9px]">
                    <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-zinc-100">Preferred Payout Method</h4>
                        <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium mt-0.5">Primary routing channel for earnings withdrawals.</p>
                    </div>
                    <select 
                        value={paymentPrefs.payoutMethod}
                        onChange={(e) => { setPaymentPrefs({...paymentPrefs, payoutMethod: e.target.value}); triggerChange(); }}
                        className="h-10 px-3.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-[9px] text-sm font-medium text-slate-900 dark:text-zinc-100 outline-none cursor-pointer"
                    >
                        <option value="Direct Bank Transfer">Direct Bank Transfer</option>
                        <option value="UPI Withdrawal">UPI Withdrawal</option>
                    </select>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-slate-50 dark:bg-zinc-950 border border-slate-100 dark:border-zinc-800 rounded-[9px]">
                    <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-zinc-100">Bank Account</h4>
                        <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium mt-0.5">Direct bank transfer destination (9-18 digits).</p>
                    </div>
                    <div className="relative w-full sm:w-64">
                        <input 
                            type="text" 
                            placeholder="Enter bank account number"
                            value={paymentPrefs.bankAccount}
                            onChange={(e) => handlePaymentFieldChange("bankAccount", e.target.value)}
                            className="h-10 w-full pl-3.5 pr-8 rounded-[9px] text-sm font-medium outline-none text-right bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 text-slate-900 dark:text-zinc-100"
                        />
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center justify-center pointer-events-none">
                            {verifyingPaymentFields.bankAccount === "loading" && (
                                <RefreshCw className="animate-spin text-indigo-500 w-4 h-4" />
                            )}
                            {verifyingPaymentFields.bankAccount === "success" && (
                                <CheckCircle2 className="text-emerald-500 w-4 h-4" />
                            )}
                            {verifyingPaymentFields.bankAccount === "error" && (
                                <AlertCircle className="text-rose-500 w-4 h-4" />
                            )}
                        </div>
                    </div>
                </div>
                {verifyingPaymentFields.bankAccount === "error" && (
                    <div className="text-[11px] font-medium text-rose-500 text-right pr-2 -mt-2 mb-1">
                        Account number must be between 9 and 18 digits.
                    </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-slate-50 dark:bg-zinc-950 border border-slate-100 dark:border-zinc-800 rounded-[9px]">
                    <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-zinc-100">UPI ID</h4>
                        <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium mt-0.5">Immediate mobile withdrawal gateway (e.g. name@okaxis).</p>
                    </div>
                    <div className="relative w-full sm:w-64">
                        <input 
                            type="text" 
                            placeholder="e.g. name@upi"
                            value={paymentPrefs.upi}
                            onChange={(e) => handlePaymentFieldChange("upi", e.target.value)}
                            className="h-10 w-full pl-3.5 pr-8 rounded-[9px] text-sm font-medium outline-none text-right bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 text-slate-900 dark:text-zinc-100"
                        />
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center justify-center pointer-events-none">
                            {verifyingPaymentFields.upi === "loading" && (
                                <RefreshCw className="animate-spin text-indigo-500 w-4 h-4" />
                            )}
                            {verifyingPaymentFields.upi === "success" && (
                                <CheckCircle2 className="text-emerald-500 w-4 h-4" />
                            )}
                            {verifyingPaymentFields.upi === "error" && (
                                <AlertCircle className="text-rose-500 w-4 h-4" />
                            )}
                        </div>
                    </div>
                </div>
                {verifyingPaymentFields.upi === "error" && (
                    <div className="text-[11px] font-medium text-rose-500 text-right pr-2 -mt-2 mb-1">
                        Please enter a valid UPI ID (e.g. name@okbank).
                    </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-slate-50 dark:bg-zinc-950 border border-slate-100 dark:border-zinc-800 rounded-[9px]">
                    <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-zinc-100">Withdrawal Configuration</h4>
                        <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium mt-0.5">Automatic weekly payouts vs. manual withdrawals.</p>
                    </div>
                    <div className="flex bg-white dark:bg-zinc-900 p-1 border border-slate-200 dark:border-zinc-700 rounded-[9px] self-start sm:self-auto">
                        <button 
                            onClick={() => { setPaymentPrefs({...paymentPrefs, withdrawalMethod: "Auto"}); triggerChange(); }}
                            className={`px-3 py-1 rounded-[7px] text-xs font-bold transition-all cursor-pointer border-none ${
                                paymentPrefs.withdrawalMethod === "Auto" 
                                    ? "bg-indigo-600 text-white" 
                                    : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 bg-transparent"
                            }`}
                        >
                            Auto
                        </button>
                        <button 
                            onClick={() => { setPaymentPrefs({...paymentPrefs, withdrawalMethod: "Manual"}); triggerChange(); }}
                            className={`px-3 py-1 rounded-[7px] text-xs font-bold transition-all cursor-pointer border-none ${
                                paymentPrefs.withdrawalMethod === "Manual" 
                                    ? "bg-indigo-600 text-white" 
                                    : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 bg-transparent"
                            }`}
                        >
                            Manual
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
