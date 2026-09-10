"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  ChevronLeft, Clock, DollarSign, Calendar, Star, Globe, Send, Zap,
  Briefcase, Edit3, X, Eye, Share2, Download, Award, CheckCircle2,
  FileText, Building2, Percent, TrendingUp, MapPin, ChevronRight,
  History, UserCheck, AlertCircle, Sparkles, RotateCcw, ShieldCheck,
  Clipboard
} from "lucide-react";
import { toast } from "sonner";

interface ProposalDetailsViewProps {
  proposal: any;
  onBack: () => void;
  onEditProposal: (proposal: any) => void;
  onWithdraw: () => void;
}

const getStatusConfig = (status: string, isAccepted: boolean, isRejected: boolean) => {
  if (isAccepted) {
    return {
      label: "Accepted / Hired",
      color: "text-emerald-700 bg-emerald-50 border-emerald-100 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/50",
      dot: "bg-emerald-500"
    };
  }
  if (isRejected) {
    return {
      label: "Declined / Not Selected",
      color: "text-rose-700 bg-rose-50 border-rose-100 dark:bg-rose-955/20 dark:text-rose-400 dark:border-rose-900/50",
      dot: "bg-rose-500"
    };
  }
  const s = status?.toLowerCase() || "pending";
  switch (s) {
    case "shortlisted":
      return {
        label: "Shortlisted",
        color: "text-blue-700 bg-blue-50 border-blue-100 dark:bg-blue-950/20 dark:text-blue-400 dark:border-blue-900/50",
        dot: "bg-blue-500"
      };
    default:
      return {
        label: "Awaiting Client Review",
        color: "text-amber-700 bg-amber-50 border-amber-100 dark:bg-amber-955/20 dark:text-amber-400 dark:border-amber-900/50",
        dot: "bg-amber-500"
      };
  }
};

export function ProposalDetailsView({
  proposal,
  onBack,
  onEditProposal,
  onWithdraw
}: ProposalDetailsViewProps) {
  const rawStatus = (proposal.status || "").toLowerCase();
  const projectStatus = (proposal.projectId?.status || "").toLowerCase();
  const isAwardedToMe = projectStatus === "awarded" && (
    !proposal.projectId?.awardedFreelancerId ||
    String(proposal.projectId?.awardedFreelancerId) === String(proposal.freelancerId?._id || proposal.freelancerId)
  );

  const isAccepted = rawStatus === "accepted" || rawStatus === "hired" || isAwardedToMe;
  const isRejected = rawStatus === "rejected" || rawStatus === "declined" || (projectStatus === "awarded" && !isAwardedToMe);
  const isShortlisted = rawStatus === "shortlisted";

  const statusInfo = getStatusConfig(proposal.status, isAccepted, isRejected);
  const totalMilestones = proposal.milestones?.length || 0;
  const coverLetterText = proposal.coverLetter || proposal.message || "";
  const wordCount = coverLetterText.split(/\s+/).filter(Boolean).length;
  const charCount = coverLetterText.length;
  const readTime = Math.max(1, Math.ceil(wordCount / 200));

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    toast.success("Proposal details link copied to clipboard!");
  };

  const handleDownload = () => {
    toast.info("Generating proposal PDF summary... Download will start shortly.");
  };

  const formattedDate = proposal.createdAt
    ? new Date(proposal.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
    : "Recently";

  return (
    <motion.div
      key="proposal-details"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.4 }}
      className="w-full bg-[#FBFCFF] dark:bg-zinc-950 min-h-screen pb-28 font-plus-jakarta relative"
    >
      {/* ── HEADER BLOCK ── */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 pt-6 sm:pt-8 mb-6">
        <div className="flex flex-col gap-4 border-b border-slate-100 dark:border-zinc-900 pb-6">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            {/* Left Header info */}
            <div className="flex items-start gap-4">
              <button
                onClick={onBack}
                className="flex w-11 h-11 rounded-full bg-white dark:bg-zinc-900 border border-slate-150/60 dark:border-zinc-800 items-center justify-center text-slate-400 hover:text-indigo-600 transition-all hover:bg-indigo-50 hover:border-indigo-100 dark:hover:bg-zinc-800 shadow-xs shrink-0 cursor-pointer"
              >
                <ChevronLeft size={20} strokeWidth={2.5} />
              </button>
              
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] font-bold text-gray-400 uppercase tracking-widest">
                    PROPOSAL DETAILS
                  </span>
                  <span className="w-1.5 h-1.5 rounded-full bg-gray-200 dark:bg-zinc-800" />
                  <span className="text-[11px] font-bold text-indigo-500 uppercase tracking-widest">
                    #PROP-{proposal._id?.slice(-8).toUpperCase()}
                  </span>
                </div>
                
                <div className="flex items-center gap-3 flex-wrap">
                  <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-zinc-100 tracking-tight leading-none">
                    Proposal Details
                  </h1>
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${statusInfo.color}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dot}`} />
                    {statusInfo.label}
                  </span>
                </div>
              </div>
            </div>

            {/* Header Desktop Quick Actions */}
            <div className="hidden md:flex items-center gap-2.5 flex-wrap">
              <button
                onClick={handleShare}
                className="h-10 px-4 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 rounded-xl text-[11px] font-bold uppercase tracking-widest hover:bg-slate-50 dark:hover:bg-zinc-800/80 transition-all active:scale-95 flex items-center gap-2 shadow-xs cursor-pointer"
              >
                <Share2 size={13} />
                <span>Share</span>
              </button>
              <button
                onClick={handleDownload}
                className="h-10 px-4 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 rounded-xl text-[11px] font-bold uppercase tracking-widest hover:bg-slate-50 dark:hover:bg-zinc-800/80 transition-all active:scale-95 flex items-center gap-2 shadow-xs cursor-pointer"
              >
                <Download size={13} />
                <span>Download PDF</span>
              </button>
              
              {isAccepted ? (
                <button
                  onClick={() => window.location.href = '/seller/orders'}
                  className="h-10 px-4.5 bg-emerald-600 text-white rounded-xl text-[11px] font-bold uppercase tracking-widest shadow-md hover:bg-emerald-700 transition-all active:scale-95 flex items-center gap-2 cursor-pointer"
                >
                  <CheckCircle2 size={14} />
                  <span>View in Orders</span>
                </button>
              ) : !isRejected && proposal.status === "pending" && (
                <>
                  <button
                    onClick={() => onEditProposal(proposal)}
                    className="h-10 px-4.5 bg-indigo-600 text-white rounded-xl text-[11px] font-bold uppercase tracking-widest shadow-md hover:bg-indigo-700 transition-all active:scale-95 flex items-center gap-2 cursor-pointer"
                  >
                    <Edit3 size={13} strokeWidth={2} />
                    <span>Edit Proposal</span>
                  </button>
                  <button
                    onClick={onWithdraw}
                    className="h-10 px-4.5 bg-white dark:bg-zinc-900 border border-rose-100 dark:border-rose-950 text-rose-500 rounded-xl text-[11px] font-bold uppercase tracking-widest hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-all active:scale-95 shadow-xs flex items-center gap-2 cursor-pointer"
                  >
                    <X size={13} strokeWidth={2} />
                    <span>Withdraw</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Subtext info indicators */}
          <div className="flex items-center flex-wrap gap-4 text-[12px] font-medium text-slate-400 dark:text-zinc-550">
            <span className="flex items-center gap-1.5">
              <Calendar size={13} />
              Submitted {formattedDate}
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-slate-200 dark:bg-zinc-800" />
            <span className="flex items-center gap-1.5">
              <Clock size={13} />
              {isAccepted ? "Hired & Contract Active" : "Under active consideration"}
            </span>
          </div>
        </div>
      </div>

      {/* ── MAIN DASHBOARD CONTAINER ── */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_390px] gap-8 items-start">
          
          {/* ── LEFT CONTAINER (MAIN DETAILS) ── */}
          <div className="space-y-8">
            
            {/* 1. Rich Status Progress Timeline */}
            <div className="bg-white dark:bg-zinc-900 rounded-3xl p-6 md:p-8 border border-slate-150/60 dark:border-zinc-800/80 shadow-xs">
              <h3 className="text-[12px] font-black text-slate-800 dark:text-zinc-300 uppercase tracking-widest mb-6">
                Proposal Stage Lifecycle
              </h3>

              <div className="grid grid-cols-2 md:grid-cols-7 gap-6 relative">
                {/* Horizontal progress path */}
                <div className="absolute top-4 left-6 right-6 h-0.5 bg-slate-100 dark:bg-zinc-800 -z-0 hidden md:block" />

                {[
                  {
                    label: "Submitted",
                    desc: "Proposal dispatched",
                    checked: true,
                    active: false,
                    time: formattedDate
                  },
                  {
                    label: "Delivered",
                    desc: "Sent to client inbox",
                    checked: true,
                    active: false,
                    time: formattedDate
                  },
                  {
                    label: "Awaiting Review",
                    desc: "In client's review list",
                    checked: isAccepted || isShortlisted,
                    active: !isAccepted && !isRejected && !isShortlisted,
                    time: isAccepted || isShortlisted ? "Reviewed" : isRejected ? "Declined" : "In Review"
                  },
                  {
                    label: "Shortlisted",
                    desc: "Starred by client",
                    checked: isAccepted || isShortlisted,
                    active: isShortlisted,
                    time: isAccepted ? "Starred" : isShortlisted ? "Active now" : isRejected ? "Not Selected" : "Pending"
                  },
                  {
                    label: "Hired",
                    desc: "Offer received & accepted",
                    checked: isAccepted,
                    active: isAccepted,
                    time: isAccepted ? "Offer Accepted" : isRejected ? "Not Selected" : "Pending"
                  },
                  {
                    label: "Workroom",
                    desc: "Workspace initialized",
                    checked: isAccepted,
                    active: isAccepted,
                    time: isAccepted ? "Active Workspace" : "Pending"
                  }
                ].map((step, idx) => (
                  <div key={idx} className="flex flex-col items-center md:items-start text-center md:text-left relative z-10">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center mb-3 shadow-xs border transition-all ${
                      step.checked
                        ? "bg-indigo-600 border-indigo-650 text-white"
                        : step.active
                          ? "bg-amber-500 border-amber-600 text-white"
                          : "bg-white dark:bg-zinc-800 border-slate-200 dark:border-zinc-700 text-slate-350"
                    }`}>
                      {step.checked ? (
                        <CheckCircle2 size={15} strokeWidth={2.5} />
                      ) : (
                        <span className="text-[10px] font-black">{idx + 1}</span>
                      )}
                    </div>
                    
                    <span className="text-[12.5px] font-extrabold text-slate-800 dark:text-zinc-200 leading-none">
                      {step.label}
                    </span>
                    <span className="text-[9.5px] text-slate-400 dark:text-zinc-550 font-bold uppercase tracking-wider mt-1">
                      {step.time}
                    </span>
                    <p className="text-[10px] text-slate-500 dark:text-zinc-400 font-medium leading-relaxed mt-1 hidden md:block">
                      {step.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* 2. Redesigned Project Summary */}
            <div className="bg-white dark:bg-zinc-900 rounded-3xl p-6 md:p-8 border border-slate-150/60 dark:border-zinc-800/80 shadow-xs relative overflow-hidden group hover:shadow-md transition-shadow">
              <div className="absolute top-0 right-0 w-52 h-52 bg-indigo-50/20 dark:bg-indigo-950/10 rounded-bl-[140px] -z-0 transition-transform duration-700 group-hover:scale-110" />
              <div className="relative z-10 space-y-6">
                
                {/* Brief Title header */}
                <div className="flex items-start gap-4.5">
                  <div className="w-12 h-12 md:w-[56px] md:h-[56px] rounded-xl bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 shadow-xs border border-indigo-100/30">
                    <Briefcase size={22} strokeWidth={2} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 text-[11px] font-bold text-indigo-500 uppercase tracking-widest mb-1.5">
                      <span>{proposal.projectId?.category || "Project discovery"}</span>
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-200 dark:bg-indigo-900" />
                      <span>Posted 2 hours ago</span> {/* TODO: backend integration */}
                    </div>
                    <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-zinc-100 tracking-tight leading-snug">
                      {proposal.projectId?.title || "Project brief title"}
                    </h2>
                  </div>
                </div>

                {/* Quick specs grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6 py-6 border-y border-slate-100 dark:border-zinc-800">
                  {[
                    { label: "Budget", val: proposal.projectId?.budgetMax ? `₹${proposal.projectId.budgetMax.toLocaleString()}` : "₹25,000+", icon: DollarSign },
                    { label: "Location", val: "Worldwide", icon: Globe },
                    { label: "Timeline", val: `${proposal.projectId?.durationDays || 30} Days`, icon: Clock },
                    { label: "Difficulty", val: "Expert", icon: Zap }
                  ].map((stat, i) => (
                    <div key={i} className="flex flex-col gap-1">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest flex items-center gap-1.5">
                        <stat.icon size={12} className="text-slate-400" />
                        {stat.label}
                      </span>
                      <span className="text-[14px] font-extrabold text-slate-800 dark:text-zinc-200">{stat.val}</span>
                    </div>
                  ))}
                </div>

                {/* Additional metrics and tags */}
                <div className="flex flex-wrap gap-6 items-center justify-between">
                  <div className="flex items-center gap-4 flex-wrap text-[11.5px] font-bold text-slate-500 dark:text-zinc-400">
                    <span className="flex items-center gap-1.5">
                      <ShieldCheck size={14} className="text-emerald-500" /> Payment Verified
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Percent size={14} className="text-blue-500" /> 84% Hire Rate
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Star size={14} className="text-amber-500" /> 4.9 Rating
                    </span>
                  </div>

                  {/* Skills tags */}
                  <div className="flex flex-wrap gap-1.5">
                    {["React", "Next.js", "Node.js", "MongoDB"].map((tag) => (
                      <span
                        key={tag}
                        className="px-2.5 py-0.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200/50 dark:border-zinc-700/50 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-450 rounded-md"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

              </div>
            </div>

            {/* 3. Your Offer Summary */}
            <div className="bg-white dark:bg-zinc-900 rounded-3xl p-6 md:p-8 border border-slate-150/60 dark:border-zinc-800/80 shadow-xs space-y-6 hover:shadow-md transition-shadow">
              <h3 className="text-[12px] font-black text-slate-800 dark:text-zinc-300 uppercase tracking-widest border-b border-slate-100 dark:border-zinc-800 pb-4.5">
                Your Submitted Offer
              </h3>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                {[
                  { label: "Your Bid", val: `₹${proposal.bidAmount?.toLocaleString()}`, icon: DollarSign, color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/20" },
                  { label: "Delivery Time", val: `${proposal.estimatedDays || proposal.timeline || 7} Days`, icon: Clock, color: "text-blue-600 bg-blue-50 dark:bg-blue-950/20" },
                  { label: "Milestones", val: `${totalMilestones} Phases`, icon: Send, color: "text-purple-600 bg-purple-50 dark:bg-purple-950/20" },
                  { label: "Revisions", val: "Unlimited", icon: RotateCcw, color: "text-amber-600 bg-amber-50 dark:bg-amber-955/20" }
                ].map((stat, idx) => {
                  const Icon = stat.icon;
                  return (
                    <div key={idx} className="flex items-center gap-3.5 p-4 rounded-2xl border border-slate-100 dark:border-zinc-800 bg-slate-50/30 dark:bg-zinc-900/40 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${stat.color}`}>
                        <Icon size={16} />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[9.5px] font-bold text-gray-400 uppercase tracking-widest">{stat.label}</span>
                        <span className="text-[14.5px] font-black text-slate-850 dark:text-zinc-200">{stat.val}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Extra Offer Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[12px] font-bold text-slate-500 dark:text-zinc-400 pt-2 border-t border-slate-100 dark:border-zinc-850">
                <span className="flex items-center gap-2">
                  <CheckCircle2 size={13} className="text-emerald-500" /> Currency: Indian Rupee (INR)
                </span>
                <span className="flex items-center gap-2">
                  <CheckCircle2 size={13} className="text-emerald-500" /> Platform Fee & Taxes Included
                </span>
              </div>
            </div>

            {/* 4. Cover Letter */}
            <div className="bg-white dark:bg-zinc-900 rounded-3xl p-6 md:p-8 border border-slate-150/60 dark:border-zinc-800/80 shadow-xs space-y-6 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-zinc-800 pb-4.5">
                <h3 className="text-[12px] font-black text-slate-800 dark:text-zinc-300 uppercase tracking-widest flex items-center gap-2">
                  <div className="w-1.5 h-5 bg-indigo-500 rounded-full" />
                  Cover Letter
                </h3>
                <div className="flex items-center gap-3 text-[11px] font-bold text-slate-400 dark:text-zinc-550">
                  <span>{charCount} Characters</span>
                  <span>•</span>
                  <span>{readTime} Min Read</span>
                </div>
              </div>

              {/* Highlighted Intro block */}
              <div className="p-4 bg-indigo-50/20 dark:bg-indigo-950/15 border-l-4 border-indigo-500 rounded-r-2xl text-[13.5px] text-slate-700 dark:text-zinc-300 font-bold leading-relaxed italic">
                "Hi, I want to deliver this project with high fidelity and verified custom milestones..."
              </div>

              {/* Cover Letter Text rendering */}
              <div className="text-slate-700 dark:text-zinc-300 text-[14.5px] font-normal leading-relaxed space-y-4 whitespace-pre-line bg-slate-50/20 dark:bg-zinc-900/20 p-5 rounded-2xl border border-slate-100 dark:border-zinc-800">
                {proposal.coverLetter || proposal.message || "No cover letter provided."}
              </div>

              {/* Attachments Placeholder */}
              <div className="pt-2">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">
                  Attachments
                </span>
                <div className="flex items-center gap-3 p-4 bg-slate-50 dark:bg-zinc-900 border border-slate-150/60 dark:border-zinc-800 rounded-2xl text-center justify-center text-slate-400 text-[12px] font-semibold border-dashed">
                  <FileText size={16} />
                  No attachments included. This proposal uses a direct details delivery model.
                </div>
              </div>
            </div>

            {/* 5. Proposed Milestones */}
            <div className="bg-white dark:bg-zinc-900 rounded-3xl p-6 md:p-8 border border-slate-150/60 dark:border-zinc-800/80 shadow-xs space-y-6 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-zinc-800 pb-4.5">
                <h3 className="text-[12px] font-black text-slate-800 dark:text-zinc-300 uppercase tracking-widest flex items-center gap-2">
                  <div className="w-1.5 h-5 bg-emerald-500 rounded-full" />
                  Proposed Milestones
                </h3>
                <span className="text-[11.5px] font-bold text-slate-500 dark:text-zinc-400">
                  Total Budget: ₹{proposal.bidAmount?.toLocaleString()}
                </span>
              </div>

              <div className="space-y-4">
                {totalMilestones > 0 ? (
                  proposal.milestones.map((m: any, i: number) => (
                    <div key={i} className="flex gap-4 group relative">
                      <div className="w-8.5 h-8.5 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-500 border border-slate-150/50 dark:border-zinc-700 flex items-center justify-center text-[12.5px] font-black shrink-0 z-10">
                        {i + 1}
                      </div>
                      <div className="flex-1 bg-slate-50/40 dark:bg-zinc-900/30 rounded-2xl p-4.5 border border-slate-100 dark:border-zinc-800/70 hover:border-slate-205 transition-all">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                          <h4 className="text-[14px] font-bold text-slate-800 dark:text-zinc-200">{m.title}</h4>
                          <div className="flex items-center gap-3">
                            <span className="text-[12px] font-bold text-slate-400">{m.durationDays || 2} Days</span>
                            <span className="text-[14.5px] font-black text-emerald-600">₹{m.amount?.toLocaleString()}</span>
                          </div>
                        </div>
                        <p className="text-[11.5px] text-slate-500 dark:text-zinc-400 font-medium leading-relaxed">
                          Deliverables: Complete requirements alignment, asset generation, and layout wireframing approval.
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-8 bg-slate-50 dark:bg-zinc-900 rounded-2xl border border-dashed border-slate-200 dark:border-zinc-800 text-center flex flex-col items-center justify-center gap-2">
                    <AlertCircle size={22} className="text-slate-450" />
                    <span className="text-[13px] font-bold text-slate-700 dark:text-zinc-305">
                      Single-Payment Model
                    </span>
                    <p className="text-[11px] text-slate-450 dark:text-zinc-500 max-w-sm">
                      No milestones were added. This proposal uses a single-payment delivery model.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* 6. Client Information */}
            <div className="bg-white dark:bg-zinc-900 rounded-3xl p-6 md:p-8 border border-slate-150/60 dark:border-zinc-800/80 shadow-xs space-y-6 hover:shadow-md transition-shadow">
              <h3 className="text-[12px] font-black text-slate-800 dark:text-zinc-300 uppercase tracking-widest border-b border-slate-100 dark:border-zinc-800 pb-4.5">
                Client Profile Info
              </h3>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                {[
                  { label: "Verified Payment", val: "Verified", sub: "Payment method on file" },
                  { label: "Rating", val: "4.9 Stars", sub: "Based on 14 reviews" },
                  { label: "Projects Posted", val: "48 Posts", sub: "84% Hiring Rate" },
                  { label: "Total Spend", val: "₹4.5L+", sub: "Total milestone budget spent" }
                ].map((info, i) => (
                  <div key={i} className="flex flex-col gap-1">
                    <span className="text-[9.5px] font-bold text-gray-400 uppercase tracking-widest">{info.label}</span>
                    <span className="text-[14px] font-extrabold text-slate-800 dark:text-zinc-200">{info.val}</span>
                    <span className="text-[10px] text-slate-450 dark:text-zinc-500 leading-normal">{info.sub}</span>
                  </div>
                ))}
              </div>

              {/* Location & Response SLA */}
              <div className="flex flex-wrap gap-6 items-center justify-between border-t border-slate-100 dark:border-zinc-800 pt-4.5 text-[11.5px] font-bold text-slate-500 dark:text-zinc-400">
                <span className="flex items-center gap-1.5">
                  <Globe size={13} className="text-slate-450" /> Location: India (GMT +5:30)
                </span>
                <span className="flex items-center gap-1.5">
                  <Clock size={13} className="text-slate-450" /> Avg. Response SLA: 18 Hours
                </span>
                <span className="flex items-center gap-1.5">
                  <Calendar size={13} className="text-slate-455" /> Client Since: Aug 2024
                </span>
              </div>
            </div>

            {/* 7. Detailed Activity Feed */}
            <div className="bg-white dark:bg-zinc-900 rounded-3xl p-6 md:p-8 border border-slate-150/60 dark:border-zinc-800/80 shadow-xs space-y-6 hover:shadow-md transition-shadow">
              <h3 className="text-[12px] font-black text-slate-800 dark:text-zinc-300 uppercase tracking-widest flex items-center gap-2">
                <History size={15} /> Chronological Activity Feed
              </h3>

              <div className="space-y-4 relative pl-5 border-l border-slate-150 dark:border-zinc-800 ml-3">
                {[
                  { title: "Proposal submitted to client", time: "Jul 1, 2026 at 2:30 PM", desc: "Your bid amount ₹20,000 was delivered." },
                  { title: "Notification alert dispatched", time: "Jul 1, 2026 at 2:35 PM", desc: "Notification successfully processed via email/push channels." },
                  { title: "Proposal viewed by client", time: "Jul 2, 2026 at 11:15 AM", desc: "Client opened the proposal detail page on mobile workspace." },
                  { title: "Client bookmarked your profile", time: "Jul 2, 2026 at 11:20 AM", desc: "Added to shortlist index for e-commerce website design." }
                ].map((act, i) => (
                  <div key={i} className="relative space-y-1">
                    <span className="absolute -left-[27.5px] top-1.5 w-2.5 h-2.5 rounded-full bg-indigo-500 border border-white dark:border-zinc-900" />
                    <div className="flex items-center justify-between flex-wrap gap-1">
                      <span className="text-[12.5px] font-bold text-slate-800 dark:text-zinc-200">{act.title}</span>
                      <span className="text-[10px] text-slate-400 dark:text-zinc-550">{act.time}</span>
                    </div>
                    <p className="text-[11.5px] text-slate-500 dark:text-zinc-450 leading-relaxed font-medium">
                      {act.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* ── RIGHT COLUMN (SIDEBAR DASHBOARD) ── */}
          <div className="space-y-6">
            
            {/* A. Proposal Health Metrics */}
            <div className="bg-white dark:bg-zinc-900 rounded-3xl p-6 border border-slate-150/60 dark:border-zinc-800/80 shadow-xs space-y-5 hover:shadow-md transition-shadow">
              <h3 className="text-[11.5px] font-black uppercase tracking-[0.15em] text-slate-800 dark:text-zinc-300">
                Proposal Health Card
              </h3>
              
              {/* Circular Radial Score */}
              <div className="flex items-center gap-4.5 bg-slate-50/55 dark:bg-zinc-900/40 p-4 rounded-2xl border border-slate-100 dark:border-zinc-800">
                <svg className="w-16 h-16 shrink-0" viewBox="0 0 36 36">
                  <path
                    className="text-slate-150 dark:text-zinc-850"
                    strokeWidth="3.2"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <path
                    className="text-indigo-600 dark:text-indigo-400"
                    strokeDasharray="92, 100"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <text x="18" y="20.35" className="text-[9.5px] font-black text-slate-800 dark:text-zinc-100 text-center font-plus-jakarta" textAnchor="middle">
                    92%
                  </text>
                </svg>
                <div className="flex flex-col">
                  <span className="text-[13.5px] font-black text-slate-855 dark:text-zinc-200">
                    Proposal Score
                  </span>
                  <span className="text-[10px] text-slate-450 dark:text-zinc-500 font-semibold leading-normal">
                    Ranked top 12% in competitor index {/* TODO: backend integration */}
                  </span>
                </div>
              </div>

              {/* Vertical metrics */}
              <div className="space-y-3 pt-2">
                {[
                  { label: "Estimated Win Chance", val: "68%", color: "bg-indigo-650" },
                  { label: "Pricing Competitiveness", val: "Optimal", color: "bg-emerald-500" }
                ].map((meter, i) => (
                  <div key={i} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className="text-slate-455 dark:text-zinc-505 uppercase tracking-wider">{meter.label}</span>
                      <span className="text-slate-850 dark:text-zinc-200 font-extrabold">{meter.val}</span>
                    </div>
                    {/* Visual meter bar */}
                    <div className="h-1.5 w-full bg-slate-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                      <span className={`block h-full ${meter.color} rounded-full`} style={{ width: meter.val.includes("%") ? meter.val : "100%" }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* B. Client Engagement Insights */}
            <div className="bg-white dark:bg-zinc-900 rounded-3xl p-6 border border-slate-150/60 dark:border-zinc-800/80 shadow-xs space-y-4 hover:shadow-md transition-shadow">
              <h3 className="text-[11.5px] font-black uppercase tracking-[0.15em] text-slate-800 dark:text-zinc-300">
                Client Engagement
              </h3>

              <div className="space-y-3.5">
                {[
                  { label: "Views", val: "3 Views", icon: Eye, detail: "Opened details sheet" },
                  { label: "Spent Reading", val: "4 Minutes", icon: Clock, detail: "Average reading speed duration" },
                  { label: "Last Viewed", val: "Today 2:45 PM", icon: Calendar, detail: "Active client review" }
                ].map((eng, i) => {
                  const Icon = eng.icon;
                  return (
                    <div key={i} className="flex items-start gap-3 border-b border-slate-55 dark:border-zinc-900/50 pb-3 last:border-b-0 last:pb-0">
                      <div className="w-8.5 h-8.5 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 flex items-center justify-center text-slate-400 shrink-0 shadow-xs">
                        <Icon size={14} />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{eng.label}</span>
                        <span className="text-[13px] font-extrabold text-slate-800 dark:text-zinc-200 leading-normal">{eng.val}</span>
                        <span className="text-[9.5px] text-slate-450 dark:text-zinc-500 font-medium leading-none mt-0.5">{eng.detail}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* C. Next Actions Panel */}
            <div className="bg-white dark:bg-zinc-900 rounded-3xl p-6 border border-slate-150/60 dark:border-zinc-800/80 shadow-xs space-y-4 hover:shadow-md transition-shadow">
              <h3 className="text-[11.5px] font-black uppercase tracking-[0.15em] text-slate-800 dark:text-zinc-300 flex items-center gap-1.5">
                <Sparkles size={13} className="text-indigo-500" /> Recommended Next Actions
              </h3>

              <div className="p-4 bg-indigo-50/30 dark:bg-indigo-950/20 border border-indigo-100/40 rounded-2xl">
                <div className="flex gap-2">
                  <UserCheck size={16} className="text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <span className="text-[12.5px] font-black text-indigo-900 dark:text-indigo-400 block leading-tight">
                      No Action Required
                    </span>
                    <p className="text-[11px] text-indigo-850 dark:text-zinc-400 leading-relaxed font-medium">
                      Your proposal has been successfully delivered. Client response is expected within 2 days.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* D. Similar Proposals (Seller navigation links) */}
            <div className="bg-white dark:bg-zinc-900 rounded-3xl p-6 border border-slate-150/60 dark:border-zinc-800/80 shadow-xs space-y-4 hover:shadow-md transition-shadow">
              <h3 className="text-[11.5px] font-black uppercase tracking-[0.15em] text-slate-800 dark:text-zinc-300">
                Similar Proposals
              </h3>

              <div className="space-y-3">
                {[
                  { title: "Landing Page Redesign", status: "Awaiting Review", color: "text-amber-600 bg-amber-50" },
                  { title: "Figma wireframe to code", status: "Awaiting Review", color: "text-amber-600 bg-amber-50" },
                  { title: "API Gateway setup", status: "Accepted", color: "text-emerald-600 bg-emerald-50" }
                ].map((p, idx) => (
                  <div key={idx} className="group/nav flex items-center justify-between p-3.5 bg-slate-50/50 dark:bg-zinc-900/40 hover:bg-slate-100/40 dark:hover:bg-zinc-900 rounded-2xl border border-slate-100/50 dark:border-zinc-800 transition-all cursor-pointer">
                    <div className="flex flex-col gap-0.5 min-w-0 pr-2">
                      <span className="text-[12.5px] font-extrabold text-slate-800 dark:text-zinc-200 truncate group-hover/nav:text-indigo-650 transition-colors">
                        {p.title}
                      </span>
                      <span className={`w-max px-2 py-0.5 rounded-full text-[8.5px] font-bold uppercase tracking-wider ${p.color}`}>
                        {p.status}
                      </span>
                    </div>
                    <ChevronRight size={13} className="text-slate-400 group-hover/nav:translate-x-0.5 transition-transform" />
                  </div>
                ))}
              </div>
            </div>

          </div>

        </div>
      </div>

      {/* Mobile Sticky Actions Footer */}
      <div className="fixed bottom-0 left-0 right-0 z-50 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md border-t border-slate-150 dark:border-zinc-800 p-4 flex md:hidden items-center justify-between gap-3 shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
        <div className="flex items-center gap-2 flex-1">
          <button
            onClick={handleShare}
            className="flex-1 h-10 bg-slate-50 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 rounded-xl text-[10px] font-bold uppercase tracking-widest flex items-center justify-center gap-1.5 border border-slate-200/60 dark:border-zinc-700 cursor-pointer"
          >
            <Share2 size={13} />
            <span>Share</span>
          </button>
          {proposal.status === "pending" && (
            <button
              onClick={() => onEditProposal(proposal)}
              className="flex-1 h-10 bg-indigo-600 text-white rounded-xl text-[10px] font-bold uppercase tracking-widest flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Edit3 size={13} />
              <span>Edit</span>
            </button>
          )}
        </div>
        {proposal.status === "pending" && (
          <button
            onClick={onWithdraw}
            className="w-10 h-10 bg-white dark:bg-zinc-800 border border-rose-100 dark:border-rose-950 text-rose-500 rounded-xl flex items-center justify-center cursor-pointer shadow-xs"
            title="Withdraw Proposal"
          >
            <X size={15} />
          </button>
        )}
      </div>
    </motion.div>
  );
}
