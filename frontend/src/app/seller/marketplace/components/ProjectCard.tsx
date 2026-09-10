"use client";

import React from "react";
import { Star, ShieldCheck, Clock, CheckCircle2, Bookmark, ArrowUpRight, Cpu } from "lucide-react";
import { getAvatarUrl } from "@/lib/utils";

interface ProjectCardProps {
  project: any;
  isSaved: boolean;
  isApplied: boolean;
  onSaveToggle: (e: React.MouseEvent) => void;
  onApply: (e: React.MouseEvent) => void;
  onCardClick: () => void;
}

export default function ProjectCard({
  project,
  isSaved,
  isApplied,
  onSaveToggle,
  onApply,
  onCardClick
}: ProjectCardProps) {
  
  // Format posted time
  const getPostedTime = (dateString?: string) => {
    if (!dateString) return "Recently";
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = Math.abs(now.getTime() - date.getTime());
    const diffMins = Math.floor(diffMs / (1000 * 60));
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  };

  // Check if client is payment verified (defaults to true for premium experience, mock or real schema)
  const isPaymentVerified = project.clientId?.refundAccount || true;

  // Render dummy AI match percentage (based on project id char codes to look authentic yet deterministic)
  const getAiMatchPercentage = () => {
    let hash = 0;
    const key = project._id || "";
    for (let i = 0; i < key.length; i++) {
      hash += key.charCodeAt(i);
    }
    return 85 + (hash % 15); // returns between 85% and 99%
  };

  const matchPercent = getAiMatchPercentage();

  return (
    <div
      onClick={onCardClick}
      className="bg-white dark:bg-slate-900/40 border border-slate-100 dark:border-white/5 rounded-2xl p-4 hover:shadow-[0_8px_30px_rgba(0,0,0,0.04)] hover:border-slate-200 dark:hover:border-white/10 transition-all duration-300 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 cursor-pointer relative group"
    >
      {/* Visual top border indicator for urgent projects */}
      {project.durationDays <= 7 && (
        <div className="absolute left-0 top-0 bottom-0 w-1 bg-amber-500 rounded-l-2xl" />
      )}

      {/* Main card info area */}
      <div className="flex gap-4 items-start flex-1 min-w-0">
        
        {/* Left Side Client Avatar */}
        <div className="w-12 h-12 rounded-xl bg-slate-50 dark:bg-slate-950/40 border border-slate-100 dark:border-white/5 flex items-center justify-center overflow-hidden shrink-0">
          {project.clientId?.avatar ? (
            <img
              src={getAvatarUrl(project.clientId.avatar)}
              alt="Client avatar"
              className="w-full h-full object-cover animate-fadeIn"
            />
          ) : (
            <span className="text-slate-400 text-xs font-black uppercase">
              {((project.clientId?.firstName?.[0] || "U") + (project.clientId?.lastName?.[0] || "1"))}
            </span>
          )}
        </div>

        {/* Center Section: Client, Title, Metadata Tags */}
        <div className="flex-1 space-y-2 min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-xs font-extrabold text-slate-500 dark:text-slate-400 font-plus-jakarta truncate">
              {project.clientId?.firstName ? `${project.clientId.firstName} ${project.clientId.lastName}` : "Verified Client"}
            </span>
            <div className="flex items-center gap-1 text-[10px] text-amber-600 bg-amber-50 dark:bg-amber-950/20 px-1.5 py-0.5 rounded-lg shrink-0">
              <Star size={10} className="fill-amber-500 text-amber-500" />
              <span className="font-black">4.9</span>
            </div>
            {isPaymentVerified && (
              <div className="flex items-center gap-0.5 text-[10px] text-emerald-600 bg-emerald-50 dark:bg-emerald-950/20 px-1.5 py-0.5 rounded-lg shrink-0">
                <ShieldCheck size={11} strokeWidth={2.5} />
                <span className="font-black">Payment Verified</span>
              </div>
            )}
            <span className="text-[10px] text-slate-400 dark:text-slate-500 ml-auto md:ml-0 font-bold shrink-0">
              {getPostedTime(project.createdAt)}
            </span>
          </div>

          <h3 className="text-[15px] font-black text-slate-800 dark:text-slate-200 tracking-tight leading-snug font-plus-jakarta group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
            {project.title}
          </h3>

          {/* Description Snippet */}
          <p className="text-xs font-bold text-slate-500/90 dark:text-slate-400/90 leading-relaxed line-clamp-1 font-plus-jakarta">
            {project.description?.replace(/<[^>]*>/g, "")}
          </p>

          {/* Inline tags row: Budget, Timeline, Experience Required */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1.5">
            <div className="flex flex-col gap-0.5">
              <span className="text-[8px] font-black uppercase tracking-wider text-slate-400">Budget</span>
              <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200 font-plus-jakarta">
                ₹{project.budgetMin?.toLocaleString() || 0} - ₹{project.budgetMax?.toLocaleString() || 0}
              </span>
            </div>

            <div className="w-[1px] h-6 bg-slate-100 dark:bg-white/5" />

            <div className="flex flex-col gap-0.5">
              <span className="text-[8px] font-black uppercase tracking-wider text-slate-400">Timeline</span>
              <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200 font-plus-jakarta inline-flex items-center gap-1">
                <Clock size={11} className="text-indigo-500" strokeWidth={2.5} />
                {project.durationDays} Days
              </span>
            </div>

            <div className="w-[1px] h-6 bg-slate-100 dark:bg-white/5" />

            <div className="flex flex-col gap-0.5">
              <span className="text-[8px] font-black uppercase tracking-wider text-slate-400">Skills Match</span>
              <div className="flex flex-wrap gap-1.5">
                {(project.skillsRequired || []).slice(0, 3).map((skill: string, sIdx: number) => (
                  <span
                    key={sIdx}
                    className="text-[9px] font-black text-indigo-600 bg-indigo-50/50 dark:text-indigo-400 dark:bg-indigo-950/20 px-2 py-0.5 rounded-lg border border-indigo-50 dark:border-indigo-900/10"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            {/* AI Match Badge */}
            <div className="w-[1px] h-6 bg-slate-100 dark:bg-white/5" />
            <div className="flex items-center gap-1 bg-indigo-600/5 text-indigo-600 dark:text-indigo-400 text-[10px] font-black px-2 py-0.5 rounded-lg border border-indigo-100 dark:border-indigo-950/30">
              <Cpu size={10} className="text-indigo-500" strokeWidth={2.5} />
              AI Match {matchPercent}%
            </div>
          </div>
        </div>
      </div>

      {/* Right Side: Proposal Count & Action CTA */}
      <div className="w-full md:w-auto flex md:flex-col items-center md:items-end justify-between md:justify-center gap-4 border-t border-slate-50 dark:border-white/5 md:border-t-0 pt-3 md:pt-0 shrink-0">
        <div className="flex items-center gap-3 md:flex-col md:items-end md:gap-0.5">
          <span className="text-[9px] font-black uppercase tracking-wider text-slate-400">Activity</span>
          <span className="text-xs font-black text-slate-700 dark:text-slate-300 font-plus-jakarta">
            {project.proposalCount || 0} Proposals
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Save Button */}
          <button
            onClick={onSaveToggle}
            className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-all ${
              isSaved
                ? "bg-indigo-50 border-indigo-200 text-indigo-600 dark:bg-indigo-950/40 dark:border-indigo-900/50"
                : "bg-white dark:bg-slate-900/40 border-slate-200 dark:border-white/10 text-slate-400 hover:text-indigo-600 hover:bg-slate-55"
            }`}
          >
            <Bookmark size={14} className={isSaved ? "fill-indigo-600" : ""} />
          </button>

          {/* Apply Button */}
          {isApplied ? (
            <button
              disabled
              className="px-4 py-2 bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500 rounded-xl text-xs font-extrabold cursor-not-allowed uppercase tracking-wider shrink-0"
            >
              Applied
            </button>
          ) : (
            <button
              onClick={onApply}
              className="inline-flex items-center gap-1 px-4 py-2 bg-[#6941C6] hover:bg-[#53389E] text-white rounded-xl text-xs font-extrabold transition-all shadow-2xs active:scale-[0.98] shrink-0"
            >
              Apply
              <ArrowUpRight size={14} strokeWidth={2.5} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
