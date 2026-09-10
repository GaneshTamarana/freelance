"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    X, Landmark, Check,
    ShieldCheck, Smartphone, Building2, Loader2, ArrowLeft, CreditCard
} from "lucide-react";
import { toast } from "sonner";
import { freelanceApi } from "@/lib/freelance-api";

type PayoutMethod = "upi" | "bank";

interface Props {
    isOpen: boolean;
    onClose: () => void;
    onSaved: (method: { type: PayoutMethod; label: string; detail: string; raw: any }) => void;
    current?: { type: PayoutMethod; label: string; detail: string; raw: any } | null;
}

export default function PayoutMethodModal({ isOpen, onClose, onSaved, current }: Props) {
    const [selectedMethod, setSelectedMethod] = useState<PayoutMethod>(current?.type || "upi");
    const [isSaving, setIsSaving] = useState(false);

    // UPI form
    const [upiId, setUpiId] = useState(current?.type === "upi" ? (current.detail || "") : "");

    // Bank form
    const [accountName, setAccountName] = useState(current?.type === "bank" ? (current.raw?.accountName || "") : "");
    const [accountNumber, setAccountNumber] = useState(current?.type === "bank" ? (current.raw?.accountNumber || "") : "");
    const [confirmAccount, setConfirmAccount] = useState(current?.type === "bank" ? (current.raw?.accountNumber || "") : "");
    const [ifsc, setIfsc] = useState(current?.type === "bank" ? (current.raw?.ifsc || "") : "");
    const [bankName, setBankName] = useState(current?.type === "bank" ? (current.raw?.bankName || "") : "");

    useEffect(() => {
        if (current) {
            setSelectedMethod(current.type);
            if (current.type === 'upi') {
                setUpiId(current.detail);
            } else {
                setAccountName(current.raw?.accountName || "");
                setAccountNumber(current.raw?.accountNumber || "");
                setConfirmAccount(current.raw?.accountNumber || "");
                setIfsc(current.raw?.ifsc || "");
                setBankName(current.raw?.bankName || "");
            }
        }
    }, [current, isOpen]);

    const resetAndClose = () => {
        setIsSaving(false);
        onClose();
    };

    const validateUpi = (id: string) => /^[\w.\-_]{2,256}@[a-zA-Z]{2,64}$/.test(id);

    const handleSaveUpi = async () => {
        if (!validateUpi(upiId)) {
            toast.error("Invalid UPI ID", { description: "Use format: username@bankname" });
            return;
        }
        setIsSaving(true);
        try {
            await freelanceApi.savePayoutMethod({ method: "upi", upiId });
            const saved = { type: "upi" as PayoutMethod, label: "UPI", detail: upiId, raw: { upi: upiId } };
            onSaved(saved);
            toast.success("UPI ID linked successfully");
            resetAndClose();
        } catch {
            toast.error("Failed to save UPI ID. Please try again.");
        } finally {
            setIsSaving(false);
        }
    };

    const handleSaveBank = async () => {
        if (!accountName.trim()) { toast.error("Account holder name is required"); return; }
        if (!accountNumber.trim() || accountNumber.length < 9) { toast.error("Enter a valid account number"); return; }
        if (accountNumber !== confirmAccount) { toast.error("Account numbers do not match"); return; }
        if (!ifsc.trim() || !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)) { toast.error("Enter a valid IFSC code (e.g. SBIN0001234)"); return; }
        setIsSaving(true);
        try {
            await freelanceApi.savePayoutMethod({ method: "bank", accountNumber, ifsc, holderName: accountName });
            const raw = { accountName, accountNumber, ifsc, bankName };
            const saved = { type: "bank" as PayoutMethod, label: "Bank Account", detail: `••••${accountNumber.slice(-4)}`, raw };
            onSaved(saved);
            toast.success("Bank account linked successfully");
            resetAndClose();
        } catch {
            toast.error("Failed to save bank account. Please try again.");
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center font-sans">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={resetAndClose}
                        className="absolute inset-0 bg-[#0A0A0A]/40 backdrop-blur-sm"
                    />

                    <motion.div
                        initial={{ opacity: 0, y: "100%" }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: "100%" }}
                        transition={{ type: "spring", damping: 25, stiffness: 350 }}
                        className="relative w-full max-w-[800px] bg-white rounded-t-2xl sm:rounded-2xl shadow-[0_-10px_40px_rgba(0,0,0,0.1)] sm:shadow-[0_32px_80px_-20px_rgba(0,0,0,0.15)] overflow-hidden flex flex-col max-h-[95vh] sm:max-h-none sm:mb-0"
                    >
                        {/* Header */}
                        <div className="px-6 py-4.5 border-b border-gray-50 flex items-center justify-between">
                            <div className="flex flex-col">
                                <h2 className="text-base font-bold text-[#0A0A0A]">Link Payout Account</h2>
                                <p className="text-xs font-medium text-gray-400">Choose how you'd like to receive your payouts.</p>
                            </div>
                            <button
                                onClick={resetAndClose}
                                className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-50 rounded-full transition-all"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="flex flex-col md:flex-row md:min-h-[420px] overflow-y-auto max-h-[80vh] md:max-h-none">
                            {/* Left Pane: Selection */}
                            <div className="w-full md:w-[260px] border-b md:border-b-0 md:border-r border-gray-50 p-5 space-y-4 bg-white shrink-0">
                                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em]">Payout Method</label>
                                
                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 gap-3">
                                    {/* UPI Option */}
                                    <button
                                        onClick={() => setSelectedMethod("upi")}
                                        className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-all text-left ${selectedMethod === 'upi' ? 'bg-[#0066FF]/5 border-[#0066FF] shadow-sm' : 'bg-white border-gray-100 hover:border-gray-200'}`}
                                    >
                                        <div className={`w-8.5 h-8.5 rounded-lg flex items-center justify-center border transition-all shrink-0 ${selectedMethod === 'upi' ? 'bg-[#0066FF] text-white border-transparent' : 'bg-gray-50 text-gray-400 border-gray-100'}`}>
                                            <Smartphone size={16} />
                                        </div>
                                        <div className="flex flex-col min-w-0">
                                            <span className={`text-xs font-bold truncate ${selectedMethod === 'upi' ? 'text-[#0066FF]' : 'text-[#0A0A0A]'}`}>UPI ID</span>
                                            <span className="text-[10px] font-medium text-gray-400 truncate">Instant transfers via VPA</span>
                                        </div>
                                    </button>

                                    {/* Bank Option */}
                                    <button
                                        onClick={() => setSelectedMethod("bank")}
                                        className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-all text-left ${selectedMethod === 'bank' ? 'bg-[#0066FF]/5 border-[#0066FF] shadow-sm' : 'bg-white border-gray-100 hover:border-gray-200'}`}
                                    >
                                        <div className={`w-8.5 h-8.5 rounded-lg flex items-center justify-center border transition-all shrink-0 ${selectedMethod === 'bank' ? 'bg-[#0066FF] text-white border-transparent' : 'bg-gray-50 text-gray-400 border-gray-100'}`}>
                                            <Building2 size={16} />
                                        </div>
                                        <div className="flex flex-col min-w-0">
                                            <span className={`text-xs font-bold truncate ${selectedMethod === 'bank' ? 'text-[#0066FF]' : 'text-[#0A0A0A]'}`}>Bank Account</span>
                                            <span className="text-[10px] font-medium text-gray-400 truncate">IMPS / NEFT to bank</span>
                                        </div>
                                    </button>
                                </div>
                            </div>

                            {/* Right Pane: Form */}
                            <div className="flex-1 p-5 md:p-6 bg-white relative">
                                <AnimatePresence mode="wait">
                                    {selectedMethod === "upi" ? (
                                        <motion.div
                                            key="upi-form"
                                            initial={{ opacity: 0, x: 10 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            exit={{ opacity: 0, x: -10 }}
                                            className="space-y-6"
                                        >
                                            <div className="space-y-0.5">
                                                <h3 className="text-base font-bold text-[#0A0A0A]">Add UPI ID</h3>
                                                <p className="text-xs font-medium text-gray-400">Funds settle instantly to your linked UPI handle.</p>
                                            </div>

                                            <div className="space-y-3">
                                                <div className="space-y-1.5">
                                                    <label className="text-[10.5px] font-bold text-[#0A0A0A]">UPI ID</label>
                                                    <input
                                                        type="text"
                                                        placeholder="username@okaxis"
                                                        value={upiId}
                                                        onChange={(e) => setUpiId(e.target.value.trim())}
                                                        className="w-full h-10 px-3.5 bg-white border border-gray-200 rounded-lg text-xs font-medium text-[#0A0A0A] outline-none focus:border-[#0066FF] focus:ring-2 focus:ring-[#0066FF]/5 transition-all placeholder:text-gray-200"
                                                    />
                                                </div>
                                            </div>

                                            <button
                                                onClick={handleSaveUpi}
                                                disabled={isSaving || !upiId}
                                                className={`px-5 h-10 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                                                    isSaving || !upiId 
                                                        ? "bg-[#0066FF]/50 text-white cursor-not-allowed" 
                                                        : "bg-[#0066FF] text-white shadow hover:opacity-90 active:scale-95"
                                                }`}
                                            >
                                                {isSaving ? <Loader2 size={15} className="animate-spin" /> : "Save UPI ID"}
                                            </button>
                                        </motion.div>
                                    ) : (
                                        <motion.div
                                            key="bank-form"
                                            initial={{ opacity: 0, x: 10 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            exit={{ opacity: 0, x: -10 }}
                                            className="space-y-6"
                                        >
                                            <div className="space-y-0.5">
                                                <h3 className="text-base font-bold text-[#0A0A0A]">Add Bank Account</h3>
                                                <p className="text-xs font-medium text-gray-400">Settled via secure IMPS / NEFT rails.</p>
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div className="md:col-span-2 space-y-1.5">
                                                    <label className="text-[10.5px] font-bold text-[#0A0A0A]">Account Holder Name</label>
                                                    <input
                                                        type="text"
                                                        placeholder="Full name as per bank"
                                                        value={accountName}
                                                        onChange={(e) => setAccountName(e.target.value)}
                                                        className="w-full h-10 px-3.5 bg-white border border-gray-200 rounded-lg text-xs font-medium text-[#0A0A0A] outline-none focus:border-[#0066FF] focus:ring-2 focus:ring-[#0066FF]/5 transition-all placeholder:text-gray-200"
                                                    />
                                                </div>
                                                <div className="space-y-1.5">
                                                    <label className="text-[10.5px] font-bold text-[#0A0A0A]">Account Number</label>
                                                    <input
                                                        type="text"
                                                        placeholder="Enter account number"
                                                        value={accountNumber}
                                                        onChange={(e) => setAccountNumber(e.target.value)}
                                                        className="w-full h-10 px-3.5 bg-white border border-gray-200 rounded-lg text-xs font-medium text-[#0A0A0A] outline-none focus:border-[#0066FF] focus:ring-2 focus:ring-[#0066FF]/5 transition-all placeholder:text-gray-200"
                                                    />
                                                </div>
                                                <div className="space-y-1.5">
                                                    <label className="text-[10.5px] font-bold text-[#0A0A0A]">Confirm Account Number</label>
                                                    <input
                                                        type="text"
                                                        placeholder="Re-enter account number"
                                                        value={confirmAccount}
                                                        onChange={(e) => setConfirmAccount(e.target.value)}
                                                        className="w-full h-10 px-3.5 bg-white border border-gray-200 rounded-lg text-xs font-medium text-[#0A0A0A] outline-none focus:border-[#0066FF] focus:ring-2 focus:ring-[#0066FF]/5 transition-all placeholder:text-gray-200"
                                                    />
                                                </div>
                                                <div className="space-y-1.5">
                                                    <label className="text-[10.5px] font-bold text-[#0A0A0A]">IFSC Code</label>
                                                    <input
                                                        type="text"
                                                        placeholder="SBIN0001234"
                                                        value={ifsc}
                                                        onChange={(e) => setIfsc(e.target.value.toUpperCase())}
                                                        className="w-full h-10 px-3.5 bg-white border border-gray-200 rounded-lg text-xs font-medium text-[#0A0A0A] outline-none focus:border-[#0066FF] focus:ring-2 focus:ring-[#0066FF]/5 transition-all placeholder:text-gray-200"
                                                    />
                                                </div>
                                                <div className="space-y-1.5">
                                                    <label className="text-[10.5px] font-bold text-[#0A0A0A]">Bank Name <span className="text-gray-400 font-medium">(optional)</span></label>
                                                    <input
                                                        type="text"
                                                        placeholder="State Bank of India"
                                                        value={bankName}
                                                        onChange={(e) => setBankName(e.target.value)}
                                                        className="w-full h-10 px-3.5 bg-white border border-gray-200 rounded-lg text-xs font-medium text-[#0A0A0A] outline-none focus:border-[#0066FF] focus:ring-2 focus:ring-[#0066FF]/5 transition-all placeholder:text-gray-200"
                                                    />
                                                </div>
                                            </div>

                                            <button
                                                onClick={handleSaveBank}
                                                disabled={isSaving || !accountName || !accountNumber || !ifsc}
                                                className={`px-5 h-10 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                                                    isSaving || !accountName || !accountNumber || !ifsc 
                                                        ? "bg-[#0066FF]/50 text-white cursor-not-allowed" 
                                                        : "bg-[#0066FF] text-white shadow hover:opacity-90 active:scale-95"
                                                }`}
                                            >
                                                {isSaving ? <Loader2 size={15} className="animate-spin" /> : "Save Bank Account"}
                                            </button>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
