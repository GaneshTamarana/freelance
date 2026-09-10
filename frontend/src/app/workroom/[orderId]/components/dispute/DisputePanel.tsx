"use client";

import React from "react";
import Link from "next/link";
import { AlertTriangle, ShieldX, LifeBuoy } from "lucide-react";
import { motion } from "framer-motion";
import { useWorkroomStore } from "../../store/workroomStore";

interface Props {
    onOpenDispute?: () => void;
}

export default function DisputePanel({ onOpenDispute }: Props) {
    const { order } = useWorkroomStore();
    const raisedByMe = order?.dispute && order.dispute.raisedByRole === (order.isClient ? 'client' : 'freelancer');

    return (
        <motion.div 
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="rounded-2xl bg-gradient-to-br from-rose-50 via-rose-50/60 to-red-50/40 dark:from-rose-950/30 dark:via-rose-950/20 dark:to-zinc-900 p-4 border border-rose-200/80 dark:border-rose-900/50 flex flex-col gap-3.5 shadow-2xs relative overflow-hidden font-plus-jakarta"
        >
            {/* Header section with icon and status */}
            <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-rose-600 text-white shadow-sm flex items-center justify-center shrink-0">
                    <ShieldX size={18} />
                </div>
                <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs font-bold text-rose-950 dark:text-rose-100 uppercase tracking-wider">
                            Dispute in Progress
                        </h3>
                        <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse shrink-0" />
                    </div>
                    <p className="text-xs font-medium text-rose-700/90 dark:text-rose-300/90 mt-0.5 leading-relaxed">
                        Order paused. All funds are safely held in escrow until resolved.
                    </p>
                </div>
            </div>

            {/* Raised By Meta info */}
            {order?.dispute && (
                <div className="bg-white/80 dark:bg-zinc-900/80 backdrop-blur-xs p-2.5 rounded-xl border border-rose-100 dark:border-rose-900/40 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">Filed By</span>
                    <span className="px-2.5 py-0.5 rounded-md text-[10.5px] font-bold uppercase tracking-wider bg-rose-100/80 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/50">
                        {raisedByMe ? "You" : (order.dispute.raisedByRole === 'client' ? 'Client' : 'Freelancer')}
                    </span>
                </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col gap-2 pt-0.5">
                <button 
                    onClick={onOpenDispute}
                    className="w-full h-9.5 px-4 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99]"
                >
                    <AlertTriangle size={15} />
                    <span>View Dispute Thread</span>
                </button>
                
                <Link
                    href="/support"
                    className="w-full h-8.5 px-3 bg-white dark:bg-zinc-800 hover:bg-rose-50/50 dark:hover:bg-zinc-700 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-zinc-700 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                    <LifeBuoy size={14} />
                    <span>Get Support Help</span>
                </Link>
            </div>
        </motion.div>
    );
}
