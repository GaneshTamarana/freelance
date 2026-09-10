"use client";

import React from "react";
import { Clock, ShieldCheck } from "lucide-react";
import { motion } from "framer-motion";
import { format } from "date-fns";

interface Props {
    deadline?: string;
}

export default function AwaitingSubmissionView({ deadline }: Props) {
    const deadlineDate = deadline ? new Date(deadline) : null;
    
    return (
        <motion.div 
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex flex-col items-center text-center gap-4 relative overflow-hidden"
        >
            <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-100 shadow-2xs shrink-0">
                <Clock size={22} />
            </div>
            
            <div className="space-y-1">
                <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">Awaiting Submission</h3>
                <p className="text-[11.5px] font-medium text-slate-500 leading-relaxed">
                    The freelancer is currently working on your deliverables. You'll be notified as soon as they submit.
                </p>
            </div>

            {deadlineDate && (
                <div className="w-full bg-slate-50 rounded-xl p-3 border border-slate-200/60">
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1">PROJECT DEADLINE</span>
                    <span className="text-sm font-black text-slate-900 tracking-tight">
                        {format(deadlineDate, 'MMM dd, yyyy (hh:mm a)')}
                    </span>
                </div>
            )}

            <div className="w-full p-3 bg-indigo-50/70 rounded-xl border border-indigo-100 flex items-start gap-2.5 text-left">
                <ShieldCheck size={16} className="text-indigo-600 shrink-0 mt-0.5" />
                <div className="text-[10.5px]">
                    <p className="font-bold text-indigo-900 leading-snug">
                        Secured Escrow
                    </p>
                    <p className="font-medium text-indigo-700/90 leading-tight mt-0.5">
                        Funds are held safely and only released upon your final approval.
                    </p>
                </div>
            </div>
        </motion.div>
    );
}
