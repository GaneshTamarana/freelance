"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import {
    X, AlertTriangle, Shield, Send, Clock,
    CheckCircle2, MessageSquare, FileWarning
} from "lucide-react";
import { freelanceApi } from "@/lib/freelance-api";
import { toast } from "sonner";

const DISPUTE_REASONS = [
    { value: "quality_issue", label: "Quality Issue", desc: "Delivered work does not meet agreed standards" },
    { value: "deadline_missed", label: "Deadline Missed", desc: "Work was not delivered on time" },
    { value: "non_delivery", label: "Non-Delivery", desc: "No work has been delivered at all" },
    { value: "scope_dispute", label: "Scope Dispute", desc: "Disagreement on what was agreed" },
    { value: "communication_breakdown", label: "Communication Breakdown", desc: "No response or uncooperative behavior" },
    { value: "other", label: "Other", desc: "A different issue not listed above" },
];

const STATUS_CONFIG: Record<string, { badge: string; label: string; icon: React.ReactNode }> = {
    open: { badge: "bg-rose-50 text-rose-600 border-rose-100", label: "Open", icon: <AlertTriangle size={14} /> },
    under_review: { badge: "bg-amber-50 text-amber-600 border-amber-100", label: "Under Review", icon: <Clock size={14} /> },
    resolved_refund: { badge: "bg-emerald-50 text-emerald-600 border-emerald-100", label: "Resolved — Refund", icon: <CheckCircle2 size={14} /> },
    resolved_release: { badge: "bg-emerald-50 text-emerald-600 border-emerald-100", label: "Resolved — Released", icon: <CheckCircle2 size={14} /> },
    resolved_partial: { badge: "bg-blue-50 text-blue-600 border-blue-100", label: "Partial Resolution", icon: <Shield size={14} /> },
    closed: { badge: "bg-gray-50 text-gray-500 border-gray-100", label: "Closed", icon: <CheckCircle2 size={14} /> },
};

interface DisputeModalProps {
    orderId: string;          // MongoDB _id of the order
    orderDisplayId: string;   // Human-readable ORD-XXXXXXX
    onClose: () => void;
}

export default function DisputeModal({ orderId, orderDisplayId, onClose }: DisputeModalProps) {
    const [step, setStep] = useState<'check' | 'raise' | 'view'>('check');
    const [dispute, setDispute] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Raise form
    const [selectedReason, setSelectedReason] = useState("");
    const [description, setDescription] = useState("");

    // Thread message
    const [newMessage, setNewMessage] = useState("");
    const [sendingMessage, setSendingMessage] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (step === 'view' && dispute?.thread?.length) {
            messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
        }
    }, [step, dispute?.thread?.length]);

    useEffect(() => {
        const check = async () => {
            try {
                const existing = await freelanceApi.getDisputeForOrder(orderId);
                if (existing) {
                    setDispute(existing);
                    setStep('view');
                } else {
                    setStep('raise');
                }
            } catch {
                setStep('raise');
            } finally {
                setLoading(false);
            }
        };
        check();
    }, [orderId]);

    const handleRaise = async () => {
        if (!selectedReason || !description.trim()) return;
        setSubmitting(true);
        try {
            const d = await freelanceApi.raiseDispute({ orderId, reason: selectedReason, description });
            setDispute(d);
            setStep('view');
        } catch (err: any) {
            toast.error(err?.response?.data?.message || "Failed to file dispute. Please try again.");
        } finally {
            setSubmitting(false);
        }
    };

    const handleSendMessage = async () => {
        if (!newMessage.trim() || !dispute?._id) return;
        setSendingMessage(true);
        try {
            const updated = await freelanceApi.addDisputeMessage(dispute._id, newMessage);
            setDispute(updated);
            setNewMessage("");
        } catch (err: any) {
            toast.error(err?.response?.data?.message || "Failed to send message.");
        } finally {
            setSendingMessage(false);
        }
    };

    const statusCfg = dispute ? STATUS_CONFIG[dispute.status] || STATUS_CONFIG.open : null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm font-plus-jakarta">
            <motion.div
                initial={{ opacity: 0, scale: 0.97, y: 30 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97 }}
                className="bg-white dark:bg-zinc-950 rounded-md w-full max-w-xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden"
            >
                {/* Header */}
                <div className="px-6 py-5 border-b border-slate-200/80 dark:border-zinc-800 flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-rose-50 dark:bg-rose-950/30 rounded-md flex items-center justify-center text-rose-500 dark:text-rose-400 border border-rose-100 dark:border-rose-900/50">
                            <FileWarning size={20} />
                        </div>
                        <div>
                            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-zinc-50 tracking-tight">
                                {step === 'view' ? 'Active Dispute' : 'Raise a Dispute'}
                            </h2>
                            <p className="font-mono tabular-nums text-xs font-bold text-slate-500 dark:text-zinc-400 mt-1">
                                Order: {orderDisplayId}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        {statusCfg && (
                            <span className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-bold uppercase tracking-wider border ${statusCfg.badge}`}>
                                {statusCfg.icon} {statusCfg.label}
                            </span>
                        )}
                        <button
                            onClick={onClose}
                            className="p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors text-slate-700 dark:text-zinc-300 cursor-pointer"
                        >
                            <X size={18} />
                        </button>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto" data-lenis-prevent>
                    {loading ? (
                        <div className="flex items-center justify-center py-32">
                            <div className="w-10 h-10 border-4 border-rose-100 border-t-rose-500 rounded-full animate-spin" />
                        </div>
                    ) : step === 'raise' ? (
                        /* ─── RAISE FORM ─── */
                        <div className="p-6 sm:p-8 space-y-6">
                            {/* Info Banner */}
                            <div className="flex gap-4 p-4 bg-amber-50 dark:bg-amber-950/30 rounded-md border border-amber-200/60 dark:border-amber-900/50">
                                <Shield size={20} className="text-amber-600 dark:text-amber-500 shrink-0 mt-0.5" />
                                <div>
                                    <p className="text-sm font-bold text-amber-900 dark:text-amber-100 mb-1">Platform Protection Active</p>
                                    <p className="text-xs sm:text-[13px] font-medium text-amber-700 dark:text-amber-400/90 leading-relaxed">
                                        Raising a dispute pauses the order and notifies our team. We aim to mediate within 48 hours. Both parties can communicate through the dispute thread.
                                    </p>
                                </div>
                            </div>

                            {/* Reason Selection */}
                            <div>
                                <label className="block text-xs font-bold text-slate-900 dark:text-zinc-100 mb-3">
                                    Reason for Dispute
                                </label>
                                <div className="grid grid-cols-1 gap-2.5">
                                    {DISPUTE_REASONS.map(r => (
                                        <button
                                            key={r.value}
                                            onClick={() => setSelectedReason(r.value)}
                                            className={`flex items-center justify-between p-3.5 rounded-md border text-left transition-all cursor-pointer ${
                                                selectedReason === r.value
                                                    ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300'
                                                    : 'bg-white dark:bg-zinc-950 border-slate-200/80 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700 text-slate-700 dark:text-zinc-300'
                                            }`}
                                        >
                                            <div>
                                                <p className={`text-sm font-bold ${selectedReason === r.value ? 'text-rose-700 dark:text-rose-400' : 'text-slate-900 dark:text-zinc-100'}`}>
                                                    {r.label}
                                                </p>
                                                <p className="text-xs font-medium mt-0.5 opacity-70 text-slate-500 dark:text-zinc-400">{r.desc}</p>
                                            </div>
                                            {selectedReason === r.value && (
                                                <CheckCircle2 size={18} className="text-rose-500 dark:text-rose-400 shrink-0" />
                                            )}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Description */}
                            <div>
                                <label className="block text-xs font-bold text-slate-900 dark:text-zinc-100 mb-2">
                                    Describe the Issue
                                </label>
                                <textarea
                                    value={description}
                                    onChange={e => setDescription(e.target.value)}
                                    placeholder="Provide a clear description of the issue, what was agreed, and how the other party failed to meet expectations..."
                                    rows={5}
                                    maxLength={2000}
                                    className="w-full bg-white dark:bg-zinc-950 border border-slate-200/80 dark:border-zinc-800 p-3 sm:p-4 rounded-md text-xs sm:text-sm font-medium text-slate-800 dark:text-zinc-100 focus:outline-none focus:border-rose-500/80 focus:ring-2 focus:ring-rose-500/10 transition-all placeholder-slate-400 shadow-2xs resize-none leading-relaxed"
                                />
                                <p className="text-right font-mono tabular-nums text-xs font-bold text-slate-500 dark:text-zinc-400 mt-1.5">{description.length}/2000</p>
                            </div>
                        </div>
                    ) : (
                        /* ─── VIEW/THREAD ─── */
                        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
                            {/* Scrollable Thread Content */}
                            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6" data-lenis-prevent>
                                {/* Dispute Summary */}
                                <div className="p-4 bg-slate-50 dark:bg-zinc-900 rounded-md border border-slate-200/80 dark:border-zinc-800">
                                    <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider mb-0.5">Reason</p>
                                    <p className="text-sm font-bold text-slate-900 dark:text-zinc-100 capitalize mb-3">
                                        {dispute?.reason?.replace(/_/g, ' ')}
                                    </p>
                                    <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider mb-0.5">Filed By</p>
                                    <p className="text-xs font-bold text-slate-700 dark:text-zinc-300 capitalize">{dispute?.raisedByRole}</p>
                                </div>

                                {/* Thread */}
                                <div>
                                    <p className="text-xs font-bold text-slate-900 dark:text-zinc-100 mb-3 flex items-center gap-2">
                                        <MessageSquare size={15} className="text-slate-500" /> Dispute Thread
                                    </p>
                                    <div className="space-y-3.5">
                                        {dispute?.thread?.map((msg: any, i: number) => (
                                            <div
                                                key={i}
                                                className={`flex gap-2.5 ${msg.role === 'client' ? 'flex-row-reverse' : ''}`}
                                            >
                                                <div className={`w-7 h-7 rounded-md shrink-0 flex items-center justify-center text-xs font-bold uppercase ${
                                                    msg.role === 'admin' ? 'bg-indigo-600 text-white' :
                                                    msg.role === 'client' ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-400 border border-blue-200/60 dark:border-blue-800/50' :
                                                    'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 border border-slate-200/80 dark:border-zinc-700'
                                                }`}>
                                                    {msg.role === 'admin' ? '★' : msg.role[0].toUpperCase()}
                                                </div>
                                                <div className={`max-w-[85%] min-w-0 px-3.5 py-2.5 rounded-md border ${
                                                    msg.role === 'client' ? 'bg-blue-50/50 dark:bg-blue-950/20 text-blue-900 dark:text-blue-100 border-blue-100 dark:border-blue-900/30' :
                                                    msg.role === 'admin' ? 'bg-indigo-50/50 dark:bg-indigo-950/20 text-indigo-900 dark:text-indigo-100 border-indigo-100 dark:border-indigo-900/30' :
                                                    'bg-slate-50 dark:bg-zinc-900 text-slate-800 dark:text-zinc-200 border-slate-200/80 dark:border-zinc-800'
                                                }`}>
                                                    <p className="text-[10px] font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider mb-0.5">{msg.role}</p>
                                                    <p className="text-xs sm:text-sm font-medium leading-relaxed whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{msg.text}</p>
                                                    <p className="font-mono tabular-nums text-[10px] font-bold text-slate-400 dark:text-zinc-500 text-right mt-1">
                                                        {new Date(msg.timestamp).toLocaleString()}
                                                    </p>
                                                </div>
                                            </div>
                                        ))}
                                        <div ref={messagesEndRef} />
                                    </div>
                                </div>
                            </div>

                            {/* Fixed Chat Input Footer */}
                            {!['resolved_refund', 'resolved_release', 'resolved_partial', 'closed'].includes(dispute?.status) && (
                                <div className="p-3.5 sm:p-4 border-t border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-950 shrink-0 flex gap-2">
                                    <input
                                        value={newMessage}
                                        onChange={e => setNewMessage(e.target.value)}
                                        onKeyDown={e => e.key === 'Enter' && handleSendMessage()}
                                        placeholder="Add to the dispute thread..."
                                        className="flex-1 h-10 bg-slate-50 dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 px-3.5 rounded-md text-xs sm:text-sm font-medium focus:outline-none focus:border-blue-500/80 focus:ring-2 focus:ring-blue-500/10 transition-all placeholder-slate-400 shadow-2xs"
                                    />
                                    <button
                                        onClick={handleSendMessage}
                                        disabled={!newMessage.trim() || sendingMessage}
                                        className="h-10 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-md flex items-center justify-center transition-colors disabled:opacity-50 cursor-pointer font-bold shadow-xs shrink-0"
                                    >
                                        {sendingMessage ? (
                                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                        ) : (
                                            <Send size={16} />
                                        )}
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Footer */}
                {step === 'raise' && (
                    <div className="px-6 py-4 border-t border-slate-200/80 dark:border-zinc-800 flex justify-end gap-3 shrink-0 bg-slate-50/50 dark:bg-zinc-900/50">
                        <button
                            onClick={onClose}
                            className="px-4 py-2 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300 border border-slate-200/80 dark:border-zinc-800 text-xs sm:text-sm font-bold rounded-md transition-all shadow-2xs cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleRaise}
                            disabled={!selectedReason || !description.trim() || submitting}
                            className="px-6 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-bold rounded-md transition-all shadow-xs disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                        >
                            {submitting ? (
                                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            ) : (
                                <AlertTriangle size={16} />
                            )}
                            {submitting ? 'Filing Dispute...' : 'File Dispute'}
                        </button>
                    </div>
                )}
            </motion.div>
        </div>
    );
}
