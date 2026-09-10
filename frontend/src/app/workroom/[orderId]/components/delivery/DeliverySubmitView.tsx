"use client";

import React from "react";
import { useWorkroomStore } from "../../store/workroomStore";
import { ArrowRight, Clock, Package, Calendar, ShieldCheck, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import { format } from "date-fns";

/** Derives the allowed revisions from packageType when the backend field is missing */
function getRevisionsAllowed(order: any): number {
    if (order?.revisionsAllowed != null) return order.revisionsAllowed;
    const pkg = (order?.packageType || '').toLowerCase();
    if (pkg === 'premium') return 999;   // Unlimited
    if (pkg === 'standard') return 3;
    return 1; // basic (default)
}

export default function DeliverySubmitView() {
    const { order, setSubmittingDelivery } = useWorkroomStore();
    const revisionsAllowed = getRevisionsAllowed(order);
    const revisionsUsed = order?.revisionsUsed || 0;
    const isUnlimited = revisionsAllowed >= 999;
    const activeMilestone = order?.milestones.find(m => m.status === 'in-progress');

    if (!activeMilestone) {
        return (
            <div className="bg-slate-50 dark:bg-zinc-900/50 rounded-2xl p-6 border border-slate-200/80 dark:border-zinc-800 flex flex-col items-center text-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-white dark:bg-zinc-800 border border-slate-100 dark:border-zinc-700 shadow-sm flex items-center justify-center text-slate-400">
                    <Clock size={22} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-800 dark:text-zinc-100">No Active Milestone</h3>
                  <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">Wait for the client to activate or fund the next milestone to proceed.</p>
                </div>
            </div>
        );
    }

    const milestoneAmountFormatted = typeof (activeMilestone.amount as any) === 'number' 
        ? `₹${Number(activeMilestone.amount).toLocaleString()}` 
        : activeMilestone.amount;

    return (
        <motion.div 
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-slate-50/80 dark:bg-zinc-800/40 rounded-xl p-4 border border-slate-200/60 dark:border-zinc-750 flex flex-col gap-3.5 relative overflow-hidden font-plus-jakarta"
        >
            <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">Active Milestone</span>
                <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full border border-emerald-100 dark:border-emerald-900/50">
                    In Progress
                </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
                <div className="bg-indigo-50/60 dark:bg-indigo-950/30 rounded-xl p-3 flex items-center gap-2.5 border border-indigo-100/60 dark:border-indigo-900/40 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-white dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 shadow-2xs">
                        <Package size={16} />
                    </div>
                    <div className="min-w-0">
                        <p className="text-[9px] font-semibold text-indigo-400 uppercase tracking-wider leading-none">Deliverable</p>
                        <p className="text-xs font-bold text-indigo-700 dark:text-indigo-300 truncate mt-1">Milestone</p>
                    </div>
                </div>
                <div className="bg-amber-50/60 dark:bg-amber-950/30 rounded-xl p-3 flex flex-col justify-center border border-amber-100/60 dark:border-amber-900/40 min-w-0">
                    <p className="text-[9px] font-semibold text-amber-500 uppercase tracking-wider leading-none">Revisions</p>
                    <p className="text-xs font-bold text-amber-700 dark:text-amber-300 mt-1 truncate">
                        {isUnlimited
                            ? `${revisionsUsed} Used (Unlimited)`
                            : `${revisionsUsed} of ${revisionsAllowed} Used`
                        }
                    </p>
                </div>
            </div>

            <div className="space-y-2">
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-zinc-50 tracking-tight leading-snug">
                    {activeMilestone.title}
                </h3>
                <div className="flex items-center gap-2 flex-wrap">
                  {activeMilestone.dueDate && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 dark:text-zinc-400 bg-slate-50 dark:bg-zinc-800 px-2.5 py-1 rounded-md border border-slate-200/80 dark:border-zinc-700">
                        <Calendar size={12} className="text-slate-400" />
                        <span>Due {format(new Date(activeMilestone.dueDate), 'MMM d, yyyy')}</span>
                    </span>
                  )}
                  <span className="inline-flex items-center text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-md border border-emerald-100 dark:border-emerald-900/50">
                      {milestoneAmountFormatted}
                  </span>
                </div>
            </div>

            <button 
                type="button"
                onClick={() => setSubmittingDelivery(true)}
                className="w-full h-11 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white rounded-xl font-bold text-xs uppercase tracking-wider shadow-sm shadow-indigo-600/20 active:scale-[0.98] transition-all flex items-center justify-center gap-2 group cursor-pointer"
            >
                <span>Submit Delivery</span>
                <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
            </button>
        </motion.div>
    );
}
