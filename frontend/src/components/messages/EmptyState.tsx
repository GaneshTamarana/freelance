'use client';

import { motion } from "framer-motion";
import { MessageSquare, Send, Sparkles } from "lucide-react";

const EmptyState = ({ onSendMessage }: { onSendMessage?: () => void }) => {
    return (
        <div className="flex flex-col items-center justify-center h-full w-full bg-transparent px-4 relative overflow-hidden">
            {/* Inherits blobs from DashboardLayout */}

            <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                className="relative z-10 flex flex-col items-center w-full max-w-sm p-12 bg-white/40 dark:bg-white/5 backdrop-blur-xl rounded-[40px] border border-white/40 dark:border-white/10 shadow-2xl shadow-indigo-500/5 dark:shadow-none transition-all duration-500"
            >


                {/* Typography hierarchy */}
                <div className="text-center mb-8 space-y-3">
                    <h3 className="text-[28px] font-bold text-slate-900 dark:text-white tracking-tight">
                        Your messages
                    </h3>
                    <p className="text-[15px] text-slate-500 dark:text-slate-400 leading-relaxed font-medium">
                        Send a message to start a chat and connect with others.
                    </p>
                </div>

                {/* Enhanced CTA Button */}
                <motion.button
                    whileHover={{ scale: 1.02, y: -2 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={onSendMessage}
                    className="relative group overflow-hidden bg-linear-to-r from-[#0066FF] to-[#E056FD] hover:brightness-110 text-white font-bold text-[15px] py-4 px-10 rounded-2xl shadow-lg shadow-blue-500/20 transition-all cursor-pointer flex items-center justify-center gap-2 w-full"
                >
                    <span className="relative z-10 flex items-center gap-2">
                        Send message
                        <Send size={18} strokeWidth={2.5} className="ml-1 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform duration-300" />
                    </span>
                    {/* Overlay effect on hover */}
                    <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                </motion.button>
            </motion.div>
        </div>
    );
};

export default EmptyState;
