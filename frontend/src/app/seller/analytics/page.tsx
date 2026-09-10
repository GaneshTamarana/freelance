'use client'

import { useOrders, useSellerAnalytics } from "@/hooks/freelance/useOrders";
import { useMyProposals, useWithdrawProposal }                 from "@/hooks/freelance/useProposals";
import { useMyProfile }                   from "@/hooks/freelance/useSellerProfile";
import { useMyGigs }                      from "@/hooks/freelance/useGigs";
import { motion, AnimatePresence }        from "framer-motion";
import { AlertCircle }                    from "lucide-react";
import { SellerOverview }                 from "./components/SellerOverview";
import { useSession }                     from "next-auth/react";
import { useState }                       from "react";
import ProjectDetailsModal                from "../marketplace/components/ProjectDetailsModal";
import { ProposalDetailsView }            from "./components/ProposalDetailsView";
import { ProposalModal }                  from "../marketplace/components/ProposalModal";
import { freelanceApi }                   from "@/lib/freelance-api";
import { DashboardTab }                   from "./components/DashboardTabs";
import { SellerAnalyticsSkeleton }        from "@/components/skeletons/variants/SellerAnalyticsSkeleton";
import { useRouter }                      from "next/navigation";
import { toast }                          from "sonner";


export default function Analytics() {
    const router = useRouter();

    // ── Data hooks ──────────────────────────────────────────────────────────
    const { data: analyticsData }  = useSellerAnalytics({ enabled: true });
    const { data: session }        = useSession();
    const { data: ordersData, isLoading: ordersLoading } = useOrders('seller', { enabled: true });
    const { data: proposalsData }  = useMyProposals({ enabled: true });
    const { data: profileData }    = useMyProfile();
    const { data: gigsData }       = useMyGigs({ enabled: true });

    // ── UI state ─────────────────────────────────────────────────────────────
    const [chartTab, setChartTab]     = useState<'revenue' | 'orders' | 'escrow' | 'withdrawals' | 'netProfit'>('revenue');
    const [activeTab, setActiveTab]   = useState<DashboardTab>('overview');
    const [selectedProposal, setSelectedProposal] = useState<any>(null);

    // Proposal edit state
    const [selectedProject, setSelectedProject]         = useState<any>(null);
    const [proposalText, setProposalText]               = useState("");
    const [bidAmount, setBidAmount]                     = useState("");
    const [proposalDuration, setProposalDuration]       = useState("");
    const [isProposalModalOpen, setIsProposalModalOpen] = useState(false);
    const [currentProposalId, setCurrentProposalId]     = useState<string | null>(null);
    const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
    const [isSubmitted, setIsSubmitted]                 = useState(false);
    const [milestones, setMilestones]                   = useState<any[]>([]);
    const [isEditProposal, setIsEditProposal]           = useState(false);
    const [isSubmitting, setIsSubmitting]               = useState(false);

    const handleProposalUpdate = async () => {
        if (!currentProposalId || !proposalText || !bidAmount) {
            toast.error("Please fill in all required fields.");
            return;
        }
        setIsSubmitting(true);
        try {
            await freelanceApi.updateProposal(currentProposalId, {
                coverLetter: proposalText,
                bidAmount: Number(bidAmount),
                estimatedDays: parseInt(proposalDuration),
                milestones: milestones.map(m => ({
                    title: m.title,
                    amount: Number(m.amount),
                    durationDays: Number(m.durationDays)
                })),
            });
            toast.success("Proposal updated successfully!");
            setIsSubmitted(true);
            setTimeout(() => {
                setIsProposalModalOpen(false);
                setIsSubmitted(false);
                setSelectedProposal(null);
                router.refresh();
            }, 2000);
        } catch (err: any) {
            console.error("Proposal update error:", err);
            toast.error(err?.response?.data?.message || "Failed to update proposal.");
        } finally {
            if (!isSubmitted) {
                setIsSubmitting(false);
            }
        }
    };

    const withdrawProposalMutation = useWithdrawProposal();

    const handleWithdraw = async () => {
        if (!selectedProposal?._id) return;
        try {
            await withdrawProposalMutation.mutateAsync(selectedProposal._id);
            toast.success("Proposal withdrawn successfully.");
            setIsWithdrawModalOpen(false);
            setSelectedProposal(null);
            router.refresh();
        } catch (err: any) {
            console.error("Error withdrawing proposal:", err);
            toast.error(err?.response?.data?.message || "Failed to withdraw proposal.");
        }
    };

    // ── Derived data ─────────────────────────────────────────────────────────
    const sellerProfile = profileData;
    const myProposals   = proposalsData || [];
    const analytics     = analyticsData;
    const ordersRaw     = ordersData;
    const gigs          = (gigsData as any)?.data ?? gigsData ?? [];

    if (ordersLoading && !ordersData) {
        return <SellerAnalyticsSkeleton />;
    }

    return (
        <div className="min-h-screen bg-background text-foreground font-plus-jakarta">
            <div className="pt-[72px] w-full max-w-full">
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="w-full bg-[#F9FAFB] min-h-screen overflow-x-hidden"
                >
                    {selectedProposal ? (
                        <ProposalDetailsView
                            proposal={selectedProposal}
                            onBack={() => setSelectedProposal(null)}
                            onEditProposal={(proposal) => {
                                setSelectedProject(proposal.projectId);
                                setIsEditProposal(true);
                                setCurrentProposalId(proposal._id);
                                setBidAmount(String(proposal.bidAmount));
                                setProposalText(proposal.coverLetter || proposal.message);
                                setProposalDuration(`${proposal.estimatedDays || proposal.timeline || ""}`);
                                // Normalize milestones to handle legacy data shape (duration as string, amount: 0, etc.) gracefully
                                const normalized = (proposal.milestones || []).map((m: any) => {
                                    const parseDays = (days: any, duration: any) => {
                                        if (typeof days === 'number' && !isNaN(days) && days > 0) return days;
                                        const num = Number(days);
                                        if (!isNaN(num) && num > 0) return num;
                                        const str = String(duration || "").trim();
                                        const match = str.match(/\d+/);
                                        if (match) {
                                            const parsed = parseInt(match[0], 10);
                                            if (parsed > 0) return parsed;
                                        }
                                        return 1;
                                    };
                                    return {
                                        title: m.title || "",
                                        amount: Math.max(1, Math.floor(Number(m.amount) || 1)),
                                        durationDays: parseDays(m.durationDays, m.duration)
                                    };
                                });
                                setMilestones(normalized);
                                setIsProposalModalOpen(true);
                            }}
                            onWithdraw={() => setIsWithdrawModalOpen(true)}
                        />
                    ) : (
                        <SellerOverview
                            sellerProfile={sellerProfile}
                            analytics={analytics}
                            myProposals={myProposals}
                            ordersData={ordersRaw}
                            ordersLoading={ordersLoading}
                            gigs={gigs}
                            chartTab={chartTab}
                            setChartTab={setChartTab}
                            session={session}
                            onSelectProposal={(proposal) => setSelectedProposal(proposal)}
                            activeTab={activeTab}
                            setActiveTab={setActiveTab}
                        />
                    )}
                </motion.div>
            </div>

            <ProposalModal
                isOpen={isProposalModalOpen}
                onClose={() => setIsProposalModalOpen(false)}
                project={selectedProject}
                isEditProposal={isEditProposal}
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
                onSubmit={handleProposalUpdate}
            />

            {/* Withdraw Confirmation Modal */}
            <AnimatePresence>
                {isWithdrawModalOpen && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                        <motion.div 
                            initial={{ opacity: 0 }} 
                            animate={{ opacity: 1 }} 
                            exit={{ opacity: 0 }} 
                            onClick={() => setIsWithdrawModalOpen(false)} 
                            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" 
                        />
                        <motion.div 
                            initial={{ opacity: 0, scale: 0.95, y: 10 }} 
                            animate={{ opacity: 1, scale: 1, y: 0 }} 
                            exit={{ opacity: 0, scale: 0.95, y: 10 }} 
                            className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden p-6 sm:p-8 border border-slate-100"
                        >
                            <div className="w-12 h-12 bg-rose-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-rose-100">
                                <AlertCircle size={24} className="text-rose-500" />
                            </div>
                            <h3 className="text-lg font-bold text-[#0F172A] text-center mb-2">Withdraw Proposal?</h3>
                            <p className="text-xs text-slate-500 text-center leading-relaxed mb-6">
                                Are you sure you want to withdraw your proposal for this project? This action cannot be undone.
                            </p>
                            <div className="flex gap-3">
                                <button 
                                    onClick={() => setIsWithdrawModalOpen(false)}
                                    className="flex-1 h-10 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-all cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button 
                                    onClick={handleWithdraw}
                                    disabled={withdrawProposalMutation.isPending}
                                    className="flex-1 h-10 bg-rose-600 text-white rounded-xl text-xs font-bold shadow-md hover:bg-rose-700 transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center"
                                >
                                    {withdrawProposalMutation.isPending ? "Withdrawing..." : "Yes, Withdraw"}
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}