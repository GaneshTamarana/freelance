"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
    X, ShieldCheck, Calendar, Lock, CheckCircle2, 
    Loader2, Star, Clock, FileText, ArrowRight, Check, Package, Sparkles
} from "lucide-react";
import { freelanceApi } from "@/lib/freelance-api";
import { getAvatarUrl } from "@/lib/utils";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";

export interface EscrowCheckoutItem {
    type: 'gig_order' | 'proposal';
    id: string; // orderId or proposalId
    title: string;
    freelancer: {
        id?: string;
        name: string;
        avatar?: string;
        headline?: string;
        rating?: number;
    };
    scope?: {
        packageType?: string;
        estimatedDays?: number | string;
        deliveryDeadline?: string | Date;
        revisionsAllowed?: number | string;
        description?: string;
    };
    pricing: {
        baseAmount: number;
        platformFeePercent?: number; // default 10%
        taxPercent?: number; // default 0%
    };
}

export interface EscrowCheckoutModalProps {
    isOpen: boolean;
    onClose: () => void;
    item: EscrowCheckoutItem | null;
    onSuccess?: (result?: any) => void;
}

const loadRazorpayScript = (): Promise<boolean> => {
    return new Promise((resolve) => {
        if (typeof window === 'undefined') return resolve(false);
        if ((window as any).Razorpay) return resolve(true);
        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.async = true;
        script.onload = () => resolve(true);
        script.onerror = () => resolve(false);
        document.body.appendChild(script);
    });
};

export default function EscrowCheckoutModal({ isOpen, onClose, item, onSuccess }: EscrowCheckoutModalProps) {
    const router = useRouter();
    const queryClient = useQueryClient();
    const [isProcessing, setIsProcessing] = useState(false);
    const [isTermsAccepted, setIsTermsAccepted] = useState(false);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape" && !isProcessing) onClose();
        };
        if (isOpen) {
            window.addEventListener("keydown", handleKeyDown);
            setIsTermsAccepted(false);
            setIsProcessing(false);
        }
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isOpen, onClose, isProcessing]);

    if (!isOpen || !item) return null;

    // Pricing Calculations
    const basePrice = Math.max(0, item.pricing.baseAmount || 0);
    const platformFeeRate = (item.pricing.platformFeePercent ?? 5) / 100;
    const platformFee = Math.round(basePrice * platformFeeRate);
    const taxRate = (item.pricing.taxPercent ?? 18) / 100;
    // 18% GST on the platform service fee
    const taxAmount = Math.round(platformFee * taxRate);
    const totalAmount = basePrice + platformFee + taxAmount;

    // Freelancer info
    const freelancerName = item.freelancer.name || "Expert Freelancer";
    const freelancerAvatar = getAvatarUrl(item.freelancer.avatar, item.freelancer.id);
    const initials = freelancerName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() || 'F';

    // Scope & Deadlines
    const deadlineStr = item.scope?.deliveryDeadline
        ? new Date(item.scope.deliveryDeadline).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
        : item.scope?.estimatedDays
        ? `${item.scope.estimatedDays} Days Delivery`
        : 'Standard Delivery';

    const revisionsText = item.scope?.revisionsAllowed != null
        ? Number(item.scope.revisionsAllowed) >= 999 
            ? 'Unlimited Revisions' 
            : `${item.scope.revisionsAllowed} Revisions`
        : 'Standard Revisions';

    const handlePayment = async () => {
        if (!isTermsAccepted || isProcessing) return;
        setIsProcessing(true);

        try {
            await loadRazorpayScript();

            if (item.type === 'gig_order') {
                // 1. Order Checkout Flow
                const sessionData = await freelanceApi.initializeOrderPayment(item.id);

                if (sessionData.isMock) {
                    toast.info("Processing test payment (Dev Mode)...");
                    const mockPaymentId = `pay_mock_${Date.now()}`;
                    const mockSignature = "developer_bypass";
                    await freelanceApi.verifyFreelancePayment({
                        razorpay_order_id: sessionData.id,
                        razorpay_payment_id: mockPaymentId,
                        razorpay_signature: mockSignature,
                        orderId: sessionData.id,
                    });
                    toast.success("Payment verified! Project is now active.");
                    queryClient.invalidateQueries({ queryKey: ['client-orders'] });
                    queryClient.invalidateQueries({ queryKey: ['seller-orders'] });
                    onClose();
                    onSuccess?.();
                    router.push(`/workroom/${item.id}`);
                    setIsProcessing(false);
                    return;
                }

                const options = {
                    key: sessionData.key_id,
                    amount: sessionData.amount,
                    currency: sessionData.currency || "INR",
                    name: "Eduprova Freelance",
                    description: `Escrow Funding: ${sessionData.description || item.title}`,
                    order_id: sessionData.id,
                    handler: async (response: any) => {
                        try {
                            setIsProcessing(true);
                            await freelanceApi.verifyFreelancePayment({
                                razorpay_order_id: response.razorpay_order_id,
                                razorpay_payment_id: response.razorpay_payment_id,
                                razorpay_signature: response.razorpay_signature,
                                orderId: sessionData.id,
                            });
                            toast.success("Payment successful! Project is now active.");
                            queryClient.invalidateQueries({ queryKey: ['client-orders'] });
                            queryClient.invalidateQueries({ queryKey: ['seller-orders'] });
                            onClose();
                            onSuccess?.();
                            router.push(`/workroom/${item.id}`);
                        } catch (e: any) {
                            toast.error(e.response?.data?.message || "Payment verification failed.");
                        } finally {
                            setIsProcessing(false);
                        }
                    },
                    theme: { color: "#0066FF" },
                    modal: {
                        ondismiss: () => setIsProcessing(false),
                    },
                };

                const rzp = new (window as any).Razorpay(options);
                rzp.open();

            } else {
                // 2. Proposal Acceptance & Hire Flow
                const sessionData = await freelanceApi.initializeProposalPayment({ proposalId: item.id });

                if (sessionData.isMock) {
                    toast.info("Processing test payment (Dev Mode)...");
                    const mockPaymentId = `pay_mock_${Date.now()}`;
                    const mockSignature = "developer_bypass";
                    const result = await freelanceApi.verifyFreelancePayment({
                        razorpay_order_id: sessionData.id,
                        razorpay_payment_id: mockPaymentId,
                        razorpay_signature: mockSignature,
                        orderId: sessionData.id,
                    });
                    toast.success("Freelancer hired successfully! Escrow funded.");
                    queryClient.invalidateQueries({ queryKey: ['client-projects'] });
                    queryClient.invalidateQueries({ queryKey: ['client-orders'] });
                    onClose();
                    onSuccess?.(result);
                    if (result?.orderId || result?._id) {
                        router.push(`/workroom/${result.orderId || result._id}`);
                    }
                    setIsProcessing(false);
                    return;
                }

                const options = {
                    key: sessionData.key_id,
                    amount: sessionData.amount,
                    currency: sessionData.currency || "INR",
                    name: "Eduprova Freelance",
                    description: sessionData.description || `Hire: ${item.title}`,
                    order_id: sessionData.id,
                    config: { display: { defaultBlock: 'card' } },
                    handler: async (response: any) => {
                        try {
                            setIsProcessing(true);
                            const result = await freelanceApi.verifyFreelancePayment({
                                razorpay_order_id: response.razorpay_order_id,
                                razorpay_payment_id: response.razorpay_payment_id,
                                razorpay_signature: response.razorpay_signature,
                                orderId: sessionData.id,
                            });
                            toast.success("Freelancer hired successfully! Escrow funded.");
                            queryClient.invalidateQueries({ queryKey: ['client-projects'] });
                            queryClient.invalidateQueries({ queryKey: ['client-orders'] });
                            onClose();
                            onSuccess?.(result);
                            if (result?.orderId || result?._id) {
                                router.push(`/workroom/${result.orderId || result._id}`);
                            }
                        } catch (err: any) {
                            toast.error(err?.response?.data?.message || "Payment verification failed.");
                        } finally {
                            setIsProcessing(false);
                        }
                    },
                    theme: { color: "#0066FF" },
                    modal: {
                        ondismiss: () => {
                            setIsProcessing(false);
                            toast.info("Payment cancelled. Escrow was not funded.");
                        },
                    },
                };

                const rzp = new (window as any).Razorpay(options);
                rzp.open();
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || "Failed to initiate escrow checkout.");
            setIsProcessing(false);
        }
    };

    return (
        <AnimatePresence>
            <div 
                role="dialog"
                aria-modal="true"
                className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto"
            >
                {/* Backdrop */}
                <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={() => !isProcessing && onClose()}
                    className="fixed inset-0 bg-slate-900/60 dark:bg-black/80 backdrop-blur-sm transition-opacity"
                />

                {/* Modal Container */}
                <motion.div 
                    initial={{ opacity: 0, scale: 0.95, y: 15 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 15 }}
                    transition={{ duration: 0.2, ease: "easeOut" }}
                    className="relative w-full max-w-xl md:max-w-2xl bg-white dark:bg-zinc-900 rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200/80 dark:border-zinc-800 flex flex-col max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-3.5rem)] overflow-hidden font-plus-jakarta z-10 my-auto"
                >
                    {/* Header */}
                    <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between shrink-0 bg-white dark:bg-zinc-900">
                        <div className="flex items-center gap-3 min-w-0 pr-2">
                            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-100 dark:border-blue-900/50 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 shadow-2xs">
                                <ShieldCheck size={22} className="stroke-[2.25]" />
                            </div>
                            <div className="min-w-0">
                                <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-50 tracking-tight leading-tight">
                                    Contract Review & Escrow Funding
                                </h2>
                                <p className="text-xs font-medium text-slate-500 dark:text-zinc-400 truncate mt-0.5">
                                    Review agreement terms and fund escrow to start work.
                                </p>
                            </div>
                        </div>
                        <button 
                            type="button"
                            onClick={() => !isProcessing && onClose()}
                            className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-slate-100 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400 hover:bg-slate-200 dark:hover:bg-zinc-700 hover:text-slate-800 dark:hover:text-zinc-100 flex items-center justify-center transition-all cursor-pointer shrink-0"
                            aria-label="Close modal"
                        >
                            <X size={17} />
                        </button>
                    </div>

                    {/* Scrollable Body */}
                    <div className="p-5 sm:px-6 py-4 overflow-y-auto flex-1 space-y-4 custom-scrollbar bg-white dark:bg-zinc-900">
                        {/* Scope Snapshot Card */}
                        <div className="bg-slate-50/80 dark:bg-zinc-950/60 border border-slate-200/70 dark:border-zinc-800 rounded-2xl p-4 space-y-3.5">
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0 text-left">
                                    <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider block leading-none mb-1">
                                        {item.type === 'gig_order' ? 'Gig Service' : 'Project Contract'}
                                    </span>
                                    <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100 truncate leading-snug">
                                        {item.title}
                                    </h3>
                                </div>
                                {item.scope?.packageType && (
                                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200/70 dark:border-blue-900/50 shrink-0">
                                        {item.scope.packageType} Package
                                    </span>
                                )}
                            </div>

                            {/* Freelancer Profile Row */}
                            <div className="flex items-center justify-between gap-3 pt-1 border-t border-slate-200/60 dark:border-zinc-800/80">
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <div className="relative shrink-0">
                                        <div className="w-9 h-9 rounded-full overflow-hidden bg-slate-100 dark:bg-zinc-800 flex items-center justify-center border border-slate-200 dark:border-zinc-700">
                                            {item.freelancer.avatar ? (
                                                <img src={freelancerAvatar} alt={freelancerName} className="w-full h-full object-cover" />
                                            ) : (
                                                <div className="w-full h-full bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white text-xs font-bold">
                                                    {initials}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    <div className="min-w-0 text-left">
                                        <h4 className="text-xs font-bold text-slate-900 dark:text-zinc-100 truncate leading-tight">
                                            {freelancerName}
                                        </h4>
                                        <p className="text-[10px] font-medium text-slate-400 dark:text-zinc-500 truncate mt-0.5">
                                            {item.freelancer.headline || "Expert Contractor"}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2 text-caption font-semibold text-slate-600 dark:text-zinc-300 shrink-0">
                                    <span className="inline-flex items-center gap-1 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 px-2 py-0.5 rounded-md text-[11px]">
                                        <Calendar size={11} className="text-slate-400" />
                                        <span>{deadlineStr}</span>
                                    </span>
                                    <span className="inline-flex items-center gap-1 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 px-2 py-0.5 rounded-md text-[11px]">
                                        <span>{revisionsText}</span>
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Financial Invoice Breakdown */}
                        <div className="border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 rounded-2xl p-4 space-y-3">
                            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
                                <span className="text-xs font-bold text-slate-700 dark:text-zinc-200">
                                    Payment Breakdown
                                </span>
                                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                                    Invoice Details
                                </span>
                            </div>

                            <div className="space-y-2 text-xs">
                                <div className="flex justify-between items-center text-slate-600 dark:text-zinc-400 font-medium">
                                    <span>Project / Service Amount</span>
                                    <span className="font-bold text-slate-900 dark:text-zinc-100">₹{basePrice.toLocaleString('en-IN')}</span>
                                </div>
                                <div className="flex justify-between items-center text-slate-600 dark:text-zinc-400 font-medium">
                                    <span>Platform Escrow Fee ({item.pricing.platformFeePercent ?? 5}%)</span>
                                    <span className="font-bold text-slate-900 dark:text-zinc-100">+ ₹{platformFee.toLocaleString('en-IN')}</span>
                                </div>
                                <div className="flex justify-between items-center text-slate-600 dark:text-zinc-400 font-medium">
                                    <span>Taxes (GST {item.pricing.taxPercent ?? 18}%)</span>
                                    <span className="font-medium text-slate-600 dark:text-zinc-300">+ ₹{taxAmount.toLocaleString('en-IN')}</span>
                                </div>
                            </div>

                            <div className="h-px bg-slate-200/80 dark:bg-zinc-800 w-full" />

                            <div className="flex justify-between items-center pt-0.5">
                                <div className="text-left">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500 block leading-none">
                                        Total Escrow to Fund
                                    </span>
                                    <span className="text-xs text-slate-500 dark:text-zinc-400 font-medium">
                                        Charged securely via Razorpay
                                    </span>
                                </div>
                                <span className="text-xl sm:text-2xl font-black text-slate-900 dark:text-zinc-50 tracking-tight leading-none">
                                    ₹{totalAmount.toLocaleString('en-IN')}
                                </span>
                            </div>
                        </div>

                        {/* Escrow Guarantee Security Banner */}
                        <div className="bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900/50 rounded-xl p-3.5 flex items-start gap-3 text-emerald-900 dark:text-emerald-300 text-left">
                            <ShieldCheck size={18} className="shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
                            <div className="space-y-0.5">
                                <h4 className="text-xs font-bold">100% Escrow Protection Guarantee</h4>
                                <p className="text-[11px] leading-relaxed text-emerald-800/90 dark:text-emerald-300/90 font-medium">
                                    Your funds are securely held in Eduprova Escrow. The freelancer is only paid after you review and approve the final completed deliverables.
                                </p>
                            </div>
                        </div>

                        {/* Terms & IP Ownership Agreement Checkbox */}
                        <label className="flex items-start gap-3 cursor-pointer select-none py-1 group text-left">
                            <input 
                                type="checkbox"
                                checked={isTermsAccepted}
                                onChange={(e) => setIsTermsAccepted(e.target.checked)}
                                className="w-4 h-4 rounded border-slate-300 dark:border-zinc-700 text-blue-600 focus:ring-blue-500 cursor-pointer mt-0.5 shrink-0 transition-all"
                            />
                            <span className="text-xs font-medium text-slate-600 dark:text-zinc-300 group-hover:text-slate-900 dark:group-hover:text-zinc-100 leading-normal transition-colors">
                                I agree to the <span className="font-bold text-blue-600 dark:text-blue-400 underline decoration-blue-200">Freelance Contract</span>, full IP & Work Ownership transfer upon deliverable approval, and Eduprova Escrow Terms.
                            </span>
                        </label>
                    </div>

                    {/* Sticky Footer */}
                    <div className="px-5 sm:px-6 py-3.5 sm:py-4 border-t border-slate-100 dark:border-zinc-800 bg-slate-50/80 dark:bg-zinc-950/80 flex items-center justify-end gap-3 shrink-0">
                        <button 
                            type="button"
                            onClick={() => !isProcessing && onClose()}
                            disabled={isProcessing}
                            className="h-10 sm:h-11 px-5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 text-sm font-bold hover:bg-slate-100 dark:hover:bg-zinc-800 transition-all cursor-pointer disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button 
                            type="button"
                            onClick={handlePayment}
                            disabled={!isTermsAccepted || isProcessing}
                            className="h-10 sm:h-11 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-sm shadow-blue-500/20 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
                        >
                            {isProcessing ? (
                                <>
                                    <Loader2 size={16} className="animate-spin" />
                                    <span>Opening Razorpay...</span>
                                </>
                            ) : (
                                <>
                                    <Lock size={14} />
                                    <span>Pay & Fund ₹{totalAmount.toLocaleString('en-IN')}</span>
                                </>
                            )}
                        </button>
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
}
