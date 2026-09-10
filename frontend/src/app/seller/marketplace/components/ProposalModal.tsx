"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, Clock, X, ArrowRight } from "lucide-react";

interface Milestone {
    title: string;
    amount: number;
    durationDays: number;
}

interface ProposalModalProps {
    isOpen: boolean;
    onClose: () => void;
    project: any;
    isEditProposal: boolean;
    isSubmitting: boolean;
    isSubmitted: boolean;
    bidAmount: string;
    setBidAmount: (v: string) => void;
    proposalText: string;
    setProposalText: (v: string) => void;
    proposalDuration: string;
    setProposalDuration: (v: string) => void;
    milestones: Milestone[];
    setMilestones: (v: Milestone[]) => void;
    onSubmit: () => void;
}

export function ProposalModal({
    isOpen,
    onClose,
    project,
    isEditProposal,
    isSubmitting,
    isSubmitted,
    bidAmount,
    setBidAmount,
    proposalText,
    setProposalText,
    proposalDuration,
    setProposalDuration,
    milestones,
    setMilestones,
    onSubmit,
}: ProposalModalProps) {
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    if (!mounted) return null;

    const modalContent = (
        <AnimatePresence>
            {isOpen && project && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 lg:p-6">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="absolute inset-0 bg-black/40 backdrop-blur-md"
                    />
                    <motion.div
                        initial={{ opacity: 0, y: 100 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 100 }}
                        transition={{ duration: 0.3, ease: "easeOut" }}
                        className="relative w-full max-w-xl bg-white rounded-md shadow-2xl overflow-hidden"
                    >
                        {isSubmitted ? (
                            <div className="flex flex-col items-center justify-center py-20 px-12 text-center">
                                <div className="w-20 h-20 rounded-full bg-emerald-50 flex items-center justify-center mb-6">
                                    <CheckCircle2 size={40} className="text-emerald-500" />
                                </div>
                                <h3 className="text-2xl font-black text-[#0A0A0A] mb-3">
                                    {isEditProposal ? "Proposal Updated!" : "Proposal Submitted!"}
                                </h3>
                                <p className="text-sm text-gray-400">Your proposal has been sent to the client.</p>
                            </div>
                        ) : (
                            <>
                                <div className="px-5 lg:px-12 pt-7 border-b border-gray-100">
                                    <div className="flex justify-between items-start mb-6">
                                        <div>
                                            <h3 className="text-2xl font-black text-gray-900 tracking-tight mb-2">
                                                {isEditProposal ? "Edit Your Proposal" : "Submit a Proposal"}
                                            </h3>
                                            <p className="text-sm font-semibold text-gray-500">For: <span className="text-indigo-700">{project.title}</span></p>
                                        </div>
                                        <button onClick={onClose} className="w-6 h-6 rounded-full bg-gray-50 flex items-center justify-center text-gray-400 hover:text-gray-900 transition-colors hover:bg-red-50 hover:text-red-500 cursor-pointer">
                                            <X size={16} />
                                        </button>
                                    </div>
                                </div>

                                <div className="px-8 lg:px-12 py-4 max-h-[60vh] overflow-y-auto">
                                    <div className="flex flex-col gap-8">
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            {/* Your Bid Amount */}
                                            <div className="flex flex-col gap-2">
                                                <label className="font-plus-jakarta text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                                                    Your Bid Amount
                                                </label>

                                                <div className="relative">
                                                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-plus-jakarta text-sm font-bold text-blue-700">
                                                        ₹
                                                    </span>

                                                    <input
                                                        type="number"
                                                        min={1}
                                                        value={bidAmount}
                                                        onChange={(e) => setBidAmount(e.target.value)}
                                                        onBlur={(e) => {
                                                            const val = Math.max(
                                                                1,
                                                                Math.floor(Number(e.target.value) || 1)
                                                            );
                                                            setBidAmount(String(val));
                                                        }}
                                                        className="w-full h-10 border border-gray-200 focus:border-indigo-500/30 focus:bg-white rounded-md pl-8 pr-3 text-sm font-bold text-slate-900 outline-none transition-all"
                                                        placeholder="Amount"
                                                    />
                                                </div>
                                            </div>

                                            {/* Estimated Delivery */}
                                            <div className="flex flex-col gap-2">
                                                <label className="font-plus-jakarta text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                                                    Estimated Delivery (Days)
                                                </label>

                                                <div className="relative">
                                                    <Clock
                                                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-red-400"
                                                        size={16}
                                                    />

                                                    <input
                                                        type="number"
                                                        min={1}
                                                        value={proposalDuration}
                                                        onChange={(e) => setProposalDuration(e.target.value)}
                                                        onBlur={(e) => {
                                                            const val = Math.max(
                                                                1,
                                                                Math.floor(Number(e.target.value) || 1)
                                                            );
                                                            setProposalDuration(String(val));
                                                        }}
                                                        className="w-full h-10 border border-gray-200 focus:border-indigo-500/30 focus:bg-white rounded-md pl-10 pr-3 text-sm font-bold text-slate-900 outline-none transition-all"
                                                        placeholder="e.g. 7"
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex flex-col gap-2">
                                            <label className="font-plus-jakarta text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">Cover Letter</label>
                                            <textarea
                                                value={proposalText}
                                                onChange={(e) => setProposalText(e.target.value)}
                                                rows={6}
                                                className="w-full border border-gray-200 focus:border-indigo-500/30 focus:bg-white rounded-md px-6 py-3 text-sm font-medium transition-all outline-none resize-none leading-relaxed"
                                                placeholder="Introduce yourself and explain why you're the best fit..."
                                            />
                                        </div>

                                        {/* Milestones */}
                                        <div className="space-y-6 pt-6 border-t border-gray-100">
                                            <div className="flex items-center justify-between">
                                                <h4 className="font-plus-jakarta text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">Project Milestones</h4>
                                                <button
                                                    onClick={() => setMilestones([...milestones, { title: "", amount: 1, durationDays: 1 }])}
                                                    className="font-plus-jakarta text-[10px] sm:text-xs font-bold uppercase tracking-wider text-indigo-600 hover:text-indigo-700"
                                                >
                                                    + &nbsp; Add Milestone
                                                </button>
                                            </div>
                                            <div className="space-y-4">
                                                {milestones.map((m, idx) => (
                                                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_120px_120px_40px] gap-3 sm:gap-4 items-end p-3 sm:p-2 rounded-md border border-gray-200">
                                                        <div className="space-y-2">
                                                            <label className="text-[10px] font-semibold uppercase text-gray-400 ml-1">Title</label>
                                                            <input
                                                                type="text"
                                                                value={m.title}
                                                                onChange={(e) => {
                                                                    const c = [...milestones];
                                                                    c[idx].title = e.target.value;
                                                                    setMilestones(c);
                                                                }}
                                                                placeholder="e.g. Initial Draft"
                                                                className="w-full bg-white border border-gray-100 p-3 rounded-sm text-xs font-bold font-plus-jakarta"
                                                            />
                                                        </div>
                                                        <div className="space-y-2">
                                                            <label className="text-[10px] font-semibold uppercase text-gray-400 ml-1">Amount (₹)</label>
                                                            <input
                                                                type="number"
                                                                value={m.amount === 0 ? '' : m.amount}
                                                                onChange={(e) => {
                                                                    const c = [...milestones];
                                                                    c[idx].amount = Number(e.target.value);
                                                                    setMilestones(c);
                                                                }}
                                                                onBlur={(e) => {
                                                                    const val = Math.max(1, Math.floor(Number(e.target.value) || 1));
                                                                    const c = [...milestones];
                                                                    c[idx].amount = val;
                                                                    setMilestones(c);
                                                                }}
                                                                className="w-full bg-white border border-gray-100 p-3 rounded-sm text-xs font-bold"
                                                            />
                                                        </div>
                                                        <div className="space-y-2">
                                                            <label className="text-[10px] font-semibold uppercase text-gray-400 ml-1">Days</label>
                                                            <input
                                                                type="number"
                                                                min={1}
                                                                value={m.durationDays === 0 ? '' : m.durationDays}
                                                                onChange={(e) => {
                                                                    const c = [...milestones];
                                                                    c[idx].durationDays = Number(e.target.value);
                                                                    setMilestones(c);
                                                                }}
                                                                onBlur={(e) => {
                                                                    const val = Math.max(1, Math.floor(Number(e.target.value) || 1));
                                                                    const c = [...milestones];
                                                                    c[idx].durationDays = val;
                                                                    setMilestones(c);
                                                                }}
                                                                placeholder="e.g. 2"
                                                                className="w-full bg-white border border-gray-100 p-3 rounded-sm text-xs font-bold"
                                                            />
                                                        </div>
                                                        <button
                                                            onClick={() => setMilestones(milestones.filter((_, i) => i !== idx))}
                                                            className="h-10 w-10 flex items-center justify-center justify-self-end sm:justify-self-auto rounded-md text-gray-300 hover:text-rose-500 transition-colors"
                                                        >
                                                            <X size={16} />
                                                        </button>
                                                    </div>
                                                ))}
                                                {milestones.length > 0 && (
                                                    <div className="flex justify-between items-center px-4 py-3 bg-indigo-50/50 rounded-sm border border-indigo-100/50">
                                                        <span className="text-[10px] font-black uppercase text-indigo-500">Total Milestone Amount</span>
                                                        <span className={`text-sm font-black ${milestones.reduce((a, m) => a + Number(m.amount), 0) !== Number(bidAmount) && milestones.length > 0 ? 'text-rose-500' : 'text-indigo-600'}`}>
                                                            ₹&nbsp; {milestones.reduce((acc, m) => acc + Number(m.amount), 0).toLocaleString()}
                                                            {milestones.reduce((a, m) => a + Number(m.amount), 0) !== Number(bidAmount) && (
                                                                <span className="text-sm ml-2 text-rose-400">≠ &nbsp; bid amount</span>
                                                            )}
                                                        </span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="p-8 lg:px-12 bg-gray-50/50 border-t border-gray-100 flex items-center justify-between">
                                    <button onClick={onClose} className="font-plus-jakarta text-[12px] sm:text-xs font-bold uppercase tracking-wider text-red-500 hover:text-red-600 transition-colors">Cancel</button>
                                    <button
                                        onClick={onSubmit}
                                        disabled={
                                            proposalText.trim() === "" ||
                                            Number(bidAmount) < 1 ||
                                            Number(proposalDuration) < 1 ||
                                            (milestones.length > 0 && milestones.reduce((acc, m) => acc + Number(m.amount), 0) !== Number(bidAmount)) ||
                                            (milestones.length > 0 && !milestones.every(m => m.title.trim() !== "" && Number(m.amount) >= 1 && Number(m.durationDays) >= 1)) ||
                                            isSubmitting
                                        }
                                        className="px-8 py-3.5 bg-[#2563EB] text-white font-plus-jakarta rounded-md text-[12px] font-bold uppercase tracking-wider shadow-2xl shadow-indigo-500/10 hover:bg-indigo-600 hover:shadow-indigo-500/40 transition-all flex items-center justify-center gap-2 group disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {isSubmitting ? (
                                            <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                                        ) : (
                                            <>{isEditProposal ? 'Update' : 'Submit'} </>
                                        )}
                                    </button>
                                </div>
                            </>
                        )}
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );

    return createPortal(modalContent, document.body);
}
