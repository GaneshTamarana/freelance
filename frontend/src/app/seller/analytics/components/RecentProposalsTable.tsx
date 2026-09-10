"use client";

import React from "react";
import { Search, Filter, ChevronRight, Eye, MoreVertical, FileText } from "lucide-react";

interface RecentProposalsTableProps {
    proposals: any[];
    onSelectProposal: (p: any) => void;
}

export function RecentProposalsTable({ proposals, onSelectProposal }: RecentProposalsTableProps) {
    const activeProposals = proposals.filter((p: any) => p.status !== 'withdrawn');

    return (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-5 md:p-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 md:gap-6 mb-5 md:mb-6">
                <div className="flex flex-col gap-0.5">
                    <h3 className="text-base font-bold text-[#0A0A0A]">Recent Proposals</h3>
                    <span className="text-[9.5px] font-bold text-gray-400 uppercase tracking-widest">
                        {activeProposals.length} ACTIVE BIDS
                    </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 md:gap-3">
                    <div className="relative flex-1 min-w-[160px] md:min-w-[240px]">
                        <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Search proposals..."
                            className="w-full bg-gray-50 border border-gray-100 rounded-lg py-1.5 pl-9 pr-3 text-[11.5px] font-medium focus:ring-2 focus:ring-indigo-500/10 outline-none"
                        />
                    </div>
                    <button className="hidden md:flex px-3 py-1.5 bg-white border border-gray-100 rounded-lg items-center gap-1.5 text-[9px] font-bold text-gray-500 hover:bg-gray-50 uppercase tracking-widest">
                        <Filter size={12} /> Status: All <ChevronRight size={12} className="rotate-90" />
                    </button>
                    <button className="hidden lg:flex px-3 py-1.5 bg-white border border-gray-100 rounded-lg items-center gap-1.5 text-[9px] font-bold text-gray-500 hover:bg-gray-50 uppercase tracking-widest">
                        Date: Last 30 days <ChevronRight size={12} className="rotate-90" />
                    </button>
                    <button className="text-[9.5px] font-bold uppercase tracking-widest text-[#6366F1] shrink-0">VIEW ALL</button>
                </div>
            </div>

            {/* Status filter pills */}
            <div className="flex items-center gap-2 mb-5 md:mb-6 overflow-x-auto no-scrollbar pb-1">
                <button className="shrink-0 px-3 py-1 bg-indigo-50 text-[#6366F1] rounded text-[9px] font-bold uppercase tracking-widest flex items-center gap-1.5">
                    TOTAL <span className="bg-white/50 px-1 py-0.5 rounded text-[8.5px]">{proposals.length}</span>
                </button>
                <button className="shrink-0 px-3 py-1 bg-emerald-50 text-emerald-600 rounded text-[9px] font-bold uppercase tracking-widest flex items-center gap-1.5">
                    ACCEPTED <span className="bg-white/50 px-1 py-0.5 rounded text-[8.5px]">{proposals.filter((p: any) => p.status === 'accepted').length}</span>
                </button>
                <button className="shrink-0 px-3 py-1 bg-amber-50 text-amber-600 rounded text-[9px] font-bold uppercase tracking-widest flex items-center gap-1.5">
                    PENDING <span className="bg-white/50 px-1 py-0.5 rounded text-[8.5px]">{proposals.filter((p: any) => p.status === 'pending').length}</span>
                </button>
            </div>

            {/* Proposals list */}
            <div className="space-y-1">
                {activeProposals.length > 0 ? (
                    activeProposals.slice(0, 3).map((proposal: any, i: number) => (
                        <div
                            key={proposal._id || proposal.id || i}
                            onClick={() => onSelectProposal(proposal)}
                            className="p-3 sm:p-4 rounded-xl hover:bg-gray-50 flex items-center justify-between gap-4 transition-all duration-300 cursor-pointer group"
                        >
                            <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                                <h4 className="text-[13px] md:text-[14px] font-bold text-[#0A0A0A] tracking-tight group-hover:text-indigo-600 transition-colors truncate">
                                    {(proposal.projectId as any)?.title || "Untitled Project"}
                                </h4>
                                <span className="text-[9.5px] font-semibold text-gray-400 uppercase tracking-widest">
                                    BID: ₹{proposal.bidAmount?.toLocaleString()}
                                </span>
                            </div>

                            <div className="flex items-center gap-3 shrink-0">
                                <span className={`px-2.5 py-1 rounded text-[8.5px] font-bold uppercase tracking-widest shrink-0 ${
                                    proposal.status === 'accepted' ? 'bg-emerald-50 text-emerald-600' :
                                    proposal.status === 'rejected' ? 'bg-rose-50 text-rose-600' :
                                    'bg-amber-50 text-amber-600'
                                }`}>
                                    {proposal.status?.toUpperCase()}
                                </span>
                                <div className="hidden md:flex flex-col items-end min-w-[100px]">
                                    <span className="text-[11px] font-bold text-gray-700">
                                        {new Date(proposal.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                                    </span>
                                </div>
                                <div className="flex items-center gap-1.5 md:gap-3">
                                    <button className="w-8 h-8 md:w-10 md:h-10 rounded-xl bg-gray-50 flex items-center justify-center text-gray-400 hover:bg-indigo-50 hover:text-indigo-600 transition-all">
                                        <Eye size={15} />
                                    </button>
                                    <button className="w-8 h-8 md:w-10 md:h-10 rounded-xl bg-gray-50 flex items-center justify-center text-gray-400 hover:bg-gray-100 transition-all hidden sm:flex">
                                        <MoreVertical size={15} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="flex flex-col items-center justify-center py-12 md:py-20 text-center">
                        <div className="w-14 h-14 md:w-16 md:h-16 rounded-2xl bg-gray-50 flex items-center justify-center text-gray-300 mb-4">
                            <FileText size={22} />
                        </div>
                        <p className="text-sm font-bold text-gray-400">No proposals submitted yet.</p>
                    </div>
                )}
            </div>
        </div>
    );
}
