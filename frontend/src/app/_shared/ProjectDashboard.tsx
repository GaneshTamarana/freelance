"use client";

import React, { useState } from "react";
import {
  Link as LinkIcon, ArrowLeft, User, Users, ShieldCheck, Clock, MapPin,
  CheckCircle2, MessageSquare, Briefcase, Paperclip, ChevronRight, X,
  Star, FileText, Shield, Info, CreditCard, Send, ArrowRight, ExternalLink,
  DollarSign, Sparkles, Copy, AlertCircle, Bookmark, MessageCircle, Download,
  MoreVertical, MoreHorizontal, Edit3, Sliders, Trash2, PauseCircle, Layers, Folder, Share2
} from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";

import { freelanceApi } from "@/lib/freelance-api";
import { useSession } from "next-auth/react";
import { useProject } from "@/hooks/freelance/useProjects";
import { useProjectProposals, useMyProposals, useSubmitProposal } from "@/hooks/freelance/useProposals";
import { useOrders } from "@/hooks/freelance/useOrders";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { ProjectDashboardSkeleton } from "@/components/skeletons/variants/ProjectDashboardSkeleton";
import ComposeMessageModal from "@/components/messaging/ComposeMessageModal";
import ConfirmationModal from "@/components/ui/ConfirmationModal";
import UserAvatar from "@/components/ui/UserAvatar";

export default function ProjectDashboard({ projectId }: { projectId?: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: session } = useSession();
  const currentUserId = (session?.user as any)?.id || (session?.user as any)?._id;

  const [activeTab, setActiveTab] = useState<'overview' | 'proposals' | 'competition'>('overview');
  const [newOrderId, setNewOrderId] = useState<string | null>(null);

  const [isComposeModalOpen, setIsComposeModalOpen] = useState(false);
  const [composeRecipient, setComposeRecipient] = useState<{ id: string; name: string }>({ id: "", name: "" });

  const handleOpenProposalCheckout = (prop: any) => {
    router.push(`/client/checkout/${prop._id}?type=proposal`);
  };

  const [proposalText, setProposalText] = useState("");
  const [bidAmount, setBidAmount] = useState("");
  const [proposalDuration, setProposalDuration] = useState("7 Days");
  const [isSaved, setIsSaved] = useState(false);
  const [isActionsDropdownOpen, setIsActionsDropdownOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const { data: project, isLoading: projectLoading, error: projectError } = useProject(projectId || "");
  const isClient = (typeof project?.clientId === 'object' ? project.clientId?._id : project?.clientId) === currentUserId;

  const { data: projectProposals, isLoading: proposalsLoading } = useProjectProposals(projectId || "");
  const { data: myProposals } = useMyProposals({ enabled: !isClient && !!projectId });

  const proposals = isClient ? (Array.isArray(projectProposals) ? projectProposals : (projectProposals as any)?.data || []) : [];

  const actualHiredProposal = React.useMemo(() => {
    return (proposals || []).find((p: any) => {
      const s = (p.status || "").toLowerCase();
      if (s === "accepted" || s === "hired") return true;
      if (project?.status === "awarded" && project?.awardedFreelancerId) {
        const fId = p.freelancerId?._id || p.freelancerId?.id || p.freelancerId;
        return String(fId) === String(project.awardedFreelancerId);
      }
      return false;
    });
  }, [proposals, project]);

  const hiredProposalId = actualHiredProposal?._id || null;

  const { data: clientOrdersData } = useOrders(isClient ? 'client' : 'seller');
  const matchingOrder = React.useMemo(() => {
    const orders = clientOrdersData?.data || [];
    return orders.find((o: any) =>
      (o.projectId?._id === projectId) || (o.projectId === projectId) ||
      (hiredProposalId && (o.proposalId?._id === hiredProposalId || o.proposalId === hiredProposalId))
    );
  }, [clientOrdersData, projectId, hiredProposalId]);

  const activeOrderId = matchingOrder?._id || matchingOrder?.id || null;
  const isAwardedOrHired = project?.status === 'awarded' || project?.status === 'in_progress' || project?.status === 'assigned' || project?.status === 'completed' || !!hiredProposalId;

  const submitProposalMutation = useSubmitProposal(projectId || "");

  const hasProposed = !isClient && !!myProposals?.find((pr: any) => {
    const pId = pr.projectId?._id || pr.projectId?.id || pr.projectId;
    const status = (pr.status || '').toLowerCase();
    return (String(pId) === String(projectId)) && status !== 'withdrawn' && status !== 'rejected' && status !== 'declined';
  });

  React.useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    document.body.appendChild(script);
    return () => {
      if (document.body.contains(script)) {
        document.body.removeChild(script);
      }
    };
  }, []);

  React.useEffect(() => {
    if (project && !isClient && !bidAmount) {
      setBidAmount(String(project.budgetMin || ""));
    }
  }, [project, isClient]);

  // Clean any legacy mock localStorage keys and load Saved Project status
  React.useEffect(() => {
    if (typeof window !== "undefined" && projectId) {
      localStorage.removeItem("hired_proposal_" + projectId);
      localStorage.removeItem("project_hired_" + projectId);

      const savedRaw = localStorage.getItem("saved_projects");
      if (savedRaw && savedRaw.trim() && savedRaw !== "undefined") {
        try {
          const savedList = JSON.parse(savedRaw);
          if (Array.isArray(savedList)) {
            setIsSaved(savedList.some((p: any) => (p._id || p.id) === projectId));
          }
        } catch (e) {
          console.error("Failed to parse saved projects", e);
        }
      }
    }
  }, [projectId]);

  const handleToggleSave = () => {
    if (!project) return;
    const savedRaw = localStorage.getItem("saved_projects");
    let savedList: any[] = [];
    if (savedRaw && savedRaw.trim() && savedRaw !== "undefined") {
      try {
        savedList = JSON.parse(savedRaw);
        if (!Array.isArray(savedList)) savedList = [];
      } catch (e) {
        savedList = [];
      }
    }

    const projectKey = project._id || (project as any).id;
    const index = savedList.findIndex((p: any) => (p._id || p.id) === projectKey);

    if (index > -1) {
      savedList.splice(index, 1);
      setIsSaved(false);
      toast.success("Project removed from saved list");
    } else {
      savedList.push(project);
      setIsSaved(true);
      toast.success("Project saved successfully!");
    }

    localStorage.setItem("saved_projects", JSON.stringify(savedList));
  };

  if (projectLoading) {
    return <ProjectDashboardSkeleton />;
  }

  if (projectError || !project) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FBFCFF]">
        <div className="text-xl font-bold text-gray-500">Project brief not found</div>
      </div>
    );
  }

  const resolveFileUrl = (url: string) => {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:') || url.startsWith('data:')) {
      return url;
    }
    const backendBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
    const hostBase = backendBase.replace(/\/api\/?$/, '');
    const cleanPath = url.startsWith('/') ? url : `/${url}`;
    return `${hostBase}${cleanPath}`;
  };

  const handleDownloadFile = (url: string, fileName?: string) => {
    if (!url) {
      toast.error("File URL is unavailable");
      return;
    }
    const fullUrl = resolveFileUrl(url);
    fetch(fullUrl)
      .then(async (res) => {
        const blob = await res.blob();
        let mimeType = blob.type;
        
        // If type is generic octet-stream, try to guess from magic bytes for PDF
        if (!mimeType || mimeType === 'application/octet-stream' || mimeType === 'binary/octet-stream') {
          const arr = new Uint8Array(await blob.slice(0, 5).arrayBuffer());
          // PDF magic bytes: %PDF- (37 80 68 70 45)
          if (arr[0] === 0x25 && arr[1] === 0x50 && arr[2] === 0x44 && arr[3] === 0x46 && arr[4] === 0x2D) {
            mimeType = 'application/pdf';
          }
          // DOCX magic bytes: PK (50 4B)
          else if (arr[0] === 0x50 && arr[1] === 0x4B && arr[2] === 0x03 && arr[3] === 0x04) {
             mimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
          }
        }

        const blobUrl = URL.createObjectURL(blob);
        const link = document.createElement("a");
        
        let finalFileName = fileName || "attachment";
        if (!finalFileName.includes('.')) {
          let ext = "";
          if (mimeType === "application/pdf") ext = ".pdf";
          else if (mimeType === "application/msword") ext = ".doc";
          else if (mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") ext = ".docx";
          else if (mimeType === "image/jpeg") ext = ".jpg";
          else if (mimeType === "image/png") ext = ".png";
          else if (mimeType === "image/webp") ext = ".webp";
          else if (mimeType === "image/svg+xml") ext = ".svg";
          else if (mimeType === "text/csv") ext = ".csv";
          else if (mimeType.startsWith("video/")) ext = "." + mimeType.split("/")[1];
          
          if (ext) finalFileName += ext;
        }

        link.href = blobUrl;
        link.download = finalFileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(blobUrl);
        toast.success("Downloading attachment...");
      })  
      .catch(() => {
        window.open(fullUrl, '_blank');
        toast.info("Opening file in new tab...");
      });
  };

  const handleShareProject = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      toast.success("Project link copied to clipboard!");
    }
  };

  const handleTogglePauseProject = async () => {
    if (!project) return;
    try {
      const isCurrentlyPaused = project.status === 'paused';
      const newStatus = isCurrentlyPaused ? 'open' : 'paused';
      await freelanceApi.updateProject(projectId || project._id, { status: newStatus });
      queryClient.invalidateQueries({ queryKey: ['project', projectId || project._id] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      toast.success(isCurrentlyPaused ? "Project resumed successfully" : "Project paused successfully");
      setIsActionsDropdownOpen(false);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || "Failed to update project status");
    }
  };

  const handleDuplicateProject = async () => {
    if (!project) return;
    try {
      const newProjectData = {
        title: `${project.title} (Copy)`,
        description: project.description,
        category: project.category,
        budgetMin: project.budgetMin,
        budgetMax: project.budgetMax,
        durationDays: project.durationDays,
        skillsRequired: project.skillsRequired || [],
        attachments: project.attachments || [],
        links: project.links || [],
      };
      const created = await freelanceApi.createProject(newProjectData);
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      toast.success("Project duplicated successfully!");
      const newId = created?._id || (created as any)?.id;
      if (newId) router.push(`/client/projects/${newId}`);
      setIsActionsDropdownOpen(false);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || "Failed to duplicate project");
    }
  };

  const handleDeleteProject = () => {
    if (!project) return;
    setIsDeleteDialogOpen(true);
  };

  const confirmDeleteProject = async () => {
    if (!project) return;
    try {
      setIsDeleting(true);
      await freelanceApi.deleteProject(projectId || project._id);
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      toast.success("Project deleted successfully");
      setIsDeleteDialogOpen(false);
      router.push("/client/projects");
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || "Failed to delete project");
    } finally {
      setIsDeleting(false);
    }
  };

  const getDaysAgo = (dateStr: string | undefined) => {
    if (!dateStr) return "Just now";
    const days = Math.floor((new Date().getTime() - new Date(dateStr).getTime()) / (1000 * 60 * 60 * 24));
    if (days === 0) return "Today";
    if (days === 1) return "1 day ago";
    return `${days} days ago`;
  };

  return (
    <div className="min-h-screen bg-slate-50/70 dark:bg-zinc-950 text-[#0A0A0A] dark:text-zinc-100 font-plus-jakarta pb-24">
      <div className="w-[90%] max-w-[1440px] mx-auto pt-3 sm:pt-4 pb-16 px-2 sm:px-4 md:px-6 space-y-3">

        {/* Standalone Detached Top Breadcrumb */}
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-500 dark:text-zinc-400">
          <Link
            href="/client/projects"
            className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
          >
            Projects
          </Link>
          <span className="text-slate-400 font-normal">/</span>
          <span className="text-slate-900 dark:text-zinc-100 font-bold">
            Overview
          </span>
        </div>

        {/* ── 2-COLUMN MAIN CONTENT GRID ── */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-8 items-start">

          {/* ── LEFT COLUMN: PAGE HEADER + MASTER CONTENT CARD ── */}
          <div className="space-y-6">

            {/* ── UNBOXED MINIMAL COMPACT PAGE HEADER ── */}
            <div className="pb-4 border-b border-slate-200/80 dark:border-zinc-800 flex flex-col gap-2.5">

              {/* Top Row: Category Pill, Timing, Share & Edit Buttons */}
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 text-body-sm font-semibold text-slate-700 dark:text-zinc-300">
                    <Folder size={15} className="text-slate-400 dark:text-zinc-500 shrink-0" />
                    <span>{project.category || "Programming & Tech"}</span>
                  </div>
                  <span className="text-slate-300 dark:text-zinc-700">·</span>
                  <span className="text-body-sm text-slate-500 dark:text-zinc-400 font-medium">
                    Posted {getDaysAgo(project.createdAt)}
                  </span>
                  <span className="text-slate-300 dark:text-zinc-700">·</span>
                  <span className="text-body-sm text-slate-500 dark:text-zinc-400 font-medium">
                    {project.durationDays} days left
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={handleShareProject}
                    className="w-9 h-9 flex items-center justify-center bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800/80 shadow-2xs transition-all cursor-pointer shrink-0"
                    title="Share Project"
                  >
                    <Share2 size={16} className="text-slate-700 dark:text-zinc-300" />
                  </button>

                  {isClient && !isAwardedOrHired && project.status !== 'awarded' && project.status !== 'closed' && project.status !== 'completed' && (
                    <button
                      onClick={() => router.push(`/client/projects/edit?project=${projectId || project._id}`)}
                      className="h-9 px-3.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg text-xs font-bold text-slate-800 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800/80 shadow-2xs flex items-center gap-1.5 transition-all cursor-pointer shrink-0"
                    >
                      <Edit3 size={14} className="text-indigo-600 dark:text-indigo-400" />
                      <span>Edit Project</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Page Title (H1) */}
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-zinc-50 tracking-tight leading-snug break-words break-all">
                {project.title}
              </h1>

              {/* 4 Metadata Cards Grid (Light Tinted Surface Hierarchy) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-1">
                {/* 1. BUDGET */}
                <div className="bg-purple-50/50 dark:bg-purple-950/20 p-4 rounded-xl border border-purple-100/80 dark:border-purple-900/30 shadow-2xs flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-purple-100 dark:bg-purple-900/50 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                    <DollarSign size={18} strokeWidth={2.5} />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-purple-600/70 dark:text-purple-400/70 block mb-0.5">
                      BUDGET
                    </span>
                    <span className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-zinc-100 font-mono truncate block">
                      ₹{project.budgetMin?.toLocaleString()} - ₹{project.budgetMax?.toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* 2. DURATION */}
                <div className="bg-amber-50/50 dark:bg-amber-950/20 p-4 rounded-xl border border-amber-100/80 dark:border-amber-900/30 shadow-2xs flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900/50 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <Clock size={18} strokeWidth={2.5} />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-600/70 dark:text-amber-400/70 block mb-0.5">
                      DURATION
                    </span>
                    <span className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-zinc-100 truncate block">
                      {project.durationDays} Days
                    </span>
                  </div>
                </div>

                {/* 3. VACANCIES */}
                <div className="bg-emerald-50/50 dark:bg-emerald-950/20 p-4 rounded-xl border border-emerald-100/80 dark:border-emerald-900/30 shadow-2xs flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <Users size={18} strokeWidth={2.5} />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-600/70 dark:text-emerald-400/70 block mb-0.5">
                      VACANCIES
                    </span>
                    <span className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-zinc-100 truncate block">
                      {project.vacancies ?? project.freelancersNeeded ?? project.noOfVacancies ?? 1} Open
                    </span>
                  </div>
                </div>

                {/* 4. TYPE */}
                <div className="bg-indigo-50/50 dark:bg-indigo-950/20 p-4 rounded-xl border border-indigo-100/80 dark:border-indigo-900/30 shadow-2xs flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                    <Briefcase size={18} strokeWidth={2.5} />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-600/70 dark:text-indigo-400/70 block mb-0.5">
                      TYPE
                    </span>
                    <span className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-zinc-100 truncate block">
                      Fixed Price
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* UNIFIED MASTER CONTENT CARD CONTAINER */}
            <div id="master-content-tabs" className="bg-white dark:bg-zinc-900 rounded-xl p-5 sm:p-6 border border-slate-200/80 dark:border-zinc-800 shadow-2xs space-y-6">

              {/* Standard Tab Selector Navigation inside Card Header */}
              <div className="flex items-center gap-6 border-b border-slate-100 dark:border-zinc-800 pb-3">
                {[
                  { id: 'overview', label: 'Overview' },
                  { id: isClient ? 'proposals' : 'competition', label: isClient ? 'Proposals' : 'Competition' }
                ].map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as 'overview' | 'proposals' | 'competition')}
                    className={`pb-2 text-sm font-bold transition-all cursor-pointer flex items-center gap-2 border-b-2 ${activeTab === tab.id
                      ? 'border-indigo-600 dark:border-indigo-400 text-indigo-600 dark:text-indigo-400'
                      : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-zinc-300'
                      }`}
                  >
                    <span>{tab.label}</span>
                    {tab.id === 'proposals' && (
                      <span className="px-2 py-0.5 rounded-full text-xs font-mono font-bold bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800/60">
                        {proposals?.length || 0}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              <AnimatePresence mode="wait">
                {activeTab === 'overview' && (
                  <motion.div
                    key="overview-tab"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="space-y-8"
                  >
                    {/* 1. Project Description Section */}
                    <div className="space-y-4">
                      <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-zinc-100 border-b border-slate-100 dark:border-zinc-800 pb-3">
                        Project Description
                      </h3>
                      <div
                        className="text-slate-700 dark:text-zinc-300 font-normal leading-relaxed text-sm sm:text-base space-y-3 break-words break-all [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:my-2 [&_li]:my-1.5 [&_code]:bg-slate-100 dark:[&_code]:bg-zinc-800 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:font-mono [&_code]:text-xs [&_code]:text-indigo-600 dark:[&_code]:text-indigo-400 [&_pre]:bg-slate-900 [&_pre]:text-slate-100 [&_pre]:p-3 [&_pre]:rounded-lg [&_pre]:my-2"
                        dangerouslySetInnerHTML={{ __html: project.description }}
                      />
                    </div>

                    {/* 2. Dedicated Skills & Technologies Section */}
                    <div className="pt-2 border-t border-slate-100 dark:border-zinc-800 space-y-3.5">
                      <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-zinc-100 border-b border-slate-100 dark:border-zinc-800 pb-3">
                        Skills & Technologies
                      </h3>
                      <div className="flex flex-wrap gap-2.5 pt-1">
                        {project.skillsRequired?.map((skill: string) => (
                          <span
                            key={skill}
                            className="px-3.5 py-1.5 bg-slate-100 dark:bg-zinc-800/90 border border-slate-200/80 dark:border-zinc-700/80 text-xs sm:text-sm font-bold text-slate-800 dark:text-zinc-200 rounded-lg shadow-2xs hover:border-indigo-300 transition-colors"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* 2. Proposed Payment Milestones Table Section */}
                    <div className="pt-2 border-t border-slate-100 dark:border-zinc-800 space-y-4">
                      <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-zinc-100 border-b border-slate-100 dark:border-zinc-800 pb-3">
                        Milestones
                      </h3>

                      {(() => {
                        const actualMilestones = (actualHiredProposal?.milestones?.length ? actualHiredProposal.milestones : (project?.milestones?.length ? project.milestones : []));
                        if (actualMilestones.length > 0) {
                          return (
                            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 overflow-hidden shadow-2xs">
                              <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                  <thead>
                                    <tr className="bg-slate-50/80 dark:bg-zinc-900/80 border-b border-slate-200/80 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 font-bold">
                                      <th scope="col" className="py-3.5 px-4 w-[35%] font-bold text-xs sm:text-sm uppercase tracking-wider text-slate-700 dark:text-zinc-300">Milestone</th>
                                      <th scope="col" className="py-3.5 px-4 w-[40%] font-bold text-xs sm:text-sm uppercase tracking-wider text-slate-700 dark:text-zinc-300">Description</th>
                                      <th scope="col" className="py-3.5 px-4 w-[12.5%] font-bold text-xs sm:text-sm uppercase tracking-wider text-slate-700 dark:text-zinc-300">Payment</th>
                                      <th scope="col" className="py-3.5 px-4 w-[12.5%] font-bold text-xs sm:text-sm uppercase tracking-wider text-slate-700 dark:text-zinc-300">Due</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
                                    {actualMilestones.map((m: any, idx: number) => {
                                      const title = m.title || `Milestone ${idx + 1}`;
                                      const description = m.description || m.deliverables || "Deliverable submission & verification.";
                                      const payment = m.amount ? `₹${m.amount.toLocaleString()}` : (m.paymentPercentage ? `${m.paymentPercentage}%` : `Phase ${idx + 1}`);
                                      const due = m.durationDays ? `${m.durationDays} Days` : (m.dueDays ? `Day ${m.dueDays}` : `Phase ${idx + 1}`);
                                      return (
                                        <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/40 transition-colors">
                                          <td className="py-4 px-4 font-bold text-sm text-slate-900 dark:text-zinc-100">
                                            <span className="inline-block w-6 text-indigo-600 dark:text-indigo-400 font-mono text-sm">{idx + 1}</span>
                                            <span>{title}</span>
                                          </td>
                                          <td className="py-4 px-4 text-xs sm:text-sm text-slate-600 dark:text-zinc-300 font-medium leading-relaxed">
                                            {description}
                                          </td>
                                          <td className="py-4 px-4 font-mono font-bold text-sm text-slate-900 dark:text-zinc-100">
                                            {payment}
                                          </td>
                                          <td className="py-4 px-4 font-mono font-bold text-sm text-slate-900 dark:text-zinc-100">
                                            {due}
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          );
                        }

                        return (
                          <div className="p-5 bg-slate-50/70 dark:bg-zinc-800/40 rounded-xl border border-slate-200/80 dark:border-zinc-800/80 text-center space-y-1">
                            <p className="text-xs sm:text-sm font-bold text-slate-800 dark:text-zinc-200">
                              No payment milestones have been specified for this project brief.
                            </p>
                            <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium">
                              Payment will be released in full upon final project completion and deliverable approval.
                            </p>
                          </div>
                        );
                      })()}
                    </div>

                    {/* 3. Attachments & Links Section */}
                    <div className="pt-2 border-t border-slate-100 dark:border-zinc-800 space-y-4">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-zinc-100 border-b border-slate-100 dark:border-zinc-800 pb-3">
                        Attachments & Links
                      </h3>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {project.attachments?.map((fileItem: any, idx: number) => {
                          const fileUrl = typeof fileItem === 'string' ? fileItem : fileItem?.url || fileItem?.fileUrl || '';
                          const fileName = typeof fileItem === 'object' && fileItem?.name ? fileItem.name : (fileUrl.includes('/') ? fileUrl.split('/').pop()?.split('?')[0] : (fileUrl || `Attachment_${idx + 1}`));
                          return (
                            <div
                              key={`file-${idx}`}
                              onClick={() => handleDownloadFile(fileUrl, fileName)}
                              className="flex items-center justify-between p-3.5 bg-slate-50/60 dark:bg-zinc-800/50 border border-slate-200/80 dark:border-zinc-800 hover:border-indigo-300 rounded-xl group transition-all cursor-pointer shadow-2xs"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="w-9 h-9 bg-rose-50 dark:bg-rose-950/30 text-rose-500 rounded-lg flex items-center justify-center shrink-0">
                                  <FileText size={16} />
                                </div>
                                <div className="min-w-0">
                                  <div className="text-xs font-bold text-slate-900 dark:text-zinc-100 truncate max-w-[160px]">
                                    {fileName}
                                  </div>
                                  <span className="text-[10px] font-medium text-slate-500 dark:text-zinc-400">
                                    Project Attachment
                                  </span>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDownloadFile(fileUrl, fileName);
                                }}
                                className="w-7 h-7 rounded-full bg-white dark:bg-zinc-800 text-slate-400 group-hover:text-indigo-600 transition-colors flex items-center justify-center shadow-2xs cursor-pointer"
                                title="Download File"
                              >
                                <Download size={13} />
                              </button>
                            </div>
                          );
                        })}

                        {project.links?.map((link: string, idx: number) => (
                          <div
                            key={`link-${idx}`}
                            onClick={() => window.open(link, '_blank')}
                            className="flex items-center justify-between p-3.5 bg-slate-50/60 dark:bg-zinc-800/50 border border-slate-200/80 dark:border-zinc-800 hover:border-indigo-300 rounded-xl group transition-all cursor-pointer shadow-2xs"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-9 h-9 bg-indigo-50 dark:bg-indigo-950/30 text-indigo-500 rounded-lg flex items-center justify-center shrink-0">
                                <LinkIcon size={16} />
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-indigo-600 dark:text-indigo-400 truncate max-w-[160px]">
                                  {link}
                                </div>
                                <span className="text-[10px] font-medium text-slate-500 dark:text-zinc-400">
                                  External Reference
                                </span>
                              </div>
                            </div>
                            <button className="w-7 h-7 rounded-full bg-white dark:bg-zinc-800 text-slate-400 group-hover:text-indigo-600 transition-colors flex items-center justify-center shadow-2xs">
                              <ExternalLink size={13} />
                            </button>
                          </div>
                        ))}

                        {(!project.attachments?.length && !project.links?.length) && (
                          <div className="col-span-full py-8 px-6 bg-slate-50/40 dark:bg-zinc-800/30 rounded-xl border border-dashed border-slate-200 dark:border-zinc-800 text-center flex flex-col items-center justify-center gap-1.5">
                            <Paperclip className="text-slate-400" size={22} />
                            <span className="text-xs font-medium text-slate-500 dark:text-zinc-400">
                              No files or resources uploaded
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* Bidding / Proposal Submission Form for Freelancers */}
                {!isClient && !hasProposed && activeTab === 'overview' && (
                  <div id="proposal-form" className="bg-white dark:bg-zinc-900 rounded-xl p-5 sm:p-6 border border-slate-200/80 dark:border-zinc-800 shadow-2xs space-y-6 mt-6">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-zinc-100 flex items-center gap-2 border-b border-slate-100 dark:border-zinc-800 pb-3">
                      <Send size={14} className="rotate-[-20deg]" />
                      <span>Submit Proposal</span>
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div className="space-y-1.5">
                        <label className="text-[9.5px] font-black uppercase tracking-widest text-slate-450">
                          Your Bid Amount (₹)
                        </label>
                        <div className="relative">
                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-extrabold text-sm">₹</span>
                          <input
                            type="number"
                            value={bidAmount}
                            onChange={(e) => setBidAmount(e.target.value)}
                            placeholder="5000"
                            className="w-full h-11 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 pl-8 pr-4 rounded-xl text-xs font-bold focus:outline-none focus:border-indigo-500"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[9.5px] font-black uppercase tracking-widest text-slate-450">
                          Estimated Delivery Days
                        </label>
                        <select
                          value={proposalDuration}
                          onChange={(e) => setProposalDuration(e.target.value)}
                          className="w-full h-11 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 px-4 rounded-xl text-xs font-bold focus:outline-none focus:border-indigo-500"
                        >
                          <option>3 Days</option>
                          <option>7 Days</option>
                          <option>14 Days</option>
                          <option>30 Days</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[9.5px] font-black uppercase tracking-widest text-slate-450">
                        Cover Letter
                      </label>
                      <textarea
                        value={proposalText}
                        onChange={(e) => setProposalText(e.target.value)}
                        placeholder="Introduce yourself and describe why you're the best fit for this project brief..."
                        rows={5}
                        className="w-full p-4 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs font-medium focus:outline-none focus:border-indigo-500 resize-none leading-relaxed"
                      />
                    </div>

                    <div className="flex justify-end pt-2">
                      <button
                        onClick={async () => {
                          if (!proposalText || !bidAmount) return;
                          try {
                            await submitProposalMutation.mutateAsync({
                              coverLetter: proposalText,
                              bidAmount: Number(bidAmount),
                              estimatedDays: parseInt(proposalDuration)
                            });
                            toast.success("Proposal submitted successfully!");
                          } catch (err) {
                            toast.error("Failed to submit proposal");
                          }
                        }}
                        disabled={submitProposalMutation.isPending || !proposalText || !bidAmount}
                        className="px-8 py-3.5 bg-indigo-600 text-white rounded-xl text-[10px] font-bold uppercase tracking-widest hover:bg-indigo-750 shadow-md transition-all active:scale-95 disabled:opacity-50 flex items-center gap-2 cursor-pointer"
                      >
                        {submitProposalMutation.isPending ? (
                          <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                        ) : (
                          <Send size={12} className="rotate-[-20deg]" />
                        )}
                        <span>Submit Proposal</span>
                      </button>
                    </div>
                  </div>
                )}

                {activeTab === 'competition' && (
                  <motion.div
                    key="competition-tab"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="space-y-6"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      {[
                        { label: "Proposals Count", val: "20 to 50" },
                        { label: "Invites Dispatched", val: "12" }
                      ].map((stat, i) => (
                        <div key={i} className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-slate-150/60 dark:border-zinc-800 shadow-xs">
                          <span className="text-[9.5px] font-bold uppercase tracking-widest text-slate-400 block mb-2">{stat.label}</span>
                          <span className="text-xl sm:text-2xl font-black text-slate-850 dark:text-zinc-100">{stat.val}</span>
                        </div>
                      ))}
                    </div>

                    <div className="bg-indigo-50/20 dark:bg-indigo-950/15 border-l-4 border-indigo-500 rounded-r-2xl p-6 flex items-start gap-4">
                      <ShieldCheck size={20} className="text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                      <div className="space-y-1.5">
                        <h4 className="text-[13px] font-black text-slate-900 dark:text-indigo-400 uppercase tracking-wide">
                          Proposal Privacy Protected
                        </h4>
                        <p className="text-[11.5px] text-slate-650 dark:text-zinc-450 leading-relaxed font-medium">
                          To maintain a fair marketplace process, individual proposal texts, attachments, and bid values are kept strictly hidden. Only the client owns review permissions.
                        </p>
                      </div>
                    </div>
                  </motion.div>
                )}

                {activeTab === 'proposals' && isClient && (
                  <motion.div
                    key="proposals-tab"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="space-y-6"
                  >
                    {proposals.length === 0 ? (
                      <div className="bg-white dark:bg-zinc-900 rounded-3xl p-16 border border-dashed border-slate-200 dark:border-zinc-800 flex flex-col items-center justify-center text-center gap-3">
                        <Star size={28} className="text-slate-300" />
                        <h4 className="text-[14px] font-black text-slate-800 dark:text-zinc-200 uppercase tracking-wider">
                          No proposals yet
                        </h4>
                        <p className="text-xs font-semibold text-slate-450 dark:text-zinc-500 max-w-[320px] leading-relaxed">
                          Freelancers haven't submitted bids for this project brief yet. Incoming proposals will display here.
                        </p>
                      </div>
                    ) : (
                      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-150/60 dark:border-zinc-800/80 shadow-xs divide-y divide-slate-100 dark:divide-zinc-800">
                        {(proposals || []).map((prop: any) => {
                          const name = `${prop.freelancerId?.firstName || ''} ${prop.freelancerId?.lastName || ''}`.trim() || 'Freelancer';
                          const initials = `${prop.freelancerId?.firstName?.[0] || ''}${prop.freelancerId?.lastName?.[0] || ''}`.toUpperCase();
                          const colors = ['bg-blue-500', 'bg-purple-500', 'bg-emerald-500', 'bg-rose-500', 'bg-amber-500', 'bg-indigo-500'];
                          const hash = name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
                          const bgColor = colors[hash % colors.length];
                          const isThisHired = hiredProposalId === prop._id;
                          const isOtherHired = hiredProposalId && !isThisHired;
                          const cardBg = isThisHired ? "bg-emerald-50/40 border-emerald-100" : isOtherHired ? "opacity-60 bg-white" : "bg-white hover:bg-slate-50/50";

                          return (
                            <div key={prop._id} className={`p-4 sm:p-5 flex flex-col sm:flex-row gap-4 transition-colors ${cardBg} dark:bg-transparent`}>
                              {/* Left Side: Avatar */}
                              <div className="shrink-0">
                                <Link
                                  href={`/profile/seller/${prop.freelancerId?._id || prop.freelancerId}`}
                                  className="block hover:opacity-90 transition-opacity cursor-pointer"
                                >
                                  <UserAvatar
                                    src={prop.freelancerId?.avatar || prop.freelancerId?.image}
                                    name={name}
                                    size="md"
                                    shape="rounded"
                                    className="w-12 h-12 shadow-2xs border border-slate-200 dark:border-zinc-800"
                                  />
                                </Link>
                              </div>

                              {/* Middle: Info, Bio, Skills, Buttons */}
                              <div className="flex-1 min-w-0 flex flex-col justify-between">
                                <div>
                                  <div className="mb-0.5 flex items-center flex-wrap gap-2">
                                    <Link
                                      href={`/profile/seller/${prop.freelancerId?._id || prop.freelancerId}`}
                                      className="group inline-flex items-center gap-1.5 cursor-pointer"
                                    >
                                      <h4 className="text-[15px] font-bold text-slate-900 dark:text-zinc-100 group-hover:text-blue-600 transition-colors">
                                        {name}
                                      </h4>
                                    </Link>
                                    {hiredProposalId === prop._id && (
                                      <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-[9px] font-bold uppercase tracking-widest rounded-full">
                                        Hired
                                      </span>
                                    )}
                                    {hiredProposalId && hiredProposalId !== prop._id && (
                                      <span className="px-2 py-0.5 bg-slate-100 text-slate-500 text-[9px] font-bold uppercase tracking-widest rounded-full">
                                        Not Selected
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-0.5">
                                    {prop.freelancerId?.professionalHeadline || "Freelancer"}
                                  </p>

                                  {/* Rating & Job Success */}
                                  {(prop.freelancerId?.rating || prop.freelancerId?.jobSuccessScore) && (
                                    <div className="flex items-center gap-2 mt-2">
                                      {prop.freelancerId?.rating && (
                                        <div className="flex items-center gap-1">
                                          <div className="flex text-amber-400 gap-0.5">
                                            {[...Array(5)].map((_, i) => (
                                              <Star key={i} size={11} className={i < Math.floor(prop.freelancerId.rating) ? "fill-amber-400" : "fill-slate-200 text-slate-200"} />
                                            ))}
                                          </div>
                                          <span className="text-[11px] font-bold text-slate-600 ml-1">
                                            {prop.freelancerId.rating} {prop.freelancerId.reviewCount ? `(${prop.freelancerId.reviewCount} reviews)` : ''}
                                          </span>
                                        </div>
                                      )}
                                      {prop.freelancerId?.rating && prop.freelancerId?.jobSuccessScore && (
                                        <span className="text-[10px] font-black text-slate-300 dark:text-zinc-600">•</span>
                                      )}
                                      {prop.freelancerId?.jobSuccessScore && (
                                        <span className="text-[10px] font-black text-emerald-600 dark:text-emerald-500 tracking-wider">
                                          {prop.freelancerId.jobSuccessScore}% Job Success
                                        </span>
                                      )}
                                    </div>
                                  )}

                                  {/* Bio / Description */}
                                  <div className="text-[12.5px] font-medium text-slate-500 dark:text-zinc-400 leading-relaxed line-clamp-2 mt-2.5 pr-4">
                                    {prop.coverLetter?.replace(/[#*`~_]/g, '')}
                                  </div>

                                  {/* Skills */}
                                  {prop.freelancerId?.skills && prop.freelancerId.skills.length > 0 && (
                                    <div className="flex flex-wrap gap-1.5 mt-3">
                                      {prop.freelancerId.skills.slice(0, 5).map((skill: string, sIdx: number) => (
                                        <span key={sIdx} className="px-2.5 py-1 bg-blue-50/70 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 text-[9.5px] font-black capitalize tracking-wide rounded-full">
                                          {skill}
                                        </span>
                                      ))}
                                      {prop.freelancerId.skills.length > 5 && (
                                        <span className="px-2.5 py-1 bg-slate-50 dark:bg-zinc-800 text-slate-500 text-[9.5px] font-black capitalize tracking-wide rounded-full">
                                          +{prop.freelancerId.skills.length - 5}
                                        </span>
                                      )}
                                    </div>
                                  )}

                                  {/* Buttons */}
                                  <div className="flex items-center gap-3 mt-4">
                                    {isThisHired ? (
                                      <button className="h-8 px-4 bg-emerald-500 text-white rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-default">
                                        <CheckCircle2 size={14} /> Request Accepted
                                      </button>
                                    ) : (
                                      <button
                                        disabled={project.status !== 'open' || !!hiredProposalId}
                                        onClick={() => {
                                          if (project.status !== 'open' || !!hiredProposalId) return;
                                          handleOpenProposalCheckout(prop);
                                        }}
                                        className={`h-8 px-4 rounded-lg text-[11px] font-bold transition-all flex items-center justify-center gap-1.5 ${project.status === 'open' && !hiredProposalId
                                          ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm cursor-pointer active:scale-95'
                                          : 'hidden'
                                          }`}
                                      >
                                        <User size={14} /> Accept Request
                                      </button>
                                    )}
                                    <button
                                      onClick={() => {
                                        const recipientId = prop.freelancerId?.userId?._id || prop.freelancerId?.userId?.id || prop.freelancerId?.userId || prop.freelancerId?._id || prop.freelancerId?.id || (typeof prop.freelancerId === 'string' ? prop.freelancerId : '');
                                        const recipientName = prop.freelancerId?.firstName
                                          ? `${prop.freelancerId.firstName} ${prop.freelancerId.lastName || ''}`.trim()
                                          : (prop.freelancerId?.userId?.firstName ? `${prop.freelancerId.userId.firstName} ${prop.freelancerId.userId.lastName || ''}`.trim() : 'Freelancer');
                                        if (recipientId) {
                                          setComposeRecipient({ id: recipientId, name: recipientName });
                                          setIsComposeModalOpen(true);
                                        } else {
                                          router.push('/client/messages');
                                        }
                                      }}
                                      className="h-8 px-4 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-200 rounded-lg text-[11px] font-bold hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer flex items-center justify-center gap-1.5 active:scale-95"
                                    >
                                      <MessageCircle size={14} />
                                      {isThisHired ? 'Message Freelancer' : 'Message'}
                                    </button>
                                  </div>
                                </div>
                              </div>

                              {/* Right Side: Bid Value */}
                              <div className="shrink-0 flex flex-col justify-start items-start sm:items-end text-left sm:text-right mt-2 sm:mt-0">
                                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-0.5">
                                  Bid Value
                                </span>
                                <span className={`text-[17px] font-black block mb-0.5 ${isThisHired ? 'text-emerald-600' : 'text-slate-900 dark:text-zinc-100'}`}>
                                  ₹{prop.bidAmount?.toLocaleString()}
                                </span>
                                <span className="text-[10px] font-semibold text-slate-500">
                                  {prop.estimatedDays} Days Delivery
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* ── RIGHT COLUMN (SIDEBAR CARDS MATCHING USER IMAGE) ── */}
          {/* ── RIGHT COLUMN: CONTEXTUAL COMMAND CENTER SIDEBAR ── */}
          <div className="space-y-5">

            {/* 1. PROJECT MANAGEMENT CARD (PRIMARY COMMAND CENTER) */}
            {isClient ? (
              isAwardedOrHired ? (
                /* AWARDED PROJECT STATE */
                <div className="bg-white dark:bg-zinc-900 rounded-xl p-5 sm:p-6 border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-zinc-800 pb-3.5">
                    <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-100 tracking-tight">
                      Project Management
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold uppercase tracking-wide bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/60">
                      AWARDED
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-zinc-100">
                      <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                      <span>1 Expert Hired</span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400 font-medium leading-relaxed">
                      {actualHiredProposal?.freelancerId?.firstName
                        ? `${actualHiredProposal.freelancerId.firstName} ${actualHiredProposal.freelancerId.lastName || ''} is assigned to this project.`
                        : 'Ganesh Tamarana is assigned to this project.'}
                    </p>
                  </div>

                  <div className="space-y-2.5 pt-1">
                    <button
                      onClick={() => {
                        if (activeOrderId) {
                          router.push(`/workroom/${activeOrderId}`);
                        } else {
                          router.push(`/client/orders`);
                        }
                      }}
                      className="w-full h-11 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-bold transition-all shadow-xs flex items-center justify-center cursor-pointer"
                    >
                      <span>Open Workroom</span>
                    </button>

                    <button
                      onClick={() => {
                        const contractParam = activeOrderId || projectId || project._id;
                        router.push(`/client/contracts?contract=${contractParam}`);
                      }}
                      className="w-full h-11 bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-700 text-slate-800 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800 rounded-lg text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-2xs"
                    >
                      <FileText size={15} />
                      <span>View Contract</span>
                    </button>
                  </div>
                </div>
              ) : (
                /* OPEN PROJECT / HIRING STATE */
                <div className="bg-white dark:bg-zinc-900 rounded-xl p-5 sm:p-6 border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-zinc-800 pb-3.5">
                    <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-100 tracking-tight">
                      Project Management
                    </h3>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold uppercase tracking-wide border ${project.status === 'paused'
                      ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200/60 dark:border-amber-800/60'
                      : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200/60 dark:border-emerald-800/60'
                      }`}>
                      {project.status === 'paused' ? 'PAUSED' : 'OPEN'}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <p className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                      {proposals?.length || 1} Proposal Received
                    </p>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400 font-medium leading-relaxed">
                      Review applicants and choose a freelancer for this project.
                    </p>
                  </div>

                  <div className="pt-1">
                    <button
                      onClick={() => {
                        setActiveTab('proposals');
                        const el = document.getElementById('master-content-tabs');
                        if (el) el.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="w-full h-11 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-bold transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Users size={15} />
                      <span>Review Proposals ({proposals?.length || 1})</span>
                    </button>
                  </div>
                </div>
              )
            ) : (
              /* FREELANCER VIEW */
              <div className="bg-white dark:bg-zinc-900 rounded-xl p-5 sm:p-6 border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-zinc-800 pb-3.5">
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-100 tracking-tight">
                    {isAwardedOrHired ? "Project Closed" : "Interested in this project?"}
                  </h3>
                  <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 animate-pulse" />
                </div>

                <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400 font-medium leading-relaxed">
                  {isAwardedOrHired
                    ? "This project brief has been awarded to a contractor and is no longer accepting new proposals."
                    : "Submit a proposal with your estimated rate and timeline to start working with the client."}
                </p>

                {!isAwardedOrHired && (
                  <div className="space-y-2.5 pt-1">
                    <button
                      onClick={() => {
                        const el = document.getElementById("proposal-form");
                        if (el) el.scrollIntoView({ behavior: "smooth" });
                      }}
                      className="w-full h-11 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold transition-all shadow-xs flex items-center justify-center cursor-pointer"
                    >
                      <span>Submit a Proposal</span>
                    </button>

                    <button
                      onClick={handleToggleSave}
                      className={`w-full h-11 border rounded-lg text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${isSaved
                        ? "bg-indigo-50 border-indigo-200 text-indigo-700 dark:bg-zinc-800 dark:border-zinc-700 dark:text-zinc-100"
                        : "bg-white dark:bg-zinc-900 border-slate-200/80 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800"
                        }`}
                    >
                      <Bookmark size={15} fill={isSaved ? "currentColor" : "none"} />
                      <span>{isSaved ? "Project Saved" : "Save Project"}</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* 2. CARD 2: EXPERT HIRED CARD (AFTER HIRING) */}
            {isAwardedOrHired ? (
              /* EXPERT HIRED CARD (AFTER HIRING) */
              <div className="bg-white dark:bg-zinc-900 rounded-xl p-5 sm:p-6 border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-4">
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-100 tracking-tight border-b border-slate-100 dark:border-zinc-800 pb-3">
                  Expert Hired
                </h3>

                {(() => {
                  const hiredFreelancer = actualHiredProposal?.freelancerId;
                  const hiredName = hiredFreelancer?.name || (hiredFreelancer?.firstName
                    ? `${hiredFreelancer.firstName} ${hiredFreelancer.lastName || ''}`.trim()
                    : 'Freelancer');
                  const hiredAvatar = hiredFreelancer?.avatar || hiredFreelancer?.image || null;
                  const hiredHeadline = hiredFreelancer?.professionalHeadline || hiredFreelancer?.title || 'Contractor';
                  const hiredId = hiredFreelancer?._id || hiredFreelancer?.id || (typeof hiredFreelancer === 'string' ? hiredFreelancer : '');

                  return (
                    <div className="flex items-center gap-3.5 py-1">
                      <Link
                        href={hiredId ? `/profile/seller/${hiredId}` : '#'}
                        className="shrink-0 hover:opacity-90 transition-opacity cursor-pointer block"
                      >
                        <UserAvatar
                          src={hiredAvatar}
                          name={hiredName}
                          size="lg"
                          shape="circle"
                          className="w-13 h-13 shadow-2xs border border-slate-200 dark:border-zinc-800"
                        />
                      </Link>
                      <div className="min-w-0 flex-1 my-auto space-y-0.5">
                        <Link
                          href={hiredId ? `/profile/seller/${hiredId}` : '#'}
                          className="text-base font-bold text-slate-900 dark:text-zinc-100 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors truncate block cursor-pointer"
                        >
                          {hiredName}
                        </Link>
                        <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium truncate leading-tight">
                          {hiredHeadline}
                        </p>
                        <div className="flex items-center gap-1 text-xs font-bold text-amber-500 pt-0.5">
                          <Star size={13} fill="currentColor" />
                          <span>4.8</span>
                          <span className="text-slate-400 font-medium">(24 reviews)</span>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            ) : (
              /* ACTIVITY SUMMARY CARD (BEFORE HIRING) */
              <div className="bg-white dark:bg-zinc-900 rounded-xl p-5 sm:p-6 border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-4">
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-100 tracking-tight">
                  Activity
                </h3>

                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-sm font-bold text-slate-900 dark:text-zinc-100 block">
                        {proposals?.length || 1} Proposal Received
                      </span>
                      <span className="text-xs text-slate-500 dark:text-zinc-400 font-medium">
                        Review and compare your applicants.
                      </span>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-xs font-mono font-bold bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-300">
                      {proposals?.length || 1}
                    </span>
                  </div>

                  <div className="flex items-start justify-between gap-3 pt-2 border-t border-slate-100 dark:border-zinc-800">
                    <div>
                      <span className="text-sm font-bold text-slate-900 dark:text-zinc-100 block">
                        0 Experts Hired
                      </span>
                      <span className="text-xs text-slate-500 dark:text-zinc-400 font-medium">
                        Project is open for bids.
                      </span>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-xs font-mono font-bold bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400">
                      0
                    </span>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-zinc-800">
                  <button
                    onClick={() => {
                      setActiveTab('proposals');
                      const el = document.getElementById('master-content-tabs');
                      if (el) el.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="text-sm font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center cursor-pointer"
                  >
                    <span>View Proposals</span>
                  </button>
                </div>
              </div>
            )}

            {/* 3. CARD 3: PAYMENTS & ESCROW (AFTER HIRING) OR PAYMENT PROTECTION (BEFORE HIRING) */}
            {isAwardedOrHired ? (
              /* PAYMENTS & ESCROW STATUS CARD (AFTER HIRING) */
              <div className="bg-white dark:bg-zinc-900 rounded-xl p-5 sm:p-6 border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-zinc-800 pb-3">
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-100 tracking-tight">
                    Payments & Escrow
                  </h3>
                  <span className="text-xs font-mono font-bold text-slate-500">
                    ₹{project.budgetMax?.toLocaleString() || "2,000"} Total
                  </span>
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="font-semibold text-slate-600 dark:text-zinc-400 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      Released
                    </span>
                    <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">₹600</span>
                  </div>

                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="font-semibold text-slate-600 dark:text-zinc-400 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-indigo-500" />
                      In Escrow
                    </span>
                    <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">₹1,000</span>
                  </div>

                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="font-semibold text-slate-600 dark:text-zinc-400 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-slate-300 dark:bg-zinc-700" />
                      Remaining
                    </span>
                    <span className="font-mono font-bold text-slate-700 dark:text-zinc-300">₹400</span>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-zinc-800">
                  <button
                    onClick={() => router.push('/client/payments')}
                    className="text-sm font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center cursor-pointer"
                  >
                    <span>View Payments</span>
                  </button>
                </div>
              </div>
            ) : (
              /* PAYMENT PROTECTION MARKETING CARD (BEFORE HIRING) */
              <div className="bg-emerald-50/40 dark:bg-emerald-950/20 rounded-xl p-5 sm:p-6 border border-emerald-100 dark:border-emerald-900/40 space-y-3.5">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <ShieldCheck size={20} />
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-100 tracking-tight">
                    Payment Protection
                  </h3>
                </div>

                <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400 font-medium leading-relaxed">
                  Your payments are held securely in escrow until project milestones are approved.
                </p>

                <Link
                  href="/escrow-agreement"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1.5 cursor-pointer pt-0.5 inline-flex group"
                >
                  <span>Learn how payments work</span>
                  <ExternalLink size={13} className="opacity-70 group-hover:opacity-100 transition-opacity" />
                </Link>
              </div>
            )}

            {/* 4. CARD 4: CLIENT'S PROJECT CONTROLS (PROJECT ACTIONS) */}
            {isClient && (
              <div className="bg-white dark:bg-zinc-900 rounded-xl p-5 sm:p-6 border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-3.5">
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-100 tracking-tight border-b border-slate-100 dark:border-zinc-800 pb-3">
                  Project Actions
                </h3>

                <div className="space-y-2">
                  {!isAwardedOrHired && project.status !== 'awarded' && project.status !== 'closed' && project.status !== 'completed' && (
                    <button
                      onClick={() => router.push(`/client/projects/edit?project=${projectId || project._id}`)}
                      className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-zinc-800/80 hover:bg-slate-100 dark:hover:bg-zinc-800 border border-slate-200/60 dark:border-zinc-700/60 text-slate-800 dark:text-zinc-200 text-xs sm:text-sm font-bold flex items-center justify-between transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <Edit3 size={15} className="text-indigo-600 dark:text-indigo-400" />
                        Edit Project
                      </span>
                      <ChevronRight size={14} className="text-slate-400" />
                    </button>
                  )}

                  <button
                    onClick={() => {
                      setActiveTab('overview');
                      const el = document.getElementById('master-content-tabs');
                      if (el) el.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-zinc-800/80 hover:bg-slate-100 dark:hover:bg-zinc-800 border border-slate-200/60 dark:border-zinc-700/60 text-slate-800 dark:text-zinc-200 text-xs sm:text-sm font-bold flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Sliders size={15} className="text-purple-600 dark:text-purple-400" />
                      Manage Milestones
                    </span>
                    <ChevronRight size={14} className="text-slate-400" />
                  </button>

                  <button
                    onClick={handleDuplicateProject}
                    className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-zinc-800/80 hover:bg-slate-100 dark:hover:bg-zinc-800 border border-slate-200/60 dark:border-zinc-700/60 text-slate-800 dark:text-zinc-200 text-xs sm:text-sm font-bold flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Layers size={15} className="text-blue-500" />
                      Duplicate Project
                    </span>
                    <ChevronRight size={14} className="text-slate-400" />
                  </button>

                  <button
                    onClick={handleTogglePauseProject}
                    className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-zinc-800/80 hover:bg-amber-50 dark:hover:bg-amber-950/30 border border-slate-200/60 dark:border-zinc-700/60 text-slate-800 dark:text-zinc-200 hover:text-amber-700 dark:hover:text-amber-400 text-xs sm:text-sm font-bold flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <PauseCircle size={15} className="text-amber-500" />
                      {project.status === 'paused' ? 'Resume Project' : 'Pause Project'}
                    </span>
                    <ChevronRight size={14} className="text-slate-400" />
                  </button>

                  <button
                    onClick={handleDeleteProject}
                    className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-zinc-800/80 hover:bg-rose-50 dark:hover:bg-rose-950/30 border border-slate-200/60 dark:border-zinc-700/60 text-slate-800 dark:text-zinc-200 hover:text-rose-600 dark:hover:text-rose-400 text-xs sm:text-sm font-bold flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Trash2 size={15} className="text-rose-500" />
                      Delete Project
                    </span>
                    <ChevronRight size={14} className="text-slate-400" />
                  </button>
                </div>
              </div>
            )}

          </div>

        </div>
      </div>



      {/* Compose Message Modal */}
      {isComposeModalOpen && (
        <ComposeMessageModal
          isOpen={isComposeModalOpen}
          onClose={() => setIsComposeModalOpen(false)}
          recipientId={composeRecipient.id}
          recipientName={composeRecipient.name}
        />
      )}

      <ConfirmationModal
        isOpen={isDeleteDialogOpen}
        onCancel={() => setIsDeleteDialogOpen(false)}
        onConfirm={confirmDeleteProject}
        title="Delete Project?"
        message={`Are you sure you want to permanently delete "${project?.title || 'this project'}"?`}
        confirmLabel="Delete Project"
        type="danger"
        isLoading={isDeleting}
      />
    </div>
  );
}

