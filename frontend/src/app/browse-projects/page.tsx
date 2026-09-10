"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import {
  Search,
  Filter,
  SlidersHorizontal,
  ChevronDown,
  Briefcase,
  MapPin,
  Calendar,
  CreditCard,
  Clock,
  CheckCircle2,
  Bookmark,
  Share2,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Layers,
  Sparkles,
  Zap,
  Globe,
  Tag,
  ShieldCheck,
  Building2,
  Users
} from "lucide-react";
import { toast } from "sonner";
import Navbar from "@/app/freelance-landing/components/Navbar";
import Footer from "@/app/freelance-landing/components/Footer";
import MarketplaceShell from "@/app/_shared/MarketplaceShell";
import { freelanceApi } from "@/lib/freelance-api";

const CATEGORIES_LIST = [
  "All Categories",
  "Programming & Tech",
  "Graphics & Design",
  "AI Services",
  "Digital Marketing",
  "Writing & Translation",
  "Video & Animation",
  "Music & Audio",
  "Business & Consulting",
  "Data & Analytics",
  "Finance & Accounting",
  "Photography",
  "Legal Services"
];

const EXPERIENCE_LEVELS = [
  "All Levels",
  "Entry Level",
  "Intermediate",
  "Expert"
];

const PROJECT_TYPES = [
  "All Types",
  "Fixed Price",
  "Hourly"
];

const SORT_OPTIONS = [
  { label: "Newest First", value: "newest" },
  { label: "Highest Budget", value: "budget_high" },
  { label: "Lowest Budget", value: "budget_low" },
  { label: "Most Proposals", value: "proposals" }
];

const stripHtmlTags = (html: string) => {
  if (!html) return "";
  return html
    .replace(/<(br|p|li|div|h[1-6])\b[^>]*>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

const formatPostedTime = (dateString?: string) => {
  if (!dateString) return "Posted recently";
  const date = new Date(dateString);
  const now = new Date();
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  if (isNaN(seconds) || seconds < 0) return "Posted recently";
  if (seconds < 60) return "Posted just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `Posted ${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Posted ${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `Posted ${days}d ago`;
  return `Posted ${Math.floor(days / 30)}mo ago`;
};

export default function BrowseProjectsPage() {
  const router = useRouter();
  const { data: session } = useSession();

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All Categories");
  const [selectedExperience, setSelectedExperience] = useState("All Levels");
  const [selectedType, setSelectedType] = useState("All Types");
  const [minBudget, setMinBudget] = useState("");
  const [maxBudget, setMaxBudget] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [sortDropdownOpen, setSortDropdownOpen] = useState(false);

  // Accordion Expand/Collapse States
  const [budgetExpanded, setBudgetExpanded] = useState(true);
  const [categoryExpanded, setCategoryExpanded] = useState(true);
  const [expExpanded, setExpExpanded] = useState(true);
  const [typeExpanded, setTypeExpanded] = useState(true);

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const perPage = 8;
  const projectListRef = useRef<HTMLDivElement>(null);

  // Bookmarking / Saved Projects
  const [savedProjects, setSavedProjects] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("saved_projects");
        if (raw) setSavedProjects(new Set(JSON.parse(raw)));
      } catch (err) {
        console.error("Failed to load saved projects from localStorage", err);
      }
    }
  }, []);

  const toggleSaveProject = (projectId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (!session?.user) {
      router.push(`/login?callbackUrl=/browse-projects`);
      return;
    }
    setSavedProjects((prev) => {
      const next = new Set(prev);
      if (next.has(projectId)) {
        next.delete(projectId);
        toast.info("Project removed from saved");
      } else {
        next.add(projectId);
        toast.success("Project bookmarked!");
      }
      try {
        localStorage.setItem("saved_projects", JSON.stringify(Array.from(next)));
      } catch (err) {
        console.error(err);
      }
      return next;
    });
  };

  // Fetch Live Projects from API
  const { data: projectsData, isLoading, isError } = useQuery({
    queryKey: ["browse-projects-all", selectedCategory, sortBy],
    queryFn: () =>
      freelanceApi.getProjects({
        limit: 100,
        sort: sortBy === "budget_high" ? "budget_high" : sortBy === "budget_low" ? "budget_low" : "newest",
        category: selectedCategory !== "All Categories" ? selectedCategory : undefined
      }),
    staleTime: 1000 * 60 * 2
  });

  const rawProjects = useMemo(() => {
    if (!projectsData) return [];
    if (Array.isArray(projectsData)) return projectsData;
    if (Array.isArray((projectsData as any).projects)) return (projectsData as any).projects;
    if (Array.isArray((projectsData as any).data)) return (projectsData as any).data;
    return [];
  }, [projectsData]);

  // Client-Side Filter Pipeline
  const filteredProjects = useMemo(() => {
interface ProjectDisplayItem {
  id: string;
  title: string;
  description: string;
  category: string;
  budgetMin: number;
  budgetMax: number;
  type: string;
  experience: string;
  skills: string[];
  location: string;
  clientName: string;
  clientAvatar: string;
  proposalsCount: number;
  durationDays: string | null;
  createdAt: string;
}

    let result: ProjectDisplayItem[] = rawProjects.map((p: any): ProjectDisplayItem => {
      const id = String(p._id || p.id || "");
      const title = p.title || "Untitled Project";
      const description = stripHtmlTags(p.description || "");
      const category = p.category || "Programming & Tech";
      const budgetMin = Number(p.budgetMin ?? p.budget?.min ?? p.salaryMin ?? p.budget ?? 0);
      const budgetMax = Number(p.budgetMax ?? p.budget?.max ?? p.salaryMax ?? p.budget ?? budgetMin);
      const type = (p.budgetType || p.type || p.projectType || "fixed").toLowerCase().includes("hour") ? "Hourly" : "Fixed Price";
      const experience = p.experienceLevel || p.experience || "Intermediate";
      
      const skills = Array.isArray(p.skillsRequired) && p.skillsRequired.length > 0
        ? p.skillsRequired
        : Array.isArray(p.skills)
        ? p.skills
        : typeof p.skills === "string"
        ? p.skills.split(",").map((s: string) => s.trim()).filter(Boolean)
        : [];

      const location = p.isRemote ? "Remote" : (p.location || (p.workMode === "remote" ? "Remote" : "India"));
      const clientFirstName = p.clientId?.firstName || p.client?.firstName || "";
      const clientLastName = p.clientId?.lastName || p.client?.lastName || "";
      const clientName = (clientFirstName || clientLastName)
        ? `${clientFirstName} ${clientLastName}`.trim()
        : p.clientId?.name || p.client?.name || p.employer?.companyName || p.company || "Verified Client";
      const clientAvatar = p.clientId?.avatar || p.client?.avatar || p.companyLogo || `https://ui-avatars.com/api/?name=${encodeURIComponent(clientName)}&background=0066FF&color=fff`;
      const proposalsCount = Number(p.proposalCount ?? p.proposalsCount ?? p.applicantCount ?? p.applicantsCount ?? 0);
      const durationDays = p.durationDays ? `${p.durationDays} days` : null;
      const createdAt = p.createdAt || p.postedAt || new Date().toISOString();

      return {
        id,
        title,
        description,
        category,
        budgetMin,
        budgetMax,
        type,
        experience,
        skills,
        location,
        clientName,
        clientAvatar,
        proposalsCount,
        durationDays,
        createdAt
      };
    });

    // 1. Search Query Filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.skills.some((s: string) => s.toLowerCase().includes(q)) ||
          p.clientName.toLowerCase().includes(q)
      );
    }

    // 2. Category Filter
    if (selectedCategory !== "All Categories") {
      result = result.filter(
        (p) => p.category.toLowerCase() === selectedCategory.toLowerCase()
      );
    }

    // 3. Experience Level Filter
    if (selectedExperience !== "All Levels") {
      result = result.filter(
        (p) => p.experience.toLowerCase().includes(selectedExperience.toLowerCase())
      );
    }

    // 4. Project Type Filter
    if (selectedType !== "All Types") {
      result = result.filter((p) => p.type === selectedType);
    }

    // 5. Budget Range Filter
    if (minBudget) {
      const min = Number(minBudget);
      if (!isNaN(min)) {
        result = result.filter((p) => (p.budgetMax || p.budgetMin) >= min);
      }
    }
    if (maxBudget) {
      const max = Number(maxBudget);
      if (!isNaN(max)) {
        result = result.filter((p) => (p.budgetMin || p.budgetMax) <= max);
      }
    }

    // 6. Sort
    if (sortBy === "proposals") {
      result.sort((a, b) => b.proposalsCount - a.proposalsCount);
    } else if (sortBy === "budget_high") {
      result.sort((a, b) => (b.budgetMax || b.budgetMin) - (a.budgetMax || a.budgetMin));
    } else if (sortBy === "budget_low") {
      result.sort((a, b) => (a.budgetMin || a.budgetMax) - (b.budgetMin || b.budgetMax));
    } else {
      result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    return result;
  }, [rawProjects, searchQuery, selectedCategory, selectedExperience, selectedType, minBudget, maxBudget, sortBy]);

  // Reset pagination when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedCategory, selectedExperience, selectedType, minBudget, maxBudget, sortBy]);

  // Paginated Projects
  const totalPages = Math.ceil(filteredProjects.length / perPage);
  const paginatedProjects = useMemo(() => {
    const start = (currentPage - 1) * perPage;
    return filteredProjects.slice(start, start + perPage);
  }, [filteredProjects, currentPage]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    if (projectListRef.current) {
      projectListRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleApplyClick = (projectId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!session?.user) {
      router.push(`/login?callbackUrl=/seller/project/${projectId}`);
      return;
    }
    router.push(`/seller/project/${projectId}`);
  };

  const resetAllFilters = () => {
    setSearchQuery("");
    setSelectedCategory("All Categories");
    setSelectedExperience("All Levels");
    setSelectedType("All Types");
    setMinBudget("");
    setMaxBudget("");
    setSortBy("newest");
    setCurrentPage(1);
  };

  const isLoggedIn = status === "authenticated" || !!session?.user;

  const pageContent = (
    <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {/* Clean Minimal Page Header Rule */}
        <div className="pb-5 border-b border-slate-200/80 dark:border-zinc-800 mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-zinc-50 tracking-tight">
              Explore Client Projects
            </h1>
            <p className="text-body-sm text-slate-500 dark:text-zinc-400 font-medium mt-1">
              Find verified client briefs, submit milestone proposals, and get paid with escrow protection.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/browse-freelancers"
              className="px-4 py-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl text-xs sm:text-sm font-bold text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800 shadow-2xs transition-all"
            >
              Find Freelancers &rarr;
            </Link>
          </div>
        </div>

        {/* 2-COLUMN MAIN LAYOUT */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start" ref={projectListRef}>
          {/* LEFT ACCORDION FILTERS SIDEBAR (4 Cols) */}
          <aside className="lg:col-span-4 space-y-4 sticky top-24">
            {/* Search Input Box */}
            <div className="bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-2xl p-4 shadow-xs">
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <input
                  type="text"
                  placeholder="Search project keywords, skills..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-zinc-800/80 border border-slate-200 dark:border-zinc-700/80 rounded-xl pl-9 pr-3.5 py-2 text-xs sm:text-sm font-semibold outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all placeholder:text-slate-400"
                />
              </div>
            </div>

            {/* 1. Project Budget Range Filter */}
            <div className="bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-2xl p-5 shadow-xs">
              <button
                onClick={() => setBudgetExpanded(!budgetExpanded)}
                className="w-full flex items-center justify-between font-bold text-sm text-slate-900 dark:text-zinc-100 cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <CreditCard size={16} className="text-slate-400" />
                  <span>Project Budget (₹)</span>
                </div>
                <ChevronDown
                  size={16}
                  className={`text-slate-400 transition-transform duration-200 ${budgetExpanded ? "rotate-180" : ""}`}
                />
              </button>

              {budgetExpanded && (
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-zinc-800 space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase">Min</label>
                      <input
                        type="number"
                        placeholder="Min ₹"
                        value={minBudget}
                        onChange={(e) => setMinBudget(e.target.value)}
                        className="w-full mt-1 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase">Max</label>
                      <input
                        type="number"
                        placeholder="Max ₹"
                        value={maxBudget}
                        onChange={(e) => setMaxBudget(e.target.value)}
                        className="w-full mt-1 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 2. Categories Accordion Filter */}
            <div className="bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-2xl p-5 shadow-xs">
              <button
                onClick={() => setCategoryExpanded(!categoryExpanded)}
                className="w-full flex items-center justify-between font-bold text-sm text-slate-900 dark:text-zinc-100 cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <Layers size={16} className="text-slate-400" />
                  <span>Category</span>
                </div>
                <ChevronDown
                  size={16}
                  className={`text-slate-400 transition-transform duration-200 ${categoryExpanded ? "rotate-180" : ""}`}
                />
              </button>

              {categoryExpanded && (
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-zinc-800 space-y-1 max-h-64 overflow-y-auto pr-1">
                  {CATEGORIES_LIST.map((cat) => {
                    const isSelected = selectedCategory === cat;
                    const count =
                      cat === "All Categories"
                        ? rawProjects.length
                        : rawProjects.filter(
                            (p: any) => (p.category || "").toLowerCase() === cat.toLowerCase()
                          ).length;

                    return (
                      <button
                        key={cat}
                        onClick={() => setSelectedCategory(cat)}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          isSelected
                            ? "bg-[#0066FF] text-white"
                            : "text-slate-600 dark:text-zinc-400 hover:bg-slate-50 dark:hover:bg-zinc-800"
                        }`}
                      >
                        <span className="truncate">{cat}</span>
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                            isSelected
                              ? "bg-white/20 text-white"
                              : "bg-slate-100 dark:bg-zinc-800 text-slate-500"
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 3. Experience Level Accordion */}
            <div className="bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-2xl p-5 shadow-xs">
              <button
                onClick={() => setExpExpanded(!expExpanded)}
                className="w-full flex items-center justify-between font-bold text-sm text-slate-900 dark:text-zinc-100 cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <Briefcase size={16} className="text-slate-400" />
                  <span>Experience Level</span>
                </div>
                <ChevronDown
                  size={16}
                  className={`text-slate-400 transition-transform duration-200 ${expExpanded ? "rotate-180" : ""}`}
                />
              </button>

              {expExpanded && (
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-zinc-800 space-y-1">
                  {EXPERIENCE_LEVELS.map((level) => {
                    const isSelected = selectedExperience === level;
                    return (
                      <button
                        key={level}
                        onClick={() => setSelectedExperience(level)}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          isSelected
                            ? "bg-[#0066FF] text-white"
                            : "text-slate-600 dark:text-zinc-400 hover:bg-slate-50 dark:hover:bg-zinc-800"
                        }`}
                      >
                        <span>{level}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 4. Project Type Accordion */}
            <div className="bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-2xl p-5 shadow-xs">
              <button
                onClick={() => setTypeExpanded(!typeExpanded)}
                className="w-full flex items-center justify-between font-bold text-sm text-slate-900 dark:text-zinc-100 cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <Tag size={16} className="text-slate-400" />
                  <span>Project Type</span>
                </div>
                <ChevronDown
                  size={16}
                  className={`text-slate-400 transition-transform duration-200 ${typeExpanded ? "rotate-180" : ""}`}
                />
              </button>

              {typeExpanded && (
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-zinc-800 space-y-1">
                  {PROJECT_TYPES.map((type) => {
                    const isSelected = selectedType === type;
                    return (
                      <button
                        key={type}
                        onClick={() => setSelectedType(type)}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          isSelected
                            ? "bg-[#0066FF] text-white"
                            : "text-slate-600 dark:text-zinc-400 hover:bg-slate-50 dark:hover:bg-zinc-800"
                        }`}
                      >
                        <span>{type}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Reset All Filters Button */}
            <button
              onClick={resetAllFilters}
              className="w-full py-2.5 px-4 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 font-bold text-xs rounded-xl transition-colors cursor-pointer"
            >
              Reset All Filters
            </button>
          </aside>

          {/* RIGHT PROJECT CARDS SECTION (8 Cols) */}
          <section className="lg:col-span-8 space-y-4">
            {/* Top Toolbar Row */}
            <div className="flex items-center justify-between gap-4 bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-2xl px-5 py-3.5 shadow-xs">
              <div className="text-xs font-bold text-slate-500 dark:text-zinc-400">
                Found{" "}
                <span className="text-slate-900 dark:text-white font-extrabold text-sm">
                  {filteredProjects.length}
                </span>{" "}
                open client projects
              </div>

              {/* Sort Filter Dropdown */}
              <div className="relative">
                <button
                  onClick={() => setSortDropdownOpen(!sortDropdownOpen)}
                  className="h-9 px-3.5 flex items-center gap-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs font-bold text-slate-800 dark:text-zinc-200 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <SlidersHorizontal size={13} className="text-slate-400" />
                  <span>
                    Sort: {SORT_OPTIONS.find((s) => s.value === sortBy)?.label || "Newest First"}
                  </span>
                  <ChevronDown size={13} className="text-slate-400" />
                </button>

                {sortDropdownOpen && (
                  <div className="absolute right-0 top-11 w-48 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-lg z-30 py-1">
                    {SORT_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() => {
                          setSortBy(opt.value);
                          setSortDropdownOpen(false);
                        }}
                        className={`w-full text-left px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                          sortBy === opt.value
                            ? "bg-blue-50 dark:bg-blue-950/40 text-[#0066FF] font-bold"
                            : "text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Loading State */}
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="bg-[#dcecfe]/40 dark:bg-zinc-900 border border-[#c2ddfd]/60 dark:border-zinc-800 rounded-2xl p-6 animate-pulse space-y-4"
                  >
                    <div className="flex gap-4 items-center">
                      <div className="w-12 h-12 bg-slate-200 dark:bg-zinc-800 rounded-full" />
                      <div className="space-y-2 flex-1">
                        <div className="h-4 bg-slate-200 dark:bg-zinc-800 rounded w-1/3" />
                        <div className="h-3 bg-slate-200 dark:bg-zinc-800 rounded w-1/4" />
                      </div>
                    </div>
                    <div className="h-4 bg-slate-200 dark:bg-zinc-800 rounded w-3/4" />
                    <div className="h-10 bg-slate-200 dark:bg-zinc-800 rounded w-full" />
                  </div>
                ))}
              </div>
            ) : filteredProjects.length === 0 ? (
              /* Empty State */
              <div className="bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-2xl p-12 text-center shadow-xs">
                <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-950/50 text-[#0066FF] flex items-center justify-center mx-auto mb-4">
                  <Briefcase size={28} />
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">
                  No matching projects found
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 max-w-md mx-auto mb-6">
                  Try adjusting your keywords, budget filter, or selected category to see more open briefs.
                </p>
                <button
                  onClick={resetAllFilters}
                  className="px-5 py-2.5 bg-[#0066FF] hover:bg-[#0052CC] text-white font-bold text-xs rounded-xl shadow-sm transition-all cursor-pointer"
                >
                  Clear all filters
                </button>
              </div>
            ) : (
              /* Project Cards List */
              <div className="space-y-4">
                {paginatedProjects.map((project) => {
                  const isSaved = savedProjects.has(project.id);

                  return (
                    <div
                      key={project.id}
                      onClick={(e) => handleApplyClick(project.id, e)}
                      className="bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 hover:border-[#60a5fa] dark:hover:border-[#60a5fa] rounded-2xl p-5 sm:p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between cursor-pointer group relative"
                    >
                      {/* Top Header: Client info & Bookmark */}
                      <div className="flex items-start justify-between gap-4 mb-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={project.clientAvatar}
                            alt={project.clientName}
                            className="w-10 h-10 rounded-full object-cover border border-slate-100 dark:border-zinc-700 shadow-2xs"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(project.clientName)}&background=0066FF&color=fff`;
                            }}
                          />
                          <div>
                            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-zinc-200">
                              <span>{project.clientName}</span>
                              <CheckCircle2 size={13} className="text-blue-600 fill-blue-100 dark:fill-blue-950" />
                            </div>
                            <span className="text-[11px] text-slate-500 dark:text-zinc-400 font-medium">
                              {formatPostedTime(project.createdAt)}
                            </span>
                          </div>
                        </div>

                        {/* Save Bookmark */}
                        <button
                          onClick={(e) => toggleSaveProject(project.id, e)}
                          title={isSaved ? "Saved" : "Save project"}
                          className={`w-7 h-7 rounded-full flex items-center justify-center backdrop-blur-xs transition-all duration-200 cursor-pointer shadow-2xs shrink-0 ${
                            isSaved
                              ? "bg-[#6941C6] text-white border border-[#6941C6] hover:bg-[#5932B6]"
                              : "bg-slate-100 dark:bg-zinc-800 text-slate-400 dark:text-zinc-400 hover:bg-[#6941C6] hover:text-white"
                          }`}
                        >
                          <Bookmark className={`w-3.5 h-3.5 transition-colors ${isSaved ? "fill-white text-white" : ""}`} strokeWidth={2} />
                        </button>
                      </div>

                      {/* Title & Budget Row */}
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 mb-2">
                        <h2 className="text-base sm:text-lg font-bold text-[#0052ff] dark:text-[#3385FF] hover:underline leading-snug tracking-tight">
                          {project.title}
                        </h2>

                        <div className="text-left sm:text-right shrink-0">
                          <div className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                            {project.budgetMax > 0
                              ? `₹${project.budgetMin.toLocaleString()} - ₹${project.budgetMax.toLocaleString()}`
                              : project.budgetMin > 0
                              ? `₹${project.budgetMin.toLocaleString()}`
                              : "Competitive"}
                          </div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            {project.type}
                          </span>
                        </div>
                      </div>

                      {/* Clamped Description */}
                      <p className="text-xs sm:text-[13px] text-slate-600 dark:text-zinc-400 line-clamp-2 leading-relaxed mb-4">
                        {project.description}
                      </p>

                      {/* Required Skills Chips */}
                      {project.skills.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 mb-4">
                          {project.skills.slice(0, 4).map((skill: string) => (
                            <span
                              key={skill}
                              className="inline-flex items-center rounded-md bg-[#eaf4ff] dark:bg-cyan-950/70 text-[#0369A1] dark:text-cyan-300 border border-[#bae6fd] dark:border-cyan-800 text-[11px] font-semibold px-2 py-0.5 shadow-2xs"
                            >
                              {skill.trim()}
                            </span>
                          ))}
                          {project.skills.length > 4 && (
                            <span className="inline-flex items-center rounded-md bg-slate-50 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 border border-slate-200 dark:border-zinc-700 text-[10.5px] font-bold px-2 py-0.5 shadow-2xs">
                              +{project.skills.length - 4}
                            </span>
                          )}
                        </div>
                      )}

                      {/* Bottom Meta Row & Apply Button */}
                      <div className="pt-3 border-t border-slate-100 dark:border-zinc-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500 dark:text-zinc-400">
                        <div className="flex items-center gap-4 font-medium">
                          <span className="flex items-center gap-1">
                            <Layers size={13} className="text-slate-400" />
                            <span>{project.category}</span>
                          </span>
                          <span>•</span>
                          <span className="flex items-center gap-1">
                            <Users size={13} className="text-slate-400" />
                            <span className="font-bold text-slate-700 dark:text-zinc-200">
                              {project.proposalsCount} proposals
                            </span>
                          </span>
                          <span>•</span>
                          <span className="flex items-center gap-1">
                            <MapPin size={13} className="text-slate-400" />
                            <span>{project.location}</span>
                          </span>
                        </div>

                        <button
                          onClick={(e) => handleApplyClick(project.id, e)}
                          className="px-4 py-2 bg-[#eaf4ff] dark:bg-blue-950/50 hover:bg-[#0066FF] text-[#0066FF] hover:text-white dark:text-blue-400 dark:hover:text-white border border-[#cbe4fe] dark:border-blue-800/80 font-bold text-xs rounded-xl transition-all shadow-2xs flex items-center justify-center gap-1.5 self-end sm:self-auto cursor-pointer"
                        >
                          <span>Submit Proposal</span>
                          <ArrowRight size={13} />
                        </button>
                      </div>
                    </div>
                  );
                })}

                {/* Pagination Controls Bar */}
                {totalPages > 1 && (
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 mt-6 border-t border-slate-200/80 dark:border-zinc-800 text-xs">
                    <div className="text-slate-500 dark:text-zinc-400 font-medium">
                      Showing{" "}
                      <span className="font-bold text-slate-900 dark:text-zinc-100">
                        {(currentPage - 1) * perPage + 1}
                      </span>{" "}
                      to{" "}
                      <span className="font-bold text-slate-900 dark:text-zinc-100">
                        {Math.min(currentPage * perPage, filteredProjects.length)}
                      </span>{" "}
                      of{" "}
                      <span className="font-bold text-slate-900 dark:text-zinc-100">
                        {filteredProjects.length}
                      </span>{" "}
                      projects
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handlePageChange(currentPage - 1)}
                        disabled={currentPage === 1}
                        className="h-8 px-3 rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 font-bold hover:bg-slate-50 dark:hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        <ChevronLeft size={14} />
                        <span>Prev</span>
                      </button>

                      {Array.from({ length: totalPages }, (_, i) => i + 1)
                        .filter((p) => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1)
                        .map((page, idx, arr) => {
                          const prev = arr[idx - 1];
                          const showEllipsis = prev && page - prev > 1;

                          return (
                            <React.Fragment key={page}>
                              {showEllipsis && <span className="px-1 text-slate-400">...</span>}
                              <button
                                onClick={() => handlePageChange(page)}
                                className={`w-8 h-8 rounded-lg font-bold transition-all cursor-pointer ${
                                  currentPage === page
                                    ? "bg-[#0066FF] text-white shadow-xs"
                                    : "border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800"
                                }`}
                              >
                                {page}
                              </button>
                            </React.Fragment>
                          );
                        })}

                      <button
                        onClick={() => handlePageChange(currentPage + 1)}
                        disabled={currentPage === totalPages}
                        className="h-8 px-3 rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 font-bold hover:bg-slate-50 dark:hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        <span>Next</span>
                        <ChevronRight size={14} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </main>
  );

  if (isLoggedIn) {
    return (
      <MarketplaceShell showCategories={true}>
        {pageContent}
      </MarketplaceShell>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-zinc-950 font-plus-jakarta text-slate-900 dark:text-zinc-100 flex flex-col selection:bg-blue-100 selection:text-[#0066FF]">
      <Navbar />
      {pageContent}
      <Footer />
    </div>
  );
}
