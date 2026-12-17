"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ShieldCheck, Calendar, Info, Loader2, Star, Check, Scale, CheckCircle2, Lock } from "lucide-react";
import { useWorkroomStore } from "../../store/workroomStore";
import { freelanceApi } from "@/lib/freelance-api";
import { toast } from "sonner";

interface Props {
    isOpen: boolean;
    onClose: () => void;
    onSuccess?: () => void;
    milestone: {
        id: string;
        title: string;
        amount: string;
    };
}

export default function EscrowReleaseModal({ isOpen, onClose, onSuccess, milestone }: Props) {
    const { order } = useWorkroomStore();
    const [isConfirming, setIsConfirming] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const [isAccepted, setIsAccepted] = useState(false);

    // Escape key listener for accessibility
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        if (isOpen) {
            window.addEventListener("keydown", handleKeyDown);
            setIsSuccess(false);
            setIsAccepted(false);
        }
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isOpen, onClose]);

    // Parse numeric amount in Rupees
    const rawAmount = parseFloat(milestone?.amount?.replace(/[^0-9.]/g, '') || '0') || 0;

    const freelancerName = order?.freelancerName || "Expert Freelancer";
    const freelancerAvatar = order?.freelancerAvatar;
    const freelancerTitle = (order as any)?.freelancerTitle || "Specialist Developer";
    const orderId = order?.orderId ? `#${order.orderId}` : `#ORD-2026-1458`;
    const projectTitle = order?.projectTitle || milestone?.title || "Freelance Service";

    const handleRelease = async () => {
        if (!order?._id || !isAccepted || isConfirming) return;
        setIsConfirming(true);
        try {
            await freelanceApi.releaseMilestone(order._id, milestone.id);
            setIsSuccess(true);
            toast.success(`Escrow released successfully for ${milestone.title}`);
            setTimeout(() => {
                onClose();
                onSuccess?.();
            }, 1200);
        } catch (err: any) {
            toast.error(err.response?.data?.message || err?.message || "Failed to release escrow");
            setIsConfirming(false);
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div 
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="modal-title"
                    className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto"
                >
                    {/* Backdrop */}
                    <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => !isConfirming && onClose()}
                        className="fixed inset-0 bg-slate-900/60 dark:bg-black/80 backdrop-blur-sm transition-opacity"
                    />
                    
                    {/* Modal Dialog Card */}
                    <motion.div 
                        initial={{ opacity: 0, scale: 0.95, y: 15 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 15 }}
                        transition={{ duration: 0.2, ease: "easeOut" }}
                        className="relative w-full max-w-lg bg-white dark:bg-zinc-900 rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200/80 dark:border-zinc-800 flex flex-col max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-3.5rem)] overflow-hidden font-plus-jakarta z-10 my-auto"
                    >
                        {/* Header */}
                        <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between shrink-0 bg-white dark:bg-zinc-900">
                            <div className="flex items-center gap-3 min-w-0 pr-2">
                                <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-100 dark:border-emerald-900/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 shadow-2xs">
                                    <ShieldCheck size={22} className="stroke-[2.25]" />
                                </div>
                                <div className="min-w-0">
                                    <h2 id="modal-title" className="text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-50 tracking-tight leading-tight">
                                        Release Escrow Payment
                                    </h2>
                                    <p className="text-xs font-medium text-slate-500 dark:text-zinc-400 truncate mt-0.5">
                                        Approve completed work & transfer escrow funds.
                                    </p>
                                </div>
                            </div>
                            <button 
                                type="button"
                                onClick={() => !isConfirming && onClose()}
                                className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-slate-100 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400 hover:bg-slate-200 dark:hover:bg-zinc-700 hover:text-slate-800 dark:hover:text-zinc-100 flex items-center justify-center transition-all cursor-pointer shrink-0"
                                aria-label="Close dialog"
                            >
                                <X size={17} />
                            </button>
                        </div>

                        {/* Scrollable Body */}
                        <div className="p-5 sm:px-6 py-4 overflow-y-auto flex-1 space-y-4 custom-scrollbar bg-white dark:bg-zinc-900">
                            
                            {/* Project Information Card */}
                            <div className="bg-slate-50/80 dark:bg-zinc-950/60 border border-slate-200/70 dark:border-zinc-800 rounded-2xl p-4 space-y-3.5">
                                <div className="grid grid-cols-2 gap-3 items-start">
                                    <div className="min-w-0 text-left">
                                        <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider block leading-none mb-1">
                                            Project
                                        </span>
                                        <h4 className="text-xs font-bold text-slate-800 dark:text-zinc-200 truncate leading-snug">
                                            {projectTitle}
                                        </h4>
                                    </div>
                                    <div className="text-right">
                                        <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider block leading-none mb-1">
                                            Order ID
                                        </span>
                                        <span className="inline-block text-[11px] font-bold text-slate-600 dark:text-zinc-300 bg-slate-200/60 dark:bg-zinc-800 px-2 py-0.5 rounded-md font-mono">
                                            {orderId}
                                        </span>
                                    </div>
                                </div>

                                <div className="h-px bg-slate-200/60 dark:bg-zinc-800" />

                                <div className="flex items-center justify-between gap-3">
                                    <div className="flex items-center gap-2.5 min-w-0">
                                        {freelancerAvatar ? (
                                            <img
                                                src={freelancerAvatar}
                                                className="w-8 h-8 rounded-full object-cover border border-slate-200 dark:border-zinc-700 shadow-2xs shrink-0"
                                                alt={freelancerName}
                                            />
                                        ) : (
                                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-2xs">
                                                {freelancerName[0]?.toUpperCase() || 'F'}
                                            </div>
                                        )}
                                        <div className="min-w-0 text-left">
                                            <h4 className="text-xs font-bold text-slate-800 dark:text-zinc-200 truncate leading-tight">
                                                {freelancerName}
                                            </h4>
                                            <p className="text-[10px] text-slate-400 dark:text-zinc-500 font-medium truncate mt-0.5">
                                                {freelancerTitle}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0">
                                        <div className="flex items-center gap-1 bg-amber-50 dark:bg-amber-950/40 border border-amber-200/60 dark:border-amber-900/40 rounded-md px-1.5 py-0.5">
                                            <Star size={11} className="fill-amber-400 stroke-amber-400 text-amber-400" />
                                            <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300 leading-none">4.9</span>
                                        </div>
                                        <span className="text-[9px] bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200/60 dark:border-blue-900/40 rounded-full px-2 py-0.5 font-bold uppercase tracking-wider leading-none">
                                            Delivered · Ready
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Clean Escrow Release Breakdown Card */}
                            <div className="border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 rounded-2xl p-4 space-y-3.5">
                                <div className="flex justify-between items-center text-xs font-medium text-slate-500 dark:text-zinc-400">
                                    <span>Milestone Deliverable</span>
                                    <span className="font-bold text-slate-800 dark:text-zinc-200">{milestone?.title || "Full Project Scope"}</span>
                                </div>

                                <div className="h-px bg-slate-100 dark:bg-zinc-800 w-full" />

                                <div className="flex justify-between items-end gap-2">
                                    <div className="space-y-0.5 text-left">
                                        <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider block">
                                            Escrow Funds to Release
                                        </span>
                                        <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-zinc-50 tracking-tight leading-none">
                                            ₹{rawAmount.toLocaleString('en-IN')}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/60 dark:border-emerald-900/40 text-emerald-700 dark:text-emerald-300 rounded-lg px-2.5 py-1 shrink-0">
                                        <ShieldCheck size={13} className="text-emerald-600 dark:text-emerald-400" />
                                        <span className="text-[10px] font-bold">100% Escrow Protected</span>
                                    </div>
                                </div>
                            </div>

                            {/* IP Transfer & Legal Rights Box */}
                            <div className="p-3 rounded-xl bg-slate-50/70 dark:bg-zinc-950/40 border border-slate-200/60 dark:border-zinc-800 flex items-start gap-2.5 text-left">
                                <Scale size={16} className="text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                                <div>
                                    <h5 className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                                        Clause 4.1 • Full IP & Copyright Transfer
                                    </h5>
                                    <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                                        Upon release of this payment, all commercial copyright, codebase, and deliverables transfer exclusively to you.
                                    </p>
                                </div>
                            </div>

                            {/* Warning Section */}
                            <div className="bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900/50 rounded-xl p-3.5 flex gap-2.5 text-amber-800 dark:text-amber-300 text-left">
                                <Info size={16} className="shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
                                <p className="text-xs font-medium leading-relaxed">
                                    Once payment is released, funds are immediately disbursed to the freelancer. If any dispute arises later, it must be submitted through FreelanceHub Mediation.
                                </p>
                            </div>

                            {/* Confirmation Checkbox */}
                            <label className="flex items-start gap-3 cursor-pointer select-none py-1 group text-left">
                                <input 
                                    type="checkbox"
                                    checked={isAccepted}
                                    onChange={(e) => setIsAccepted(e.target.checked)}
                                    className="w-4 h-4 rounded border-slate-300 dark:border-zinc-700 text-emerald-600 focus:ring-emerald-500 cursor-pointer mt-0.5 shrink-0 transition-all"
                                    aria-label="Confirm authorization checkbox"
                                />
                                <span className="text-xs font-medium text-slate-600 dark:text-zinc-300 group-hover:text-slate-900 dark:group-hover:text-zinc-100 leading-normal transition-colors">
                                    I confirm that the deliverables have been reviewed, completed to my satisfaction, and I authorize the release of ₹{rawAmount.toLocaleString('en-IN')} escrow funds.
                                </span>
                            </label>
                        </div>

                        {/* Sticky Footer */}
                        <div className="px-5 sm:px-6 py-3.5 sm:py-4 border-t border-slate-100 dark:border-zinc-800 bg-slate-50/80 dark:bg-zinc-950/80 flex items-center justify-end gap-3 shrink-0">
                            <button 
                                type="button"
                                onClick={onClose}
                                disabled={isConfirming}
                                className="h-10 sm:h-11 px-5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 text-sm font-bold hover:bg-slate-100 dark:hover:bg-zinc-800 transition-all cursor-pointer disabled:opacity-50"
                            >
                                Cancel
                            </button>
                            <button 
                                type="button"
                                onClick={handleRelease}
                                disabled={isConfirming || !isAccepted || isSuccess}
                                className="h-10 sm:h-11 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-sm shadow-emerald-600/20 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
                            >
                                {isConfirming ? (
                                    <>
                                        <Loader2 size={16} className="animate-spin" />
                                        <span>Releasing...</span>
                                    </>
                                ) : isSuccess ? (
                                    <>
                                        <Check size={16} className="stroke-[3]" />
                                        <span>Released</span>
                                    </>
                                ) : (
                                    <>
                                        <ShieldCheck size={16} className="stroke-[2.5]" />
                                        <span>Approve & Release ₹{rawAmount.toLocaleString('en-IN')}</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
