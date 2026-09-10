"use client";

import React from "react";
import { motion } from "framer-motion";
import { ShieldCheck, MessageCircle } from "lucide-react";

interface Props {
    dispute: {
        reason: string;
        description: string;
        resolution?: string;
        status: string;
        raisedByRole: string;
        refundPercent?: number;
    };
    onClose: () => void;
}

const STATUS_MAP: Record<string, string> = {
    resolved_refund: "Full Refund to Client",
    resolved_release: "Funds released to Freelancer",
    resolved_partial: "Partial Refund & Release",
    closed: "Case Closed"
};

export default function DisputeResolutionModal({ dispute, onClose }: Props) {
    const isPartial = dispute.status === 'resolved_partial';

    return (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-6 bg-black/70 backdrop-blur-sm">
            <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 40 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="bg-white rounded-[40px] max-w-xl w-full shadow-2xl overflow-hidden relative"
            >
                {/* Header Decoration */}
                <div className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-b from-emerald-50 to-white" />
                
                <div className="relative pt-12 px-10 pb-10">
                    <div className="w-20 h-20 bg-emerald-500 text-white rounded-[32px] flex items-center justify-center mx-auto mb-6 shadow-xl shadow-emerald-500/20">
                        <ShieldCheck size={40} />
                    </div>

                    <div className="text-center mb-10">
                        <h2 className="text-2xl font-black text-[#0A1F44] tracking-tight uppercase tracking-widest">Dispute Resolved</h2>
                        <p className="text-[10px] font-black text-emerald-600 mt-1 uppercase tracking-[0.2em]">Our mediation team has reached a verdict</p>
                    </div>

                    <div className="space-y-6">
                        {/* Summary Card */}
                        <div className="bg-gray-50 rounded-3xl p-6 border border-gray-100 flex flex-col gap-4">
                            <div className="flex items-center justify-between">
                                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Final Resolution</span>
                                <span className="text-[10px] font-black text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-100">
                                    {STATUS_MAP[dispute.status] || dispute.status.replace(/_/g, ' ')}
                                </span>
                            </div>
                            {isPartial && dispute.refundPercent !== undefined && (
                                <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Refund Split</span>
                                    <div className="flex items-center gap-2">
                                        <div className="h-2 w-24 bg-gray-200 rounded-full overflow-hidden">
                                            <div className="h-full bg-emerald-500" style={{ width: `${dispute.refundPercent}%` }} />
                                        </div>
                                        <span className="text-[11px] font-bold text-[#0A1F44]">{dispute.refundPercent}% to Client</span>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Admin Description */}
                        <div>
                            <div className="flex items-center gap-2 mb-3">
                                <MessageCircle size={14} className="text-indigo-600" />
                                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Mediation Verdict</span>
                            </div>
                            <div className="bg-indigo-50/30 border border-indigo-100 rounded-2xl p-5">
                                <p className="text-sm font-medium text-gray-700 leading-relaxed italic">
                                    "{dispute.resolution || "No formal verdict statement provided."}"
                                </p>
                            </div>
                        </div>

                        {/* Case Info */}
                        <div className="grid grid-cols-2 gap-4">
                            <div className="p-4 rounded-2xl border border-gray-100">
                                <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest block mb-1">Issue Raised</span>
                                <span className="text-[11px] font-bold text-[#0A1F44] capitalize">{dispute.reason.replace(/_/g, ' ')}</span>
                            </div>
                            <div className="p-4 rounded-2xl border border-gray-100">
                                <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest block mb-1">Initiator</span>
                                <span className="text-[11px] font-bold text-[#0A1F44] capitalize">{dispute.raisedByRole}</span>
                            </div>
                        </div>
                    </div>

                    <button
                        onClick={onClose}
                        className="w-full mt-10 h-16 bg-[#0A1F44] text-white rounded-[24px] text-[11px] font-black uppercase tracking-[0.2em] shadow-xl hover:bg-indigo-600 transition-all flex items-center justify-center gap-2 active:scale-95 cursor-pointer"
                    >
                        Acknowledge & Continue
                    </button>
                    
                    <p className="text-center mt-4 text-[9px] font-bold text-gray-300 uppercase tracking-widest">
                        Case reference: DIS-{Math.random().toString(36).substring(7).toUpperCase()}
                    </p>
                </div>
            </motion.div>
        </div>
    );
}
