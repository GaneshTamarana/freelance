"use client";

import React from "react";
import { ListChecks, Info, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";

interface Props {
    onAction?: () => void;
}

export default function ClientRequirementsView({ onAction }: Props) {
    return (
        <motion.div 
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-indigo-50/50 rounded-[40px] p-10 border border-indigo-100/50 flex flex-col items-center text-center shadow-sm"
        >
            <div className="w-20 h-20 rounded-[32px] bg-indigo-600 text-white shadow-[0_10px_40px_rgba(79,70,229,0.3)] flex items-center justify-center mb-10 border border-indigo-400/50">
                <ListChecks size={40} strokeWidth={2.5} />
            </div>
            
            <div className="space-y-4 mb-10">
                <h3 className="text-3xl font-black text-[#0A1F44] tracking-tight uppercase tracking-widest">Requirements Missing</h3>
                <p className="text-[13px] font-medium text-indigo-400/80 leading-relaxed max-w-[280px]">
                    Your freelancer needs more details to begin working. Providing clear requirements helps ensure a smooth delivery.
                </p>
            </div>

            <div className="w-full mb-10 px-2">
                <button 
                    onClick={onAction}
                    className="w-full h-16 bg-gradient-to-r from-indigo-600 to-violet-600 text-white rounded-[24px] text-[12px] font-black uppercase tracking-[0.2em] shadow-xl shadow-indigo-600/30 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-3 group cursor-pointer"
                >
                    Submit Requirements
                    <ArrowRight size={18} fill="currentColor" className="group-hover:translate-x-1.5 transition-transform" />
                </button>
            </div>

            <div className="w-full p-6 bg-white/60 rounded-[28px] border border-indigo-100/50 flex items-start gap-4 text-left">
                <div className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-500 shrink-0 flex items-center justify-center shadow-sm">
                    <Info size={16} />
                </div>
                <p className="text-[10px] font-bold text-indigo-700 leading-relaxed uppercase tracking-tight pt-0.5">
                    The project clock starts only after the requirements are finalized.
                </p>
            </div>
        </motion.div>
    );
}
