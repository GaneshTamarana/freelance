"use client";

import React, { useState } from "react";
import { Filter, ChevronDown, Check, RotateCcw } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface SellerFiltersSidebarProps {
  // Category / active category
  activeProjectFilter: string;
  setActiveProjectFilter: (c: string) => void;
  categories: string[];
  
  // Budget
  minBudget?: number;
  setMinBudget: (b?: number) => void;
  maxBudget?: number;
  setMaxBudget: (b?: number) => void;
  
  // Skills list available in marketplace
  availableSkills: string[];
  selectedSkills: string[];
  setSelectedSkills: (skills: string[]) => void;
  
  // Experience
  experience: string;
  setExperience: (exp: string) => void;
  
  // Duration
  duration: string;
  setDuration: (dur: string) => void;
  
  // Project Type
  projectType: string;
  setProjectType: (pt: string) => void;
  
  // Client Rating
  clientRating: string;
  setClientRating: (rating: string) => void;

  // Additional Checkboxes
  verifiedClient: boolean;
  setVerifiedClient: (v: boolean) => void;
  urgentOnly: boolean;
  setUrgentOnly: (u: boolean) => void;
  
  // Proposal Density
  proposalsCount: string;
  setProposalsCount: (pc: string) => void;
  
  onReset: () => void;
}

export default function SellerFiltersSidebar({
  activeProjectFilter,
  setActiveProjectFilter,
  categories,
  minBudget,
  setMinBudget,
  maxBudget,
  setMaxBudget,
  availableSkills,
  selectedSkills,
  setSelectedSkills,
  experience,
  setExperience,
  duration,
  setDuration,
  projectType,
  setProjectType,
  clientRating,
  setClientRating,
  verifiedClient,
  setVerifiedClient,
  urgentOnly,
  setUrgentOnly,
  proposalsCount,
  setProposalsCount,
  onReset
}: SellerFiltersSidebarProps) {
  
  // Accordion open states
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    category: true,
    budget: true,
    skills: true,
    experience: false,
    duration: false,
    traits: true,
    proposals: false
  });

  const [skillsSearch, setSkillsSearch] = useState("");

  const toggleSection = (section: string) => {
    setOpenSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  const handleSkillToggle = (skill: string) => {
    if (selectedSkills.includes(skill)) {
      setSelectedSkills(selectedSkills.filter((s) => s !== skill));
    } else {
      setSelectedSkills([...selectedSkills, skill]);
    }
  };

  // Filter skills matching search
  const filteredSkills = availableSkills.filter((s) =>
    s.toLowerCase().includes(skillsSearch.toLowerCase())
  );

  return (
    <div className="bg-white dark:bg-slate-900/40 border border-slate-100 dark:border-white/5 rounded-2xl p-4 md:p-5 shadow-[0_2px_12px_rgba(0,0,0,0.01)] space-y-4">
      {/* Sidebar Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/5">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
            <Filter size={14} strokeWidth={2.5} />
          </div>
          <h2 className="text-sm font-black tracking-tight text-slate-800 dark:text-slate-200 font-plus-jakarta uppercase">
            Filters
          </h2>
        </div>
        <button
          onClick={onReset}
          className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-indigo-600 hover:text-indigo-500 transition-colors"
        >
          <RotateCcw size={10} strokeWidth={3} />
          Reset
        </button>
      </div>

      <div className="space-y-3.5 max-h-[calc(100vh-220px)] overflow-y-auto pr-1 custom-scrollbar">
        
        {/* Category Accordion */}
        <div className="border-b border-slate-100 dark:border-white/5 pb-3">
          <button
            onClick={() => toggleSection("category")}
            className="flex items-center justify-between w-full text-left font-bold text-xs text-slate-700 dark:text-slate-300 font-plus-jakarta uppercase tracking-wider py-1.5"
          >
            Category
            <ChevronDown
              size={14}
              className={`text-slate-400 transition-transform ${openSections.category ? "rotate-180" : ""}`}
            />
          </button>
          
          <AnimatePresence initial={false}>
            {openSections.category && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden pt-2"
              >
                <select
                  value={activeProjectFilter}
                  onChange={(e) => setActiveProjectFilter(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950/40 border border-slate-100 dark:border-white/5 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 outline-none hover:border-indigo-200 transition-colors font-plus-jakarta cursor-pointer"
                >
                  <option value="All Projects">All Categories</option>
                  {categories.filter((c) => c !== "All Projects").map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Budget Accordion */}
        <div className="border-b border-slate-100 dark:border-white/5 pb-3">
          <button
            onClick={() => toggleSection("budget")}
            className="flex items-center justify-between w-full text-left font-bold text-xs text-slate-700 dark:text-slate-300 font-plus-jakarta uppercase tracking-wider py-1.5"
          >
            Budget Range
            <ChevronDown
              size={14}
              className={`text-slate-400 transition-transform ${openSections.budget ? "rotate-180" : ""}`}
            />
          </button>

          <AnimatePresence initial={false}>
            {openSections.budget && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden pt-2 space-y-2"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    placeholder="Min"
                    value={minBudget !== undefined ? minBudget : ""}
                    onChange={(e) => setMinBudget(e.target.value ? parseInt(e.target.value) : undefined)}
                    className="w-full bg-slate-50 dark:bg-slate-950/40 border border-slate-100 dark:border-white/5 rounded-lg py-1.5 px-3 text-xs font-bold text-slate-800 dark:text-slate-200 placeholder:text-slate-400 outline-none focus:border-indigo-500/50 transition-all font-plus-jakarta"
                  />
                  <span className="text-slate-400 text-xs font-bold">to</span>
                  <input
                    type="number"
                    placeholder="Max"
                    value={maxBudget !== undefined ? maxBudget : ""}
                    onChange={(e) => setMaxBudget(e.target.value ? parseInt(e.target.value) : undefined)}
                    className="w-full bg-slate-50 dark:bg-slate-950/40 border border-slate-100 dark:border-white/5 rounded-lg py-1.5 px-3 text-xs font-bold text-slate-800 dark:text-slate-200 placeholder:text-slate-400 outline-none focus:border-indigo-500/50 transition-all font-plus-jakarta"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Skills Accordion */}
        <div className="border-b border-slate-100 dark:border-white/5 pb-3">
          <button
            onClick={() => toggleSection("skills")}
            className="flex items-center justify-between w-full text-left font-bold text-xs text-slate-700 dark:text-slate-300 font-plus-jakarta uppercase tracking-wider py-1.5"
          >
            Skills Required
            <ChevronDown
              size={14}
              className={`text-slate-400 transition-transform ${openSections.skills ? "rotate-180" : ""}`}
            />
          </button>

          <AnimatePresence initial={false}>
            {openSections.skills && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden pt-2 space-y-2"
              >
                {availableSkills.length > 5 && (
                  <input
                    type="text"
                    placeholder="Search skills..."
                    value={skillsSearch}
                    onChange={(e) => setSkillsSearch(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950/40 border border-slate-100 dark:border-white/5 rounded-lg py-1.5 px-3 text-[11px] font-bold text-slate-800 dark:text-slate-200 placeholder:text-slate-400 outline-none focus:border-indigo-500/50 transition-all font-plus-jakarta"
                  />
                )}
                <div className="max-h-[140px] overflow-y-auto space-y-1.5 pr-1 custom-scrollbar">
                  {filteredSkills.map((skill) => {
                    const isChecked = selectedSkills.includes(skill);
                    return (
                      <label
                        key={skill}
                        onClick={() => handleSkillToggle(skill)}
                        className="flex items-center gap-2 py-0.5 cursor-pointer select-none group"
                      >
                        <div className={`w-3.5 h-3.5 rounded border transition-colors flex items-center justify-center shrink-0 ${
                          isChecked
                            ? "bg-indigo-600 border-indigo-600 text-white"
                            : "bg-slate-50 dark:bg-slate-950/40 border-slate-200 dark:border-white/10 group-hover:border-indigo-300"
                        }`}>
                          {isChecked && <Check size={10} strokeWidth={4} />}
                        </div>
                        <span className="text-xs font-bold text-slate-600 dark:text-slate-400 group-hover:text-slate-800 dark:group-hover:text-slate-200 transition-colors font-plus-jakarta truncate">
                          {skill}
                        </span>
                      </label>
                    );
                  })}
                  {filteredSkills.length === 0 && (
                    <span className="text-[10px] font-bold text-slate-400 block pt-1">
                      No skills match search
                    </span>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Experience Level Accordion */}
        <div className="border-b border-slate-100 dark:border-white/5 pb-3">
          <button
            onClick={() => toggleSection("experience")}
            className="flex items-center justify-between w-full text-left font-bold text-xs text-slate-700 dark:text-slate-300 font-plus-jakarta uppercase tracking-wider py-1.5"
          >
            Experience Required
            <ChevronDown
              size={14}
              className={`text-slate-400 transition-transform ${openSections.experience ? "rotate-180" : ""}`}
            />
          </button>

          <AnimatePresence initial={false}>
            {openSections.experience && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden pt-2 space-y-1.5"
              >
                {[
                  { value: "all", label: "All Experience Levels" },
                  { value: "entry", label: "Entry Level" },
                  { value: "intermediate", label: "Intermediate" },
                  { value: "expert", label: "Expert / Lead" }
                ].map((item) => (
                  <label
                    key={item.value}
                    onClick={() => setExperience(item.value)}
                    className="flex items-center gap-2 cursor-pointer select-none group py-0.5"
                  >
                    <div className="w-3.5 h-3.5 rounded-full border border-slate-200 dark:border-white/10 flex items-center justify-center shrink-0">
                      {experience === item.value && (
                        <div className="w-1.5 h-1.5 rounded-full bg-indigo-600" />
                      )}
                    </div>
                    <span className={`text-xs font-bold font-plus-jakarta transition-colors ${
                      experience === item.value
                        ? "text-indigo-600 dark:text-indigo-400"
                        : "text-slate-600 dark:text-slate-400 group-hover:text-slate-800 dark:group-hover:text-slate-200"
                    }`}>
                      {item.label}
                    </span>
                  </label>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Project Traits Checkboxes */}
        <div className="border-b border-slate-100 dark:border-white/5 pb-3">
          <button
            onClick={() => toggleSection("traits")}
            className="flex items-center justify-between w-full text-left font-bold text-xs text-slate-700 dark:text-slate-300 font-plus-jakarta uppercase tracking-wider py-1.5"
          >
            Project Traits
            <ChevronDown
              size={14}
              className={`text-slate-400 transition-transform ${openSections.traits ? "rotate-180" : ""}`}
            />
          </button>

          <AnimatePresence initial={false}>
            {openSections.traits && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden pt-2 space-y-2"
              >
                {/* Payment Verified */}
                <label
                  onClick={() => setVerifiedClient(!verifiedClient)}
                  className="flex items-center gap-2 cursor-pointer select-none group py-0.5"
                >
                  <div className={`w-3.5 h-3.5 rounded border transition-colors flex items-center justify-center shrink-0 ${
                    verifiedClient
                      ? "bg-indigo-600 border-indigo-600 text-white"
                      : "bg-slate-50 dark:bg-slate-950/40 border-slate-200 dark:border-white/10 group-hover:border-indigo-300"
                  }`}>
                    {verifiedClient && <Check size={10} strokeWidth={4} />}
                  </div>
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-400 group-hover:text-slate-800 dark:group-hover:text-slate-200 transition-colors font-plus-jakarta">
                    Payment Verified
                  </span>
                </label>

                {/* Urgent Projects */}
                <label
                  onClick={() => setUrgentOnly(!urgentOnly)}
                  className="flex items-center gap-2 cursor-pointer select-none group py-0.5"
                >
                  <div className={`w-3.5 h-3.5 rounded border transition-colors flex items-center justify-center shrink-0 ${
                    urgentOnly
                      ? "bg-indigo-600 border-indigo-600 text-white"
                      : "bg-slate-50 dark:bg-slate-950/40 border-slate-200 dark:border-white/10 group-hover:border-indigo-300"
                  }`}>
                    {urgentOnly && <Check size={10} strokeWidth={4} />}
                  </div>
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-400 group-hover:text-slate-800 dark:group-hover:text-slate-200 transition-colors font-plus-jakarta">
                    Urgent / Immediate
                  </span>
                </label>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Project Duration */}
        <div className="border-b border-slate-100 dark:border-white/5 pb-3">
          <button
            onClick={() => toggleSection("duration")}
            className="flex items-center justify-between w-full text-left font-bold text-xs text-slate-700 dark:text-slate-300 font-plus-jakarta uppercase tracking-wider py-1.5"
          >
            Timeline / Duration
            <ChevronDown
              size={14}
              className={`text-slate-400 transition-transform ${openSections.duration ? "rotate-180" : ""}`}
            />
          </button>

          <AnimatePresence initial={false}>
            {openSections.duration && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden pt-2 space-y-1.5"
              >
                {[
                  { value: "all", label: "All Project Timelines" },
                  { value: "short", label: "Short Term (< 7 Days)" },
                  { value: "medium", label: "Medium Term (8-30 Days)" },
                  { value: "long", label: "Long Term (30+ Days)" }
                ].map((item) => (
                  <label
                    key={item.value}
                    onClick={() => setDuration(item.value)}
                    className="flex items-center gap-2 cursor-pointer select-none group py-0.5"
                  >
                    <div className="w-3.5 h-3.5 rounded-full border border-slate-200 dark:border-white/10 flex items-center justify-center shrink-0">
                      {duration === item.value && (
                        <div className="w-1.5 h-1.5 rounded-full bg-indigo-600" />
                      )}
                    </div>
                    <span className={`text-xs font-bold font-plus-jakarta transition-colors ${
                      duration === item.value
                        ? "text-indigo-600 dark:text-indigo-400"
                        : "text-slate-600 dark:text-slate-400 group-hover:text-slate-800 dark:group-hover:text-slate-200"
                    }`}>
                      {item.label}
                    </span>
                  </label>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Proposals Density */}
        <div className="pb-2">
          <button
            onClick={() => toggleSection("proposals")}
            className="flex items-center justify-between w-full text-left font-bold text-xs text-slate-700 dark:text-slate-300 font-plus-jakarta uppercase tracking-wider py-1.5"
          >
            Proposal Density
            <ChevronDown
              size={14}
              className={`text-slate-400 transition-transform ${openSections.proposals ? "rotate-180" : ""}`}
            />
          </button>

          <AnimatePresence initial={false}>
            {openSections.proposals && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden pt-2 space-y-1.5"
              >
                {[
                  { value: "all", label: "Any Proposals Count" },
                  { value: "low", label: "Less than 5 proposals" },
                  { value: "medium", label: "5 to 15 proposals" },
                  { value: "high", label: "15+ proposals" }
                ].map((item) => (
                  <label
                    key={item.value}
                    onClick={() => setProposalsCount(item.value)}
                    className="flex items-center gap-2 cursor-pointer select-none group py-0.5"
                  >
                    <div className="w-3.5 h-3.5 rounded-full border border-slate-200 dark:border-white/10 flex items-center justify-center shrink-0">
                      {proposalsCount === item.value && (
                        <div className="w-1.5 h-1.5 rounded-full bg-indigo-600" />
                      )}
                    </div>
                    <span className={`text-xs font-bold font-plus-jakarta transition-colors ${
                      proposalsCount === item.value
                        ? "text-indigo-600 dark:text-indigo-400"
                        : "text-slate-600 dark:text-slate-400 group-hover:text-slate-800 dark:group-hover:text-slate-200"
                    }`}>
                      {item.label}
                    </span>
                  </label>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

      </div>
    </div>
  );
}
