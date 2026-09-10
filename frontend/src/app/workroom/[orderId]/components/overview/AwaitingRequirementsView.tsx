"use client";

import React from "react";
import { UserSearch, HelpCircle, MessageSquare } from "lucide-react";
import { motion } from "framer-motion";

export default function AwaitingRequirementsView() {
    return (
        <motion.div 
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-amber-50/50 rounded-[40px] p-10 border border-amber-100/50 flex flex-col items-center text-center shadow-sm"
        >
            <div className="w-20 h-20 rounded-[32px] bg-amber-500 text-white shadow-[0_10px_40px_rgba(245,158,11,0.3)] flex items-center justify-center mb-10 border border-amber-400/50">
                <UserSearch size={40} strokeWidth={2.5} />
            </div>
            
            <div className="space-y-4 mb-10">
                <h3 className="text-3xl font-black text-[#0A1F44] tracking-tight uppercase tracking-widest leading-tight">Waiting on Requirements</h3>
                <p className="text-[13px] font-medium text-amber-600/80 leading-relaxed max-w-[280px]">
                    The client hasn't provided the necessary information yet. Use the chat to ask clarifying questions.
                </p>
            </div>

            <div className="w-full mb-10 px-2">
                <button 
                    className="w-full h-16 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-[24px] text-[12px] font-black uppercase tracking-[0.2em] shadow-xl shadow-amber-600/30 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-3 group cursor-pointer"
                >
                    <MessageSquare size={18} fill="currentColor" />
                    Message Client
                </button>
            </div>

            <div className="w-full p-6 bg-white/60 rounded-[28px] border border-amber-100/50 flex items-start gap-4 text-left">
                <div className="w-8 h-8 rounded-full bg-amber-50 text-amber-500 shrink-0 flex items-center justify-center shadow-sm">
                    <HelpCircle size={16} />
                </div>
                <p className="text-[10px] font-bold text-amber-700 leading-relaxed uppercase tracking-tight pt-0.5">
                    The project deadline will only start after requirements are submitted.
                </p>
            </div>
        </motion.div>
    );
}
