"use client";

import React from "react";
import { X, RotateCcw } from "lucide-react";

interface FilterChipsProps {
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  activeProjectFilter: string;
  setActiveProjectFilter: (c: string) => void;
  minBudget?: number;
  setMinBudget: (b?: number) => void;
  maxBudget?: number;
  setMaxBudget: (b?: number) => void;
  selectedSkills: string[];
  setSelectedSkills: (s: string[]) => void;
  experience: string;
  setExperience: (exp: string) => void;
  duration: string;
  setDuration: (dur: string) => void;
  projectType: string;
  setProjectType: (pt: string) => void;
  verifiedClient: boolean;
  setVerifiedClient: (v: boolean) => void;
  urgentOnly: boolean;
  setUrgentOnly: (u: boolean) => void;
  proposalsCount: string;
  setProposalsCount: (pc: string) => void;
  onResetAll: () => void;
}

export default function FilterChips({
  searchQuery,
  setSearchQuery,
  activeProjectFilter,
  setActiveProjectFilter,
  minBudget,
  setMinBudget,
  maxBudget,
  setMaxBudget,
  selectedSkills,
  setSelectedSkills,
  experience,
  setExperience,
  duration,
  setDuration,
  projectType,
  setProjectType,
  verifiedClient,
  setVerifiedClient,
  urgentOnly,
  setUrgentOnly,
  proposalsCount,
  setProposalsCount,
  onResetAll
}: FilterChipsProps) {
  
  const chips: { label: string; onClear: () => void }[] = [];

  if (searchQuery) {
    chips.push({
      label: `Search: "${searchQuery}"`,
      onClear: () => setSearchQuery("")
    });
  }

  if (activeProjectFilter && activeProjectFilter !== "All Projects") {
    chips.push({
      label: `Category: ${activeProjectFilter}`,
      onClear: () => setActiveProjectFilter("All Projects")
    });
  }

  if (minBudget !== undefined || maxBudget !== undefined) {
    let label = "Budget: ";
    if (minBudget !== undefined && maxBudget !== undefined) label += `₹${minBudget} - ₹${maxBudget}`;
    else if (minBudget !== undefined) label += `>= ₹${minBudget}`;
    else if (maxBudget !== undefined) label += `<= ₹${maxBudget}`;
    
    chips.push({
      label,
      onClear: () => {
        setMinBudget(undefined);
        setMaxBudget(undefined);
      }
    });
  }

  selectedSkills.forEach((skill) => {
    chips.push({
      label: `Skill: ${skill}`,
      onClear: () => setSelectedSkills(selectedSkills.filter((s) => s !== skill))
    });
  });

  if (experience && experience !== "all") {
    chips.push({
      label: `Level: ${experience.charAt(0).toUpperCase() + experience.slice(1)}`,
      onClear: () => setExperience("all")
    });
  }

  if (duration && duration !== "all") {
    let durLabel = `Duration: ${duration === "short" ? "< 7 Days" : duration === "medium" ? "8-30 Days" : "30+ Days"}`;
    chips.push({
      label: durLabel,
      onClear: () => setDuration("all")
    });
  }

  if (projectType && projectType !== "all") {
    chips.push({
      label: `Type: ${projectType === "fixed" ? "Fixed Price" : "Hourly"}`,
      onClear: () => setProjectType("all")
    });
  }

  if (verifiedClient) {
    chips.push({
      label: "Verified Client",
      onClear: () => setVerifiedClient(false)
    });
  }

  if (urgentOnly) {
    chips.push({
      label: "Urgent",
      onClear: () => setUrgentOnly(false)
    });
  }

  if (proposalsCount && proposalsCount !== "all") {
    let pcLabel = `Bids: ${proposalsCount === "low" ? "< 5 proposals" : proposalsCount === "medium" ? "5-15 proposals" : "15+ proposals"}`;
    chips.push({
      label: pcLabel,
      onClear: () => setProposalsCount("all")
    });
  }

  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2 mb-4 animate-fadeIn">
      <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
        Active Filters:
      </span>
      {chips.map((chip, idx) => (
        <span
          key={idx}
          className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-full text-xs font-bold font-plus-jakarta"
        >
          {chip.label}
          <button
            onClick={chip.onClear}
            className="hover:bg-indigo-100 dark:hover:bg-indigo-900/40 p-0.5 rounded-full text-indigo-500 transition-colors"
          >
            <X size={10} strokeWidth={3} />
          </button>
        </span>
      ))}
      <button
        onClick={onResetAll}
        className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-indigo-600 transition-colors ml-2"
      >
        <RotateCcw size={10} strokeWidth={3} />
        Clear All
      </button>
    </div>
  );
}
