"use client";

import React from "react";
import { AlertTriangle, Clock, Calendar, ChevronRight, ShieldAlert } from "lucide-react";
import { format, differenceInDays, isBefore } from "date-fns";
import { useWorkroomStore } from "../../store/workroomStore";

interface Props {
    isClient: boolean;
    onDispute?: () => void;
    onOpenFilesTab?: () => void;
    onStatusChange?: () => void;
}

export default function AtRiskPanel({ isClient, onDispute, onOpenFilesTab }: Props) {
    const { order } = useWorkroomStore();

    if (!order) return null;

    const now = new Date();
    const deadlineDate = order.deadline ? new Date(order.deadline) : null;
    const isDeadlinePassed = deadlineDate ? isBefore(deadlineDate, now) : false;
    const daysOverdue = (deadlineDate && isDeadlinePassed) ? Math.max(1, differenceInDays(now, deadlineDate)) : 0;

    return (
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-amber-50/90 via-rose-50/60 to-orange-50/50 p-5 border border-amber-200/70 shadow-[0_8px_30px_rgb(245,158,11,0.08)] flex flex-col gap-4 group">
            {/* Ambient Background Glow */}
            <div className="absolute -top-10 -right-10 w-32 h-32 bg-amber-400/20 rounded-full blur-2xl pointer-events-none group-hover:bg-amber-400/30 transition-all duration-500" />
            <div className="absolute -bottom-10 -left-10 w-28 h-28 bg-rose-400/15 rounded-full blur-2xl pointer-events-none" />

            {/* Header Badge & Title */}
            <div className="flex items-start justify-between gap-3 relative z-10">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-rose-500 text-white flex items-center justify-center shrink-0 shadow-md shadow-amber-500/25">
                        <AlertTriangle size={19} className="stroke-[2.5]" />
                    </div>
                    <div className="flex flex-col">
                        <div className="flex items-center gap-2">
                            <h3 className="text-[12px] font-black text-slate-900 tracking-wider uppercase leading-none">
                                Order At Risk
                            </h3>
                        </div>
                        <p className="text-[11px] font-semibold text-amber-900/75 mt-1 leading-tight">
                            {isClient
                                ? "Project timeline is delayed. Review status below."
                                : "Order deadline has passed. Submit deliverables promptly."}
                        </p>
                    </div>
                </div>

                {/* Animated Status Dot */}
                <div className="relative flex items-center justify-center shrink-0">
                    <div className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping absolute" />
                    <div className="w-2.5 h-2.5 rounded-full bg-rose-600 relative z-10" />
                </div>
            </div>

            {/* Risk Factors Card */}
            <div className="relative z-10 bg-white/90 backdrop-blur-md rounded-xl p-3.5 border border-amber-100/90 shadow-sm space-y-2.5">
                <div className="flex items-center justify-between">
                    <span className="text-[9.5px] font-black text-amber-900/70 uppercase tracking-widest flex items-center gap-1.5">
                        <ShieldAlert size={12} className="text-amber-600" />
                        Risk Factors
                    </span>
                    {isDeadlinePassed && (
                        <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[9px] font-extrabold tracking-wide uppercase">
                            {daysOverdue} {daysOverdue === 1 ? 'Day' : 'Days'} Overdue
                        </span>
                    )}
                </div>

                <div className="pt-0.5">
                    {isDeadlinePassed ? (
                        <div className="flex items-start gap-2.5 text-rose-950 p-2.5 bg-rose-50/60 rounded-lg border border-rose-100/80">
                            <Clock size={15} className="text-rose-600 shrink-0 mt-0.5" />
                            <div className="text-[11px] leading-snug">
                                <span className="font-bold block text-rose-900">Deadline Exceeded</span>
                                <span className="text-rose-700 font-medium">
                                    Was due on {deadlineDate ? format(deadlineDate, 'MMM dd, yyyy') : 'N/A'}.
                                </span>
                            </div>
                        </div>
                    ) : (
                        <div className="flex items-center gap-2 text-amber-900 p-2 bg-amber-50/60 rounded-lg">
                            <Calendar size={14} className="text-amber-600 shrink-0" />
                            <span className="text-[11px] font-medium">
                                Target Date: {deadlineDate ? format(deadlineDate, 'MMM dd, yyyy') : 'Pending'}
                            </span>
                        </div>
                    )}
                </div>
            </div>

            {/* Action Buttons */}
            <div className="relative z-10 pt-0.5">
                {isClient ? (
                    onDispute && (
                        <button
                            onClick={onDispute}
                            className="w-full py-2.5 bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 rounded-xl font-extrabold text-[11px] flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-sm active:scale-[0.98]"
                        >
                            <AlertTriangle size={13} />
                            <span>Request Mediation / Dispute</span>
                        </button>
                    )
                ) : (
                    <button
                        onClick={() => {
                            useWorkroomStore.setState({ isSubmittingDelivery: true });
                            if (onOpenFilesTab) onOpenFilesTab();
                        }}
                        className="w-full py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl font-extrabold text-[11px] uppercase tracking-wider flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20 active:scale-[0.98] transition-all cursor-pointer"
                    >
                        <span>Submit Deliverables Now</span>
                        <ChevronRight size={14} />
                    </button>
                )}
            </div>
        </div>
    );
}
