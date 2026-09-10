"use client";

import React from "react";
import { Search, ArrowUpDown } from "lucide-react";

interface SellerMarketplaceToolbarProps {
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  sortBy: string;
  setSortBy: (sort: string) => void;
  projectsCount: number;
}

export default function SellerMarketplaceToolbar({
  searchQuery,
  setSearchQuery,
  sortBy,
  setSortBy,
  projectsCount
}: SellerMarketplaceToolbarProps) {
  return (
    <div className="bg-white dark:bg-slate-900/40 border border-slate-100 dark:border-white/5 rounded-2xl p-3 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 mb-4 shadow-[0_2px_12px_rgba(0,0,0,0.01)]">
      {/* Search Input wrapper */}
      <div className="relative flex-1 min-w-0">
        <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          placeholder="Search matched projects, keywords, or client names..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-slate-50 dark:bg-slate-950/40 border border-slate-100 dark:border-white/5 rounded-xl py-2.5 pl-11 pr-4 text-sm font-bold text-slate-800 dark:text-slate-200 placeholder:text-slate-400 outline-none focus:border-indigo-500/50 focus:ring-4 focus:ring-indigo-500/5 transition-all font-plus-jakarta"
        />
      </div>

      {/* Right details & Sorting */}
      <div className="flex items-center justify-between md:justify-end gap-4 shrink-0">
        <span className="text-xs font-bold text-slate-400 font-plus-jakarta shrink-0">
          {projectsCount} {projectsCount === 1 ? "project" : "projects"} found
        </span>
        
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-slate-50 dark:bg-slate-950/40 border border-slate-100 dark:border-white/5 flex items-center justify-center text-slate-400">
            <ArrowUpDown size={14} />
          </div>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="bg-slate-50 dark:bg-slate-950/40 border border-slate-100 dark:border-white/5 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 outline-none hover:border-indigo-200 dark:hover:border-indigo-900/40 transition-colors font-plus-jakarta cursor-pointer"
          >
            <option value="newest">Newest Posted</option>
            <option value="recommended">Recommended</option>
            <option value="budget_desc">Budget: High to Low</option>
            <option value="duration_asc">Shortest Duration</option>
          </select>
        </div>
      </div>
    </div>
  );
}
