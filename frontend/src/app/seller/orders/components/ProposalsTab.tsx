'use client';

import React, { useState, useMemo } from 'react';
import {
  Clock,
  Edit3,
  Trash2,
  ArrowUpRight,
  Info
} from 'lucide-react';
import { ProposalModal } from '@/app/seller/marketplace/components/ProposalModal';
import { freelanceApi } from '@/lib/freelance-api';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { getAvatarUrl } from '@/lib/utils';

export type ProposalFilterStatus = "all" | "pending" | "accepted" | "withdrawn";

interface ProposalsTabProps {
  proposals: any[];
  isLoading: boolean;
  refetch?: () => void;
  filter?: ProposalFilterStatus;
  setFilter?: (filter: ProposalFilterStatus) => void;
}

export default function ProposalsTab({
  proposals = [],
  isLoading,
  refetch,
  filter: propsFilter,
  setFilter: propsSetFilter
}: ProposalsTabProps) {
  const [internalFilter, setInternalFilter] = useState<ProposalFilterStatus>("all");
  const filter = propsFilter ?? internalFilter;
  const setFilter = propsSetFilter ?? setInternalFilter;
  const router = useRouter();

  // Proposal Edit Modal State
  const [isProposalModalOpen, setIsProposalModalOpen] = useState(false);
  const [currentProposalId, setCurrentProposalId] = useState<string | null>(null);
  const [selectedProject, setSelectedProject] = useState<any>(null);
  const [proposalText, setProposalText] = useState("");
  const [bidAmount, setBidAmount] = useState("");
  const [proposalDuration, setProposalDuration] = useState("");
  const [milestones, setMilestones] = useState<any[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  // ── Filtered Proposals ─────────────────────────────────────────────────────
  const filteredProposals = useMemo(() => {
    if (filter === "all") return proposals;
    const normalize = (status: string) => (status || "").trim().toLowerCase();

    return proposals.filter((p: any) => {
      const s = normalize(p.status);
      if (filter === "pending") return s === "pending" || s === "submitted" || s === "in_review" || s === "awaiting_review";
      if (filter === "accepted") return s === "accepted" || s === "hired";
      if (filter === "withdrawn") return s === "withdrawn" || s === "cancelled";
      return s === filter;
    });
  }, [proposals, filter]);

  // ── Handlers ─────────────────────────────────────────────────────────────
  const handleOpenEdit = (proposal: any) => {
    setCurrentProposalId(proposal._id);
    setSelectedProject(proposal.projectId || {});
    setProposalText(proposal.coverLetter || "");
    setBidAmount(String(proposal.bidAmount || ""));
    setProposalDuration(String(proposal.estimatedDays || ""));
    setMilestones(proposal.milestones || []);
    setIsSubmitted(false);
    setIsProposalModalOpen(true);
  };

  const handleEditSubmit = async () => {
    if (!currentProposalId) return;
    setIsSubmitting(true);
    try {
      await freelanceApi.updateProposal(currentProposalId, {
        coverLetter: proposalText,
        bidAmount: Number(bidAmount) || 0,
        estimatedDays: Number(proposalDuration) || 0,
        milestones
      });
      setIsSubmitted(true);
      toast.success("Proposal updated successfully!");
      if (refetch) refetch();
      setTimeout(() => {
        setIsProposalModalOpen(false);
        setIsSubmitted(false);
      }, 1200);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to update proposal.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleWithdraw = async (proposalId: string) => {
    if (!proposalId) return;
    if (!window.confirm("Are you sure you want to withdraw this proposal?")) return;
    try {
      await freelanceApi.withdrawProposal(proposalId);
      toast.success("Proposal withdrawn successfully.");
      if (refetch) refetch();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to withdraw proposal.");
    }
  };

  return (
    <div className="space-y-6">
      {/* ── Proposals 2-Column Card Grid (Matching Marketplace Card Style) ─── */}
      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 pb-16">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-48 rounded-2xl bg-slate-100 dark:bg-zinc-800 animate-pulse" />
          ))}
        </div>
      ) : filteredProposals.length === 0 ? (
        <div className="py-16 flex flex-col items-center justify-center text-center bg-white dark:bg-zinc-950 border border-dashed border-slate-200 dark:border-zinc-800 rounded-2xl px-6 mb-16">
          <div className="w-12 h-12 rounded-xl bg-slate-50 dark:bg-zinc-900 flex items-center justify-center text-slate-400 dark:text-zinc-500 shadow-2xs mb-3 border border-slate-200/80 dark:border-zinc-800">
            <Info size={22} />
          </div>
          <h3 className="text-body-reg font-bold text-slate-900 dark:text-white mb-1">No proposals found</h3>
          <p className="text-caption font-medium text-slate-400 dark:text-zinc-500 max-w-sm">
            {filter === 'all' ? 'You have not submitted any project proposals yet.' : `No proposals match the "${filter}" filter.`}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 pb-16">
          {filteredProposals.map((prop: any) => {
            const project = prop.projectId || {};
            const pStatus = (prop.status || "pending").toLowerCase();
            const isPending = pStatus === "pending" || pStatus === "submitted" || pStatus === "in_review" || pStatus === "awaiting_review";
            const isAccepted = pStatus === "accepted" || pStatus === "hired";
            const isWithdrawn = pStatus === "withdrawn" || pStatus === "cancelled";
            const isRejected = pStatus === "rejected" || pStatus === "declined";

            let statusBadge = (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-955/30 text-amber-700 dark:text-amber-400 border border-amber-200/60 dark:border-amber-900/40">
                Under Review
              </span>
            );

            if (isAccepted) {
              statusBadge = (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-900/40">
                  Accepted / Hired
                </span>
              );
            } else if (isRejected) {
              statusBadge = (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 dark:bg-rose-955/30 text-rose-700 dark:text-rose-400 border border-rose-200/60 dark:border-rose-900/40">
                  Declined
                </span>
              );
            } else if (isWithdrawn) {
              statusBadge = (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400 border border-slate-200 dark:border-zinc-700">
                  Withdrawn
                </span>
              );
            } else if (pStatus === "shortlisted") {
              statusBadge = (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-400 border border-blue-200/60 dark:border-blue-900/40">
                  Shortlisted
                </span>
              );
            }

            const client = project.clientId || {};
            const clientName = client.firstName ? `${client.firstName} ${client.lastName || ''}`.trim() : "Client";
            const clientInitials = `${client.firstName?.[0] || 'C'}${client.lastName?.[0] || ''}`.toUpperCase();
            const clientAvatar = client.avatar ? getAvatarUrl(client.avatar) : null;

            return (
              <div
                key={prop._id}
                className="bg-white dark:bg-zinc-950 border border-slate-200/80 dark:border-zinc-800 hover:border-indigo-300 dark:hover:border-indigo-800/80 rounded-2xl p-5 sm:p-6 transition-all duration-200 shadow-2xs hover:shadow-md flex flex-col justify-between h-full font-plus-jakarta group"
              >
                <div>
                  {/* Top Row: Title + Status Badge */}
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <h3
                      onClick={() => router.push(`/seller/project/${project._id || project.id}`)}
                      className="text-base sm:text-[17px] font-bold text-slate-900 dark:text-zinc-100 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer line-clamp-2 leading-snug tracking-tight"
                    >
                      {project.title || "Project Proposal"}
                    </h3>
                    <div className="shrink-0 flex items-center gap-1.5">
                      {statusBadge}
                    </div>
                  </div>

                  {/* Description / Cover Letter Snippet */}
                  <p className="text-body-sm text-slate-500 dark:text-zinc-400 line-clamp-2 leading-relaxed font-medium mb-3.5">
                    {prop.coverLetter?.replace(/[#*`~_]/g, "") || project.description?.replace(/<[^>]*>/g, "") || "No cover letter provided."}
                  </p>

                  {/* Skills / Category Tags Row */}
                  <div className="flex flex-wrap items-center gap-1.5 mb-4">
                    {project.category && (
                      <span className="text-[11px] font-semibold text-slate-600 dark:text-zinc-300 bg-slate-50 dark:bg-zinc-900 px-2.5 py-1 rounded-lg border border-slate-200/60 dark:border-zinc-800">
                        {project.category}
                      </span>
                    )}
                    {(project.skillsRequired || []).slice(0, 3).map((skill: string, sIdx: number) => (
                      <span
                        key={sIdx}
                        className="text-[11px] font-semibold text-slate-600 dark:text-zinc-300 bg-slate-50 dark:bg-zinc-900 px-2.5 py-1 rounded-lg border border-slate-200/60 dark:border-zinc-800"
                      >
                        {skill}
                      </span>
                    ))}
                    {prop.milestones?.length > 0 && (
                      <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-50/70 dark:bg-indigo-950/40 px-2.5 py-1 rounded-lg border border-indigo-100 dark:border-indigo-900/30">
                        {prop.milestones.length} Milestones
                      </span>
                    )}
                  </div>
                </div>

                {/* Bottom Row: Bid Amount, Delivery, Client Info (Left) + Actions (Right) */}
                <div className="flex items-center justify-between gap-3 pt-3.5 border-t border-slate-100 dark:border-zinc-800/80 mt-auto">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-slate-500 dark:text-zinc-400 font-medium">
                    <span className="text-base font-bold text-slate-900 dark:text-zinc-50">
                      ₹{Number(prop.bidAmount || 0).toLocaleString("en-IN")}
                    </span>
                    {prop.estimatedDays && (
                      <span className="inline-flex items-center gap-1 text-slate-500 dark:text-zinc-400 font-semibold text-[11px]">
                        <Clock size={12} className="text-slate-400" />
                        <span>{prop.estimatedDays}d</span>
                      </span>
                    )}
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                      <span>by</span>
                      <div className="w-4 h-4 rounded-full overflow-hidden bg-slate-100 dark:bg-zinc-800 flex items-center justify-center text-[8px] font-bold shrink-0">
                        {clientAvatar ? (
                          <img src={clientAvatar} alt={clientName} className="w-full h-full object-cover" />
                        ) : (
                          clientInitials
                        )}
                      </div>
                      <span className="font-semibold text-slate-700 dark:text-zinc-300 truncate max-w-[90px] sm:max-w-[120px]">{clientName}</span>
                    </div>
                  </div>

                  {/* Right Actions */}
                  <div className="flex items-center gap-2 shrink-0">
                    {isPending && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(prop)}
                          className="h-8 px-2.5 rounded-lg border border-slate-200/80 dark:border-zinc-800 bg-slate-50/70 hover:bg-indigo-50 dark:bg-zinc-900 dark:hover:bg-indigo-950/40 text-slate-600 hover:text-indigo-600 dark:text-zinc-400 text-xs font-semibold transition-all duration-200 flex items-center gap-1 cursor-pointer"
                          title="Edit Proposal"
                        >
                          <Edit3 size={12} />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleWithdraw(prop._id)}
                          className="h-8 px-2.5 rounded-lg border border-slate-200/80 dark:border-zinc-800 bg-slate-50/70 hover:bg-rose-50 dark:bg-zinc-900 dark:hover:bg-rose-950/40 text-slate-600 hover:text-rose-600 dark:text-zinc-400 text-xs font-semibold transition-all duration-200 flex items-center gap-1 cursor-pointer"
                          title="Withdraw Proposal"
                        >
                          <Trash2 size={12} />
                          <span>Withdraw</span>
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => router.push(`/seller/project/${project._id || project.id}`)}
                      className="h-8 px-3.5 rounded-lg bg-indigo-50/80 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800/60 font-bold text-xs flex items-center gap-1 transition-all duration-200 hover:bg-gradient-to-r hover:from-blue-600 hover:via-indigo-600 hover:to-purple-600 hover:text-white hover:border-transparent hover:shadow-sm active:scale-95 cursor-pointer"
                    >
                      <span>Details</span>
                      <ArrowUpRight size={13} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Modals ───────────────────────────────────────────────────────── */}
      <ProposalModal
        isOpen={isProposalModalOpen}
        onClose={() => setIsProposalModalOpen(false)}
        project={selectedProject}
        isEditProposal={true}
        isSubmitting={isSubmitting}
        isSubmitted={isSubmitted}
        bidAmount={bidAmount}
        setBidAmount={setBidAmount}
        proposalText={proposalText}
        setProposalText={setProposalText}
        proposalDuration={proposalDuration}
        setProposalDuration={setProposalDuration}
        milestones={milestones}
        setMilestones={setMilestones}
        onSubmit={handleEditSubmit}
      />
    </div>
  );
}
