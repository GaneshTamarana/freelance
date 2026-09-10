"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Sliders, Sparkles, CheckCircle2, Pencil } from "lucide-react";

interface ClientCompanyDetailsSectionProps {
  clientProfile?: {
    budgetRange?: string;
    preferredFreelancerLevel?: string;
    preferredSkills?: string[];
    whyFreelancersLove?: string[];
  };
  isOwnProfile?: boolean;
  readOnly?: boolean;
}

export default function ClientCompanyDetailsSection({
  clientProfile = {},
  isOwnProfile = false,
  readOnly = false,
}: ClientCompanyDetailsSectionProps) {
  const router = useRouter();

  const toolsUsed = clientProfile.preferredSkills || [];
  const whyFreelancersLove = clientProfile.whyFreelancersLove || [];

  return (
    <div className="flex flex-col gap-4 font-sans">
      {/* Card 1: Hiring Preferences */}
      <div className="bg-white dark:bg-zinc-900 rounded-[15px] p-4 sm:p-[26px_30px] shadow-2xs border border-slate-200/80 dark:border-zinc-800 duration-300 transition-all flex flex-col group">
        {/* Section Heading */}
        <div className="flex justify-between items-center h-[27px]">
          <div className="flex items-center gap-2.5">
            <div className="w-[27px] h-[27px] bg-slate-100 dark:bg-zinc-800 rounded-[11px] flex items-center justify-center shrink-0">
              <Sliders className="w-3.5 h-3.5 text-slate-600 dark:text-zinc-400" />
            </div>
            <h2 className="font-semibold text-base leading-none text-slate-900 dark:text-zinc-50">
              Hiring Preferences
            </h2>
          </div>

          {isOwnProfile && !readOnly && (
            <button
              type="button"
              onClick={() => router.push("/client/profile/edit#hiring-preferences")}
              className="font-bold text-sm leading-none uppercase text-brand-primary dark:text-brand-primary-light hover:text-brand-primary-hover transition-colors flex items-center gap-1.5 cursor-pointer py-1.5 px-2.5 rounded-md hover:bg-brand-primary/5"
            >
              <Pencil className="w-3.5 h-3.5 stroke-[2.2]" />
              <span>EDIT</span>
            </button>
          )}
        </div>

        {/* Grid of Preferences */}
        <div className="pt-4.5 grid grid-cols-1 sm:grid-cols-2 gap-x-8">
          <div className="flex justify-between items-center py-2.5 border-b border-slate-100 dark:border-zinc-800 min-h-[38px] gap-2">
            <span className="text-sm leading-[20px] text-slate-500 dark:text-zinc-400 shrink-0">
              Project Budget
            </span>
            <span className="font-medium text-sm leading-[20px] text-slate-900 dark:text-zinc-100 text-right">
              {clientProfile.budgetRange || "-"}
            </span>
          </div>

          <div className="flex justify-between items-center py-2.5 border-b border-slate-100 dark:border-zinc-800 min-h-[38px] gap-2">
            <span className="text-sm leading-[20px] text-slate-500 dark:text-zinc-400 shrink-0">
              Preferred Experience Level
            </span>
            <span className="font-medium text-sm leading-[20px] text-slate-900 dark:text-zinc-100 text-right">
              {clientProfile.preferredFreelancerLevel || "-"}
            </span>
          </div>
        </div>

        {/* PREFERRED SKILLS */}
        <div className="pt-5">
          <span className="font-semibold text-xs leading-[16px] tracking-wider uppercase text-slate-500 dark:text-zinc-400 block mb-2.5">
            Preferred Skills
          </span>
          <div className="flex flex-wrap gap-2">
            {toolsUsed.length === 0 ? (
              <span className="text-xs text-slate-400 dark:text-zinc-500 font-medium italic">
                No preferred skills specified.
              </span>
            ) : (
              toolsUsed.map((tool: string) => (
                <span
                  key={tool}
                  className="px-3 py-1 bg-brand-primary/10 border border-brand-primary/20 rounded-lg font-medium text-sm leading-[20px] text-brand-primary dark:text-brand-primary-light"
                >
                  {tool}
                </span>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Card 2: Why Freelancers Love Working Here */}
      <div className="bg-white dark:bg-zinc-900 rounded-[15px] p-4 sm:p-[26px_30px] shadow-2xs border border-slate-200/80 dark:border-zinc-800 duration-300 transition-all flex flex-col group">
        {/* Section Heading */}
        <div className="flex justify-between items-center h-[27px]">
          <div className="flex items-center gap-2.5">
            <div className="w-[27px] h-[27px] bg-slate-100 dark:bg-zinc-800 rounded-[11px] flex items-center justify-center shrink-0">
              <Sparkles className="w-3.5 h-3.5 text-slate-600 dark:text-zinc-400" />
            </div>
            <h2 className="font-semibold text-base leading-none text-slate-900 dark:text-zinc-50">
              Why Freelancers Love Working Here
            </h2>
          </div>

          {isOwnProfile && !readOnly && (
            <button
              type="button"
              onClick={() => router.push("/client/profile/edit#why-love")}
              className="font-bold text-sm leading-none uppercase text-brand-primary dark:text-brand-primary-light hover:text-brand-primary-hover transition-colors flex items-center gap-1.5 cursor-pointer py-1.5 px-2.5 rounded-md hover:bg-brand-primary/5"
            >
              <Pencil className="w-3.5 h-3.5 stroke-[2.2]" />
              <span>EDIT</span>
            </button>
          )}
        </div>

        {/* Highlight Cards */}
        <div className="pt-4.5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {whyFreelancersLove.length === 0 ? (
            <div className="col-span-full py-4 text-center">
              <span className="text-xs text-slate-400 dark:text-zinc-500 italic">No highlights specified yet.</span>
            </div>
          ) : (
            whyFreelancersLove.map((item: string, idx: number) => (
              <div
                key={idx}
                className="p-3.5 gap-3 bg-slate-50 dark:bg-zinc-800/60 rounded-xl flex items-start min-h-[58px] min-w-0"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                <span className="text-sm leading-[20px] text-slate-700 dark:text-zinc-300 break-words min-w-0 flex-1">
                  {item}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
