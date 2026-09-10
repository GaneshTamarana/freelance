"use client";

import React, { useState } from "react";
import { 
    X, Sparkles, Loader2, DollarSign, Calendar, 
    Layers, ShieldCheck, ArrowRight, Briefcase, CheckCircle2
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import apiClient from "@/lib/api-client";
import { useSession } from "next-auth/react";

interface CreateCustomOfferModalProps {
    isOpen: boolean;
    onClose: () => void;
    conversationId: string;
    clientId: string;
    clientName: string;
    onOfferSent?: (msg: any) => void;
}

export default function CreateCustomOfferModal({
    isOpen,
    onClose,
    conversationId,
    clientId,
    clientName,
    onOfferSent
}: CreateCustomOfferModalProps) {
    const { data: session } = useSession();

    const [title, setTitle] = useState("");
    const [price, setPrice] = useState("");
    const [deliveryDays, setDeliveryDays] = useState("7");
    const [revisions, setRevisions] = useState("2");
    const [scope, setScope] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!title.trim()) {
            toast.error("Please provide a project or offer title.");
            return;
        }

        const numPrice = Number(price.trim());
        if (!numPrice || numPrice < 100) {
            toast.error("Please enter a valid negotiated amount (minimum ₹100).");
            return;
        }

        const numDays = Number(deliveryDays.trim());
        if (!numDays || numDays < 1) {
            toast.error("Please enter valid delivery days (minimum 1 day).");
            return;
        }

        if (!scope.trim()) {
            toast.error("Please specify the scope of work and deliverables.");
            return;
        }

        try {
            setIsSubmitting(true);

            const offerData = {
                title: title.trim(),
                price: numPrice,
                deliveryDays: numDays,
                revisions: Number(revisions.trim() || 2),
                scope: scope.trim(),
                freelancerId: (session?.user as any)?.id || (session?.user as any)?._id,
                clientId: clientId,
                status: "pending",
                createdAt: new Date().toISOString()
            };

            const content = `📋 [CUSTOM_OFFER] ${JSON.stringify(offerData)}`;

            const res = await apiClient.post("/messages", {
                conversationId,
                content,
                type: "text",
            });

            toast.success(`Custom offer of ₹${numPrice.toLocaleString('en-IN')} sent to ${clientName}!`);
            
            if (onOfferSent) {
                onOfferSent(res.data?.data || res.data);
            }

            // Reset form
            setTitle("");
            setPrice("");
            setDeliveryDays("7");
            setRevisions("2");
            setScope("");
            onClose();
        } catch (err: any) {
            console.error("Failed to send custom offer:", err);
            toast.error(err?.response?.data?.message || "Failed to send custom offer.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const labelClass = "text-xs font-bold text-slate-600 dark:text-zinc-400 uppercase tracking-wider block mb-1.5";
    const inputClass = "w-full h-10 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-900 placeholder:text-slate-400 outline-none transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:placeholder:text-zinc-500 dark:focus:ring-blue-950/40";

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
                    />

                    {/* Modal Card */}
                    <motion.div
                        initial={{ scale: 0.95, opacity: 0, y: 12 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.95, opacity: 0, y: 12 }}
                        transition={{ type: "spring", duration: 0.3 }}
                        onClick={(e) => e.stopPropagation()}
                        className="relative w-full max-w-lg flex flex-col bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl shadow-2xl z-10 overflow-hidden font-plus-jakarta"
                    >
                        {/* Header */}
                        <div className="p-5 sm:p-6 pb-4 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                                <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                                    <Sparkles size={20} />
                                </div>
                                <div>
                                    <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-50 tracking-tight">
                                        Send Custom Offer
                                    </h3>
                                    <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium">
                                        To client: <span className="font-semibold text-slate-700 dark:text-zinc-300">{clientName}</span>
                                    </p>
                                </div>
                            </div>

                            <button
                                onClick={onClose}
                                className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {/* Form Body */}
                        <form id="custom-offer-form" onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 overflow-y-auto max-h-[75vh]">
                            <div>
                                <label className={labelClass}>Contract / Project Title</label>
                                <input
                                    type="text"
                                    className={inputClass}
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    placeholder="e.g. Full-Stack Web Application Development"
                                    required
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div>
                                    <label className={labelClass}>Agreed Price (₹)</label>
                                    <div className="relative">
                                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                                            ₹
                                        </span>
                                        <input
                                            type="number"
                                            className={`${inputClass} pl-7 font-mono font-bold`}
                                            value={price}
                                            onChange={(e) => setPrice(e.target.value)}
                                            placeholder="22000"
                                            min="100"
                                            required
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className={labelClass}>Delivery (Days)</label>
                                    <input
                                        type="number"
                                        className={`${inputClass} font-mono`}
                                        value={deliveryDays}
                                        onChange={(e) => setDeliveryDays(e.target.value)}
                                        placeholder="10"
                                        min="1"
                                        required
                                    />
                                </div>

                                <div>
                                    <label className={labelClass}>Revisions</label>
                                    <input
                                        type="number"
                                        className={`${inputClass} font-mono`}
                                        value={revisions}
                                        onChange={(e) => setRevisions(e.target.value)}
                                        placeholder="2"
                                        min="0"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className={labelClass}>Scope of Work & Deliverables</label>
                                <textarea
                                    rows={4}
                                    className={`${inputClass} min-h-[96px] resize-none leading-relaxed`}
                                    value={scope}
                                    onChange={(e) => setScope(e.target.value)}
                                    placeholder="Detail exactly what deliverables are included for this agreed price..."
                                    required
                                />
                                <p className="text-[11px] text-slate-400 mt-1">
                                    This scope will be sealed in the client's contract agreement upon checkout.
                                </p>
                            </div>

                            <div className="bg-slate-50 dark:bg-zinc-950 border border-slate-200/80 dark:border-zinc-800 rounded-xl p-3 flex items-center gap-2.5 text-xs text-slate-500 dark:text-zinc-400">
                                <ShieldCheck size={18} className="text-blue-600 dark:text-blue-400 shrink-0" />
                                <span>The client will receive an interactive offer card to review and fund via Escrow checkout.</span>
                            </div>
                        </form>

                        {/* Footer */}
                        <div className="p-4 sm:p-5 border-t border-slate-100 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950 flex items-center justify-between gap-3">
                            <button
                                type="button"
                                onClick={onClose}
                                disabled={isSubmitting}
                                className="px-4 h-10 rounded-md border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs sm:text-sm font-bold text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                form="custom-offer-form"
                                disabled={isSubmitting}
                                className="px-5 h-10 rounded-md bg-blue-600 hover:bg-blue-700 text-xs sm:text-sm font-bold text-white shadow-sm flex items-center gap-2 transition-all cursor-pointer disabled:opacity-60"
                            >
                                {isSubmitting ? (
                                    <>
                                        <Loader2 size={16} className="animate-spin" />
                                        <span>Sending Offer...</span>
                                    </>
                                ) : (
                                    <>
                                        <span>Send Offer (₹{Number(price || 0).toLocaleString('en-IN')})</span>
                                        <ArrowRight size={15} />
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
