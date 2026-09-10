"use client";

import React, { useState } from "react";
import { CheckCircle2, Video, Star, Loader2, ShieldCheck } from "lucide-react";
import { motion } from "framer-motion";
import { freelanceApi } from "@/lib/freelance-api";
import { useWorkroomStore } from "../../store/workroomStore";
import { toast } from "sonner";
import { format } from "date-fns";

interface Props {
    onStatusChange: () => void;
    onReview: () => void;
}

export default function SessionConfirmPanel({ onStatusChange, onReview }: Props) {
    const { order } = useWorkroomStore();
    const [loading, setLoading] = useState(false);
    const [confirmed, setConfirmed] = useState(false);

    if (!order) return null;

    const isClient = order.isClient;
    const sessionDetails = (order as any).sessionDetails;
    const scheduledAt = sessionDetails?.scheduledAt ? new Date(sessionDetails.scheduledAt) : null;

    const handleConfirm = async () => {
        setLoading(true);
        try {
            await freelanceApi.endSession(order._id!);
            setConfirmed(true);
            toast.success(isClient ? "Session confirmed! Payment will be released." : "Session marked complete!");
            onStatusChange();
        } catch (err: any) {
            toast.error(err.response?.data?.message || "Failed to confirm session.");
        } finally {
            setLoading(false);
        }
    };

    if (confirmed) {
        return (
            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-emerald-50 rounded-[32px] p-8 border border-emerald-100 flex flex-col items-center text-center gap-5"
            >
                <div className="w-16 h-16 rounded-[28px] bg-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-200">
                    <CheckCircle2 size={32} />
                </div>
                <div>
                    <h3 className="text-sm font-black text-[#0A1F44] uppercase tracking-widest mb-2">Session Complete!</h3>
                    <p className="text-[11px] font-medium text-emerald-700 leading-relaxed max-w-[260px]">
                        {isClient
                            ? "Payment has been released to your tutor. Thank you!"
                            : "The session has been confirmed and your payment will be processed."}
                    </p>
                </div>
                <button
                    onClick={onReview}
                    className="w-full h-12 bg-[#0A1F44] text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-[#081836] transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                    <Star size={14} />
                    Leave a Review
                </button>
            </motion.div>
        );
    }

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-[32px] p-8 border border-black/[0.03] shadow-xl shadow-black/5 flex flex-col gap-6"
        >
            {/* Header */}
            <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <Video size={20} />
                </div>
                <div>
                    <h3 className="text-sm font-black text-[#0A1F44] uppercase tracking-widest">Confirm Session</h3>
                    <p className="text-[10px] font-medium text-gray-400 mt-0.5">
                        {isClient ? "Did your session go well?" : "Was the session completed?"}
                    </p>
                </div>
            </div>

            {/* Session summary */}
            {scheduledAt && (
                <div className="bg-gray-55 rounded-2xl p-5 border border-gray-100 space-y-3">
                    <p className="text-[9px] font-bold text-gray-300 uppercase tracking-widest">Session Summary</p>
                    <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-gray-400 uppercase">Date</span>
                        <span className="text-[11px] font-black text-gray-800">{format(scheduledAt, "MMM dd, yyyy · hh:mm a")}</span>
                    </div>
                    {sessionDetails?.durationMinutes && (
                        <div className="flex items-center justify-between">
                            <span className="text-[10px] font-bold text-gray-400 uppercase">Duration</span>
                            <span className="text-[11px] font-black text-gray-800">{sessionDetails.durationMinutes} min</span>
                        </div>
                    )}
                    <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-gray-400 uppercase">Amount</span>
                        <span className="text-[11px] font-black text-emerald-600">{order.budget}</span>
                    </div>
                </div>
            )}

            {/* Context message */}
            <div className="flex items-start gap-3 p-4 bg-indigo-50/30 rounded-2xl border border-indigo-100/50">
                <ShieldCheck size={16} className="text-indigo-400 shrink-0 mt-0.5" />
                <p className="text-[10px] font-medium text-indigo-600 leading-relaxed">
                    {isClient
                        ? "By confirming, you release the payment from escrow to your tutor/consultant."
                        : "Once the client confirms, the escrowed funds will be credited to your wallet."}
                </p>
            </div>

            {/* Confirm button */}
            <button
                onClick={handleConfirm}
                disabled={loading}
                className="h-14 bg-emerald-500 text-white rounded-2xl text-[11px] font-black uppercase tracking-widest shadow-xl shadow-emerald-200 hover:bg-emerald-600 transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
                {loading ? (
                    <Loader2 size={16} className="animate-spin" />
                ) : (
                    <CheckCircle2 size={16} />
                )}
                {isClient ? "Confirm & Release Payment" : "Mark Session Complete"}
            </button>
        </motion.div>
    );
}
