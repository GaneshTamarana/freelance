"use client";

import React from "react";
import { Check, Lock, Calendar, Filter, X } from "lucide-react";
import { Milestone } from "../../types";
import { format } from "date-fns";
import { useWorkroomStore } from "../../store/workroomStore";

interface Props {
    milestones: Milestone[];
    onAction?: (milestone: Milestone) => void;
}

export default function MilestoneTimeline({ milestones }: Props) {
    const { activeMilestoneId, setMilestoneFilter } = useWorkroomStore();

    if (!milestones || milestones.length === 0) {
        return (
            <div className="py-3 text-center text-xs text-slate-400 dark:text-zinc-500">
                No milestones specified for this project.
            </div>
        );
    }

    return (
        <div className="space-y-2">
            {/* Inline Filter Notice (Compact) */}
            {activeMilestoneId && (
                <div className="flex items-center justify-between px-3 py-1.5 bg-indigo-50/80 dark:bg-indigo-950/40 rounded-lg border border-indigo-100 dark:border-indigo-900/50 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                    <span className="flex items-center gap-1.5">
                        <Filter size={11} className="text-indigo-600" />
                        <span>Filtering chat & files</span>
                    </span>
                    <button
                        onClick={() => setMilestoneFilter(null)}
                        className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 flex items-center gap-0.5 cursor-pointer"
                    >
                        Reset <X size={10} />
                    </button>
                </div>
            )}
            
            <div className="space-y-1.5">
                {milestones.map((milestone, index) => {
                    const isCompleted = milestone.status === 'completed' || milestone.status === 'released';
                    const isInProgress = milestone.status === 'in-progress' || milestone.status === 'delivered';
                    const isLocked = milestone.status === 'pending' || !milestone.status;
                    const isFiltered = activeMilestoneId === milestone.id;

                    const rawAmount = (milestone as any).amount;
                    const formattedAmount = typeof rawAmount === 'number' 
                        ? `₹${rawAmount.toLocaleString()}` 
                        : typeof rawAmount === 'string' && rawAmount.startsWith('₹') ? rawAmount : `₹${rawAmount || 0}`;

                    const formattedDate = (() => {
                        try {
                            return milestone.dueDate ? format(new Date(milestone.dueDate), 'MMM d, yyyy') : null;
                        } catch {
                            return null;
                        }
                    })();

                    return (
                        <div
                            key={milestone.id || index}
                            onClick={() => setMilestoneFilter(isFiltered ? null : milestone.id)}
                            className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                                isFiltered
                                    ? "bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-300 dark:border-indigo-800 shadow-2xs"
                                    : "bg-slate-50/70 hover:bg-slate-100/80 dark:bg-zinc-800/40 dark:hover:bg-zinc-800/70 border-slate-200/60 dark:border-zinc-750"
                            }`}
                        >
                            {/* Left: Step Indicator + Info */}
                            <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs font-bold ${
                                    isCompleted 
                                        ? 'bg-emerald-500 text-white shadow-2xs' 
                                        : isInProgress 
                                        ? 'bg-indigo-600 text-white shadow-2xs ring-2 ring-indigo-500/20' 
                                        : 'bg-slate-200 dark:bg-zinc-700 text-slate-500 dark:text-zinc-400'
                                }`}>
                                    {isCompleted ? <Check size={13} strokeWidth={2.5} /> :
                                     isLocked ? <Lock size={12} /> :
                                     <span>{index + 1}</span>}
                                </div>

                                <div className="min-w-0 flex-1">
                                    <h4 className="text-xs font-bold text-slate-800 dark:text-zinc-200 truncate leading-snug">
                                        {milestone.title}
                                    </h4>
                                    <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-400 dark:text-zinc-500">
                                        {formattedDate && (
                                            <span className="flex items-center gap-1">
                                                <Calendar size={10} className="shrink-0" />
                                                <span>Due {formattedDate}</span>
                                            </span>
                                        )}
                                        {formattedDate && <span>•</span>}
                                        <span className="font-semibold text-slate-600 dark:text-zinc-300 font-mono">
                                            {formattedAmount}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Right: Clean Status Badge */}
                            <div className="shrink-0">
                                <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold tracking-tight uppercase ${
                                    isCompleted 
                                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-900/40' 
                                        : isInProgress 
                                        ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200/60 dark:border-amber-900/40' 
                                        : 'bg-slate-100 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400 border border-slate-200 dark:border-zinc-700'
                                }`}>
                                    {isCompleted ? 'Done' : isInProgress ? 'Active' : 'Locked'}
                                </span>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
