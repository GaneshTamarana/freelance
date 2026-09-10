"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, History } from "lucide-react";
import { useWorkroomStore } from "../../store/workroomStore";
import { freelanceApi } from "@/lib/freelance-api";

/** Derives the allowed revisions from packageType when the backend field is missing */
function getRevisionsAllowed(order: any): number {
    if (order?.revisionsAllowed != null) return order.revisionsAllowed;
    const pkg = (order?.packageType || '').toLowerCase();
    if (pkg === 'premium') return 999;   // Unlimited
    if (pkg === 'standard') return 3;
    return 1; // basic (default)
}

export default function RevisionRequestModal() {
    const { isReviewingRevision, setReviewingRevision, order } = useWorkroomStore();
    const [note, setNote] = useState("");
    const revisionsAllowed = getRevisionsAllowed(order);
    const revisionsUsed = order?.revisionsUsed || 0;
    const isUnlimited = revisionsAllowed >= 999;
    const revisionsRemaining = isUnlimited ? '∞' : `${revisionsAllowed - revisionsUsed - 1}`;

    const deliveredMilestone = order?.milestones.find(m => m.status === 'delivered');

    const handleRequest = async () => {
        if (!note.trim() || !order?._id) return;
        
        try {
            await freelanceApi.requestRevision(order._id, { reason: note });
            setReviewingRevision(false);
            setNote("");
        } catch (err) {
        }
    };

    return (
        <AnimatePresence>
            {isReviewingRevision && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto">
                    <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setReviewingRevision(false)}
                        className="fixed inset-0 bg-slate-900/60 dark:bg-black/80 backdrop-blur-sm transition-opacity"
                    />
                    
                    <motion.div 
                        initial={{ opacity: 0, scale: 0.95, y: 12 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 12 }}
                        className="relative w-full max-w-lg bg-white dark:bg-zinc-900 rounded-2xl sm:rounded-3xl shadow-2xl overflow-y-auto max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-3.5rem)] border border-slate-200/80 dark:border-zinc-800 font-plus-jakarta z-10 my-auto custom-scrollbar"
                    >
                        <div className="p-6 sm:p-8">
                            {/* Modal Header */}
                            <div className="flex items-center justify-between mb-6">
                                <div className="flex flex-col gap-1">
                                    <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight leading-none">Request Revision</h2>
                                    {deliveredMilestone?.title && (
                                        <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-md border border-rose-200/60 w-fit">
                                            {deliveredMilestone.title}
                                        </span>
                                    )}
                                </div>
                                <button 
                                    onClick={() => setReviewingRevision(false)}
                                    className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-800 transition-all active:scale-95 cursor-pointer"
                                >
                                    <X size={18} />
                                </button>
                            </div>

                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">REVISION DETAILS</label>
                                    <textarea 
                                        placeholder="Explain what changes are needed..."
                                        value={note}
                                        onChange={(e) => setNote(e.target.value)}
                                        className="w-full min-h-[125px] bg-slate-50 border border-slate-200 rounded-xl sm:rounded-2xl p-4 text-xs sm:text-sm font-medium text-slate-800 outline-none focus:border-indigo-500 focus:bg-white transition-all placeholder:text-slate-400 resize-none"
                                    />
                                </div>

                                <div className="flex items-center gap-3 p-3.5 bg-amber-50/80 rounded-xl border border-amber-200/70">
                                    <History size={18} className="text-amber-600 shrink-0" />
                                    <div className="flex flex-col">
                                        <p className="text-[11.5px] font-extrabold text-amber-900 uppercase tracking-tight leading-none">
                                            {isUnlimited
                                                ? 'Unlimited Revisions'
                                                : `Revision ${revisionsUsed + 1} of ${revisionsAllowed} allowed`
                                            }
                                        </p>
                                        <p className="text-[10px] font-bold text-amber-700 uppercase tracking-wider mt-0.5">
                                            {isUnlimited
                                                ? 'Priority Project Support'
                                                : `${revisionsRemaining} Remaining after this`
                                            }
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex items-center gap-3 mt-6">
                                <button 
                                    onClick={() => setReviewingRevision(false)}
                                    className="flex-1 h-11 sm:h-12 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button 
                                    onClick={handleRequest}
                                    disabled={!note.trim()}
                                    className={`flex-[1.6] h-11 sm:h-12 rounded-xl text-xs sm:text-sm font-extrabold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                                        !note.trim()
                                        ? 'bg-slate-100 text-slate-400 border border-slate-200/60 cursor-not-allowed shadow-none'
                                        : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-600/20 active:scale-98'
                                    }`}
                                >
                                    Submit Request
                                </button>
                            </div>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
