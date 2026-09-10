"use client";

import React from "react";
import { CheckCircle2, Info, ExternalLink } from "lucide-react";
import { motion } from "framer-motion";
import { previewFile } from "@/lib/utils";

interface Props {
    deliveryUrl?: string;
    deliveryFiles?: { name: string; url: string; size: string; type: string }[];
    deliveryNote?: string;
    submittedAt?: string;
    onViewFiles?: () => void;
}

export default function AwaitingApprovalView({ deliveryUrl, deliveryFiles, deliveryNote, onViewFiles }: Props) {
    const handleViewFiles = () => {
        if (onViewFiles) {
            onViewFiles();
            return;
        }
        if (deliveryFiles && deliveryFiles.length > 0) {
            deliveryFiles.forEach(file => previewFile(file.url, file.name));
        } else if (deliveryUrl) {
            previewFile(deliveryUrl, "Final_Deliverables.zip");
        }
    };
    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-emerald-50 rounded-2xl p-5 border border-emerald-100 flex flex-col gap-4 relative overflow-hidden shadow-[0_4px_20px_rgba(16,185,129,0.02)]"
        >
            <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500 shadow-md shadow-emerald-500/10 flex items-center justify-center shrink-0 text-white">
                    <CheckCircle2 size={20} />
                </div>
                <div className="text-left">
                    <span className="text-[11px] font-bold text-emerald-800 block mb-0.5 leading-none">
                        Delivery Submitted
                    </span>
                    <p className="text-[11px] font-medium text-emerald-700 leading-tight">
                        Your work is currently under review by the client.
                    </p>
                </div>
            </div>

            <div className="w-full text-left p-3.5 bg-white rounded-xl border border-emerald-100/50">
                <span className="text-[10px] font-semibold text-slate-700 block mb-0.5">
                    Submitted Note
                </span>
                <p className="text-[11px] font-medium text-slate-650 leading-normal line-clamp-3">
                    {deliveryNote || "No note attached to this submission."}
                </p>
            </div>

            <button
                onClick={handleViewFiles}
                className="w-full h-11 bg-white border border-emerald-250 hover:border-emerald-350 text-emerald-700 rounded-xl text-[11px] font-bold hover:bg-emerald-50 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm"
            >
                <ExternalLink size={13} />
                View Sent Files
            </button>

            <div className="flex items-start gap-2.5 p-3 bg-white/40 rounded-xl border border-emerald-100/30 text-left">
                <Info size={14} className="text-emerald-500 shrink-0 mt-0.5" />
                <p className="text-[10.5px] font-medium text-emerald-800 leading-tight">
                    Order auto-completes in 3 days if client doesn't respond.
                </p>
            </div>
        </motion.div>
    );
}
