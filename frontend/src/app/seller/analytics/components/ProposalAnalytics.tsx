"use client";

import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    Send, CheckCircle2, XCircle, Clock, AlertCircle,
    ChevronRight, Eye, TrendingUp, IndianRupee, Timer, FileText,
    BarChart2, Filter,
} from "lucide-react";

import Link from "next/link";

interface ProposalAnalyticsProps {
    proposals: any[];
    onSelectProposal: (p: any) => void;
}

// ─── Helper ──────────────────────────────────────────────────────────────────

function getStatusConfig(status: string) {
    switch (status) {
        case "accepted":  return { color: "text-emerald-600", bg: "bg-emerald-50", label: "Accepted",  icon: CheckCircle2 };
        case "rejected":  return { color: "text-rose-600",    bg: "bg-rose-50",    label: "Rejected",  icon: XCircle };
        case "expired":   return { color: "text-gray-500",    bg: "bg-gray-50",    label: "Expired",   icon: AlertCircle };
        case "withdrawn": return { color: "text-gray-400",    bg: "bg-gray-50",    label: "Withdrawn", icon: AlertCircle };
        default:          return { color: "text-amber-600",   bg: "bg-amber-50",   label: "Pending",   icon: Clock };
    }
}

// TODO: Replace MOCK_STATS with computed values from real proposals + backend analytics
function computeStats(proposals: any[]) {
    const sent      = proposals.length;
    const accepted  = proposals.filter(p => p.status === "accepted").length;
    const rejected  = proposals.filter(p => p.status === "rejected").length;
    const expired   = proposals.filter(p => p.status === "expired").length;
    const pending   = proposals.filter(p => p.status === "pending").length;
    const rate      = sent > 0 ? Math.round((accepted / sent) * 100) : 0;

    const bids      = proposals.map(p => Number(p.bidAmount)).filter(Boolean);
    const avgBid    = bids.length > 0 ? Math.round(bids.reduce((a, b) => a + b, 0) / bids.length) : 0;

    // TODO: Derive avg response time from backend /freelance/proposals/me/response-time
    const avgResponseTime = "3h 20m";

    return { sent, accepted, rejected, expired, pending, rate, avgBid, avgResponseTime };
}

// ─── KPI Stat pill ───────────────────────────────────────────────────────────

function StatPill({
    label, value, icon: Icon, color, bg,
}: { label: string; value: string | number; icon: React.ElementType; color: string; bg: string }) {
    return (
        <div className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-slate-50 hover:bg-white hover:shadow-xs border border-transparent hover:border-slate-100 transition-all duration-200 min-w-[80px]">
            <div className={`w-7 h-7 rounded-lg ${bg} ${color} flex items-center justify-center`}>
                <Icon size={13} strokeWidth={2.3} />
            </div>
            <span className="text-heading-h5 font-extrabold font-mono tabular-nums text-slate-900 leading-none">{value}</span>
            <span className="text-overline font-bold uppercase tracking-wider text-slate-400 text-center leading-tight">{label}</span>
        </div>
    );
}

// ─── Main Component ──────────────────────────────────────────────────────────

type FilterStatus = "all" | "accepted" | "pending" | "rejected" | "expired";

export function ProposalAnalytics({ proposals, onSelectProposal }: ProposalAnalyticsProps) {
    const [filter, setFilter] = useState<FilterStatus>("all");
    const stats = useMemo(() => computeStats(proposals), [proposals]);

    const filtered = useMemo(() => {
        const active = proposals.filter(p => p.status !== "withdrawn");
        if (filter === "all") return active;
        return active.filter(p => p.status === filter);
    }, [proposals, filter]);

    const FILTERS: { id: FilterStatus; label: string; count: number; color: string; bg: string }[] = [
        { id: "all",      label: "All",      count: proposals.filter(p => p.status !== "withdrawn").length, color: "text-indigo-600",  bg: "bg-indigo-50" },
        { id: "accepted", label: "Accepted", count: stats.accepted,  color: "text-emerald-600", bg: "bg-emerald-50" },
        { id: "pending",  label: "Pending",  count: stats.pending,   color: "text-amber-600",   bg: "bg-amber-50"   },
        { id: "rejected", label: "Rejected", count: stats.rejected,  color: "text-rose-600",    bg: "bg-rose-50"    },
        { id: "expired",  label: "Expired",  count: stats.expired,   color: "text-slate-500",   bg: "bg-slate-50"   },
    ];

    return (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
            {/* ─── Header ─── */}
            <div className="px-5 sm:px-6 pt-5 sm:pt-6 pb-4 border-b border-slate-100/80">
                <div className="flex items-center justify-between gap-4">
                    <div>
                        <h3 className="text-body-reg font-extrabold text-slate-900 leading-tight">Proposal Analytics</h3>
                        <span className="text-overline font-semibold uppercase tracking-wider text-slate-400 block mt-0.5">
                            BIDS &amp; CONVERSION OVERVIEW
                        </span>
                    </div>
                    <div className="flex items-center gap-2">
                        <Link
                            href="/seller/orders?tab=proposals"
                            className="text-caption font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:text-indigo-400 px-3 py-1.5 rounded-lg border border-indigo-150 transition-colors flex items-center gap-1"
                        >
                            <span>Manage All Bids</span>
                            <ChevronRight size={13} />
                        </Link>
                        <div className="text-caption font-bold text-slate-500 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-100 flex items-center gap-1.5 font-mono tabular-nums">
                            <BarChart2 size={13} className="text-indigo-500" /> {stats.rate}% Win Rate
                        </div>
                    </div>
                </div>
            </div>

            {/* ─── KPI Stats Row ─── */}
            <div className="px-5 sm:px-6 pt-4 pb-3">
                <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-7 gap-2">
                    <StatPill label="Sent"     value={stats.sent}     icon={Send}         color="text-indigo-500"  bg="bg-indigo-50" />
                    <StatPill label="Accepted" value={stats.accepted}  icon={CheckCircle2} color="text-emerald-500" bg="bg-emerald-50" />
                    <StatPill label="Rejected" value={stats.rejected}  icon={XCircle}      color="text-rose-500"    bg="bg-rose-50" />
                    <StatPill label="Pending"  value={stats.pending}   icon={Clock}        color="text-amber-500"   bg="bg-amber-50" />
                    <StatPill label="Expired"  value={stats.expired}   icon={AlertCircle}  color="text-slate-400"   bg="bg-slate-50" />
                    <div className="col-span-1 flex flex-col items-center gap-1.5 p-3 rounded-xl bg-slate-50 hover:bg-white hover:shadow-xs border border-transparent hover:border-slate-100 transition-all duration-200 min-w-[80px]">
                        <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-500 flex items-center justify-center">
                            <IndianRupee size={13} strokeWidth={2.3} />
                        </div>
                        <span className="text-body-reg font-extrabold font-mono tabular-nums text-slate-900 leading-none">
                            {stats.avgBid > 0 ? `₹${stats.avgBid.toLocaleString("en-IN")}` : "—"}
                        </span>
                        <span className="text-overline font-bold uppercase tracking-wider text-slate-400 text-center">Avg Bid</span>
                    </div>
                    <div className="col-span-1 flex flex-col items-center gap-1.5 p-3 rounded-xl bg-slate-50 hover:bg-white hover:shadow-xs border border-transparent hover:border-slate-100 transition-all duration-200 min-w-[80px]">
                        <div className="w-7 h-7 rounded-lg bg-purple-50 text-purple-500 flex items-center justify-center">
                            <Timer size={13} strokeWidth={2.3} />
                        </div>
                        <span className="text-body-reg font-extrabold font-mono tabular-nums text-slate-900 leading-none">{stats.avgResponseTime}</span>
                        <span className="text-overline font-bold uppercase tracking-wider text-slate-400 text-center">Avg Response</span>
                    </div>
                </div>
            </div>

            {/* ─── Acceptance Rate Bar ─── */}
            {stats.sent > 0 && (
                <div className="px-5 sm:px-6 pb-4">
                    <div className="flex items-center justify-between mb-1.5">
                        <span className="text-overline font-semibold uppercase tracking-wider text-slate-400">Acceptance Rate</span>
                        <span className="text-body-sm font-extrabold font-mono tabular-nums text-emerald-600">{stats.rate}%</span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                        <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${stats.rate}%` }}
                            transition={{ duration: 1, ease: "easeOut" }}
                            className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 rounded-full"
                        />
                    </div>
                </div>
            )}

            {/* ─── Filter tabs ─── */}
            <div className="px-5 sm:px-6 pb-3 flex items-center gap-2 overflow-x-auto no-scrollbar border-t border-slate-100/80 pt-3">
                {FILTERS.map(f => (
                    <button
                        key={f.id}
                        onClick={() => setFilter(f.id)}
                        className={`shrink-0 flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-caption font-extrabold uppercase tracking-wider transition-all duration-200 border-0 cursor-pointer ${
                            filter === f.id
                                ? `${f.bg} ${f.color} border border-indigo-100/60`
                                : "text-slate-500 bg-slate-50 hover:text-slate-900 hover:bg-slate-100"
                        }`}
                    >
                        <span>{f.label}</span>
                        <span className={`px-2 py-0.5 rounded-full text-caption font-mono tabular-nums font-extrabold ${filter === f.id ? "bg-white/80" : "bg-slate-200/70 text-slate-700"}`}>
                            {f.count}
                        </span>
                    </button>
                ))}
            </div>

            {/* ─── Proposal Activity Feed ─── */}
            <div className="divide-y divide-slate-100/80">
                <AnimatePresence mode="wait">
                    {filtered.length > 0 ? (
                        filtered.slice(0, 5).map((proposal: any, i: number) => {
                            const cfg = getStatusConfig(proposal.status);
                            const StatusIcon = cfg.icon;
                            return (
                                <motion.div
                                    key={proposal._id || i}
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    transition={{ delay: i * 0.04 }}
                                    onClick={() => onSelectProposal(proposal)}
                                    className="px-5 sm:px-6 py-4 hover:bg-slate-50/70 flex items-center gap-4 cursor-pointer group transition-colors duration-200"
                                >
                                    {/* Status icon */}
                                    <div className={`w-9 h-9 rounded-xl ${cfg.bg} ${cfg.color} flex items-center justify-center shrink-0 border border-slate-200/50`}>
                                        <StatusIcon size={16} strokeWidth={2.3} />
                                    </div>

                                    {/* Details */}
                                    <div className="flex-1 min-w-0 text-left">
                                        <p className="text-body-sm font-extrabold text-slate-900 truncate group-hover:text-indigo-600 transition-colors leading-snug">
                                            {(proposal.projectId as any)?.title || "Untitled Project"}
                                        </p>
                                        <div className="flex items-center gap-2 mt-1">
                                            <span className="text-caption font-semibold font-mono tabular-nums text-slate-500 uppercase tracking-wider">
                                                Bid ₹{proposal.bidAmount?.toLocaleString("en-IN")}
                                            </span>
                                            <span className="w-1 h-1 rounded-full bg-slate-300" />
                                            <span className="text-caption font-medium font-mono tabular-nums text-slate-400">
                                                {new Date(proposal.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Status + chevron */}
                                    <div className="flex items-center gap-2.5 shrink-0">
                                        <span className={`px-2.5 py-1 rounded-full text-caption font-bold uppercase tracking-wider border ${cfg.bg} ${cfg.color}`}>
                                            {cfg.label}
                                        </span>
                                        <ChevronRight size={16} className="text-slate-300 group-hover:text-indigo-500 transition-colors" />
                                    </div>
                                </motion.div>
                            );
                        })
                    ) : (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="flex flex-col items-center justify-center py-12 text-center"
                        >
                            <div className="w-12 h-12 rounded-2xl bg-gray-50 flex items-center justify-center text-gray-300 mb-3">
                                <FileText size={20} />
                            </div>
                            <p className="text-[12px] font-bold text-gray-400">
                                {filter === "all" ? "No proposals submitted yet." : `No ${filter} proposals.`}
                            </p>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* ─── View all footer ─── */}
            {filtered.length > 5 && (
                <div className="border-t border-gray-50 px-6 py-3 flex justify-center">
                    <button className="text-[10px] font-bold uppercase tracking-widest text-indigo-500 hover:text-indigo-700 transition-colors flex items-center gap-1">
                        View all {filtered.length} proposals <ChevronRight size={12} />
                    </button>
                </div>
            )}
        </div>
    );
}
