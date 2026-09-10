"use client";

import React from "react";
import { Plus, FolderOpen, Bookmark, Briefcase, Users, Zap, MapPin } from "lucide-react";
import Link from "next/link";

interface SellerMarketplaceHeroProps {
  activeCount: number;
  newTodayCount: number;
  verifiedCount: number;
  remoteCount: number;
  onBrowseCategories: () => void;
  onShowSaved: () => void;
  showSavedOnly: boolean;
}

export default function SellerMarketplaceHero({
  activeCount,
  newTodayCount,
  verifiedCount,
  remoteCount,
  onBrowseCategories,
  onShowSaved,
  showSavedOnly
}: SellerMarketplaceHeroProps) {
  return (
    <div className="relative overflow-hidden bg-gradient-to-r from-slate-900 via-indigo-950/20 to-slate-900 border border-slate-800/40 rounded-3xl p-6 sm:p-8 mb-6 shadow-md md:h-[180px] flex flex-col justify-between">
      {/* Background radial effects */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(99,102,241,0.06),transparent_40%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,rgba(16,185,129,0.03),transparent_40%)]" />
      
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 relative z-10 w-full">
        {/* Title and Subtitle */}
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight font-plus-jakarta mb-1">
            Project Marketplace
          </h1>
          <p className="text-xs sm:text-sm font-bold text-slate-400 font-plus-jakarta">
            Discover verified client projects tailored to your skills.
          </p>
        </div>

        {/* Discovery Action Buttons */}
        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Link
            href="/seller/create-gig"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold text-xs transition-all shadow-md shadow-indigo-600/10 active:scale-[0.98]"
          >
            <Plus size={14} strokeWidth={3} />
            Create Gig
          </Link>
          <button
            onClick={onBrowseCategories}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-white/5 hover:bg-white/10 text-slate-200 border border-slate-700/50 rounded-xl font-bold text-xs transition-all active:scale-[0.98]"
          >
            <FolderOpen size={14} />
            Categories
          </button>
          <button
            onClick={onShowSaved}
            className={`inline-flex items-center gap-1.5 px-4 py-2 border rounded-xl font-bold text-xs transition-all active:scale-[0.98] ${
              showSavedOnly
                ? "bg-indigo-50/10 border-indigo-500/50 text-indigo-400"
                : "bg-white/5 hover:bg-white/10 border-slate-700/50 text-slate-200"
            }`}
          >
            <Bookmark size={14} className={showSavedOnly ? "fill-indigo-400" : ""} />
            Saved Projects
          </button>
        </div>
      </div>

      {/* Discovery Metrics Row */}
      <div className="flex flex-wrap items-center gap-x-8 gap-y-3 pt-6 md:pt-0 border-t border-slate-800/60 md:border-none relative z-10 w-full">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-indigo-500/10 flex items-center justify-center text-indigo-400 shrink-0">
            <Briefcase size={12} strokeWidth={2.5} />
          </div>
          <span className="text-[11px] sm:text-xs font-bold text-slate-300 font-plus-jakarta">
            <strong className="text-white font-extrabold">{activeCount}</strong> Active Projects
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400 shrink-0">
            <Zap size={12} strokeWidth={2.5} />
          </div>
          <span className="text-[11px] sm:text-xs font-bold text-slate-300 font-plus-jakarta">
            <strong className="text-white font-extrabold">{newTodayCount}</strong> New Today
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-400 shrink-0">
            <Users size={12} strokeWidth={2.5} />
          </div>
          <span className="text-[11px] sm:text-xs font-bold text-slate-300 font-plus-jakarta">
            <strong className="text-white font-extrabold">{verifiedCount}</strong> Verified Clients
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-400 shrink-0">
            <MapPin size={12} strokeWidth={2.5} />
          </div>
          <span className="text-[11px] sm:text-xs font-bold text-slate-300 font-plus-jakarta">
            <strong className="text-white font-extrabold">{remoteCount}</strong> Remote / Urgent
          </span>
        </div>
      </div>
    </div>
  );
}
