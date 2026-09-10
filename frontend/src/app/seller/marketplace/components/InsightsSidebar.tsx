"use client";

import React from "react";
import { Sparkles, TrendingUp, Lightbulb, Bookmark, BarChart3, ArrowRight } from "lucide-react";

interface InsightsSidebarProps {
  recommendedProjects: any[];
  savedProjects: any[];
  onSelectProject: (project: any) => void;
  trendingSkills: string[];
}

export default function InsightsSidebar({
  recommendedProjects,
  savedProjects,
  onSelectProject,
  trendingSkills
}: InsightsSidebarProps) {
  
  const tips = [
    "Write a clear, customized intro matching requirements.",
    "Mention specific milestones and timeline deliveries.",
    "Keep communications professional and upload past work drafts."
  ];

  return (
    <div className="space-y-6">
      {/* 1. Recommended Projects */}
      <div className="bg-white dark:bg-slate-900/40 border border-slate-100 dark:border-white/5 rounded-2xl p-4 shadow-[0_2px_12px_rgba(0,0,0,0.01)]">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-6 h-6 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
            <Sparkles size={12} strokeWidth={2.5} />
          </div>
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 font-plus-jakarta">
            Recommended For You
          </h3>
        </div>
        
        <div className="space-y-3">
          {recommendedProjects.slice(0, 3).map((project) => (
            <div
              key={project._id}
              onClick={() => onSelectProject(project)}
              className="group cursor-pointer block p-2.5 rounded-xl bg-slate-50 hover:bg-indigo-50/40 dark:bg-slate-950/20 dark:hover:bg-indigo-950/10 border border-slate-100 dark:border-white/5 hover:border-indigo-100 dark:hover:border-indigo-900/20 transition-all duration-300"
            >
              <h4 className="text-xs font-black text-slate-700 dark:text-slate-300 line-clamp-1 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 font-plus-jakarta">
                {project.title}
              </h4>
              <div className="flex justify-between items-center mt-1">
                <span className="text-[10px] font-bold text-slate-400">
                  ₹{project.budgetMax?.toLocaleString()} max
                </span>
                <span className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center gap-0.5">
                  View <ArrowRight size={10} strokeWidth={3} />
                </span>
              </div>
            </div>
          ))}
          {recommendedProjects.length === 0 && (
            <span className="text-[11px] font-bold text-slate-400 block pt-1">
              Add skills to your profile to get matches.
            </span>
          )}
        </div>
      </div>

      {/* 2. Trending Skills */}
      <div className="bg-white dark:bg-slate-900/40 border border-slate-100 dark:border-white/5 rounded-2xl p-4 shadow-[0_2px_12px_rgba(0,0,0,0.01)]">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-6 h-6 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
            <TrendingUp size={12} strokeWidth={2.5} />
          </div>
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 font-plus-jakarta">
            Trending Skills
          </h3>
        </div>
        <div className="flex flex-wrap gap-1.5 pt-1">
          {trendingSkills.map((skill) => (
            <span
              key={skill}
              className="text-[9px] font-black text-indigo-600/90 dark:text-indigo-400/90 bg-indigo-50/50 dark:bg-indigo-950/20 px-2 py-0.5 rounded-lg border border-indigo-50 dark:border-indigo-900/10"
            >
              {skill}
            </span>
          ))}
        </div>
      </div>

      {/* 3. Proposal Tips */}
      <div className="bg-white dark:bg-slate-900/40 border border-slate-100 dark:border-white/5 rounded-2xl p-4 shadow-[0_2px_12px_rgba(0,0,0,0.01)]">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-6 h-6 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
            <Lightbulb size={12} strokeWidth={2.5} />
          </div>
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 font-plus-jakarta">
            Proposal Tips
          </h3>
        </div>
        <ul className="space-y-2.5 pt-1">
          {tips.map((tip, idx) => (
            <li key={idx} className="flex gap-2 items-start text-[11px] font-bold text-slate-500 dark:text-slate-400 leading-relaxed font-plus-jakarta">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0 mt-1.5" />
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* 4. Saved Projects */}
      <div className="bg-white dark:bg-slate-900/40 border border-slate-100 dark:border-white/5 rounded-2xl p-4 shadow-[0_2px_12px_rgba(0,0,0,0.01)]">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-6 h-6 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
            <Bookmark size={12} strokeWidth={2.5} />
          </div>
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 font-plus-jakarta">
            Saved Projects ({savedProjects.length})
          </h3>
        </div>
        <div className="space-y-2">
          {savedProjects.slice(0, 3).map((project) => (
            <div
              key={project._id || project.id}
              onClick={() => onSelectProject(project)}
              className="text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer flex justify-between items-center font-plus-jakarta truncate"
            >
              <span>{project.title}</span>
              <ArrowRight size={10} className="text-slate-450 shrink-0" />
            </div>
          ))}
          {savedProjects.length === 0 && (
            <span className="text-[11px] font-bold text-slate-450 block pt-1">
              No saved projects yet.
            </span>
          )}
        </div>
      </div>

      {/* 5. Market Trends */}
      <div className="bg-white dark:bg-slate-900/40 border border-slate-100 dark:border-white/5 rounded-2xl p-4 shadow-[0_2px_12px_rgba(0,0,0,0.01)]">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-6 h-6 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
            <BarChart3 size={12} strokeWidth={2.5} />
          </div>
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 font-plus-jakarta">
            Market Insights
          </h3>
        </div>
        <div className="space-y-1 pt-1">
          <span className="text-[10px] font-black text-slate-400 uppercase block leading-tight">Demand Spike</span>
          <span className="text-[11.5px] font-extrabold text-slate-700 dark:text-slate-300 font-plus-jakarta block">
            React and NextJS demands are up 14.2% this week.
          </span>
        </div>
      </div>
    </div>
  );
}
