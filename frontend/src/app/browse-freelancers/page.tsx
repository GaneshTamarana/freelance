"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Star,
  MapPin,
  Calendar,
  CreditCard,
  CheckCircle2,
  Bookmark,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  ArrowRight,
  ShieldCheck,
  User,
  X,
  Share2,
  ExternalLink,
  MessageSquare,
  Sparkles,
  Info
} from "lucide-react";
import { useSession } from "next-auth/react";
import { useTopRatedFreelancers } from "@/hooks/freelance/useSellerProfile";
import { freelanceApi } from "@/lib/freelance-api";
import { toast } from "sonner";
import Navbar from "../freelance-landing/components/Navbar";
import Footer from "../freelance-landing/components/Footer";
import MarketplaceShell from "@/app/_shared/MarketplaceShell";

// Category options for filter sidebar
const DOMAIN_CATEGORIES = [
  { id: "tech", label: "Programming & Tech" },
  { id: "design", label: "Graphics & Design" },
  { id: "ai", label: "AI Services & Data" },
  { id: "marketing", label: "Digital Marketing" },
  { id: "video", label: "Video & Animation" },
  { id: "writing", label: "Writing & Translation" },
  { id: "business", label: "Business & Consulting" },
];

export default function BrowseFreelancersPage() {
  const router = useRouter();
  const { data: session, status } = useSession();

  // Search & Filter States
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [minPrice, setMinPrice] = useState<string>("");
  const [maxPrice, setMaxPrice] = useState<string>("");
  const [excludeUnpriced, setExcludeUnpriced] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<string>("all");
  const [locationSearch, setLocationSearch] = useState("");
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [sortBy, setSortBy] = useState("recommended");
  const [perPage, setPerPage] = useState(25);
  const [currentPage, setCurrentPage] = useState(1);
  const [savedSellers, setSavedSellers] = useState<Set<string>>(new Set());

  // Accordion toggle states
  const [rateExpanded, setRateExpanded] = useState(true);
  const [categoryExpanded, setCategoryExpanded] = useState(true);
  const [locationExpanded, setLocationExpanded] = useState(true);

  // Live real-time sellers query from backend database
  const { data: rawSellers, isLoading } = useTopRatedFreelancers();

  useEffect(() => {
    if (status === "authenticated") {
      freelanceApi.getSavedSellerIds().then(data => {
        const ids = new Set(data || []);
        setSavedSellers(ids);
      }).catch(console.error);
    }
  }, [status]);

  const toggleSave = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (!session?.user) {
      router.push(`/login?callbackUrl=/browse-freelancers`);
      return;
    }

    const isSaved = savedSellers.has(id);
    try {
      if (isSaved) {
        setSavedSellers((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
        await freelanceApi.unsaveSeller(id);
        toast.success("Removed from bookmarks");
      } else {
        setSavedSellers((prev) => {
          const next = new Set(prev);
          next.add(id);
          return next;
        });
        await freelanceApi.saveSeller(id);
        toast.success("Saved to bookmarks");
      }
    } catch (err) {
      console.error("Failed to toggle save seller", err);
      toast.error("Failed to update bookmark");
      setSavedSellers((prev) => {
        const next = new Set(prev);
        if (isSaved) next.add(id);
        else next.delete(id);
        return next;
      });
    }
  };

  const handleFreelancerClick = (freelancerId: string) => {
    const profileUrl = `/profile/seller/${freelancerId}`;
    if (!session?.user) {
      router.push(`/login?callbackUrl=${encodeURIComponent(profileUrl)}`);
    } else {
      router.push(profileUrl);
    }
  };

  // Transform backend seller data into standard display records
  const allFreelancers = useMemo(() => {
    if (Array.isArray(rawSellers) && rawSellers.length > 0) {
      return rawSellers.map((s: any, idx: number) => {
        const u = s.userId || {};
        const name = `${u.firstName || "Verified"} ${u.lastName || "Expert"}`.trim();
        const sellerId = u._id || s._id || `seller-${idx}`;
        const avatar =
          u.avatar ||
          s.avatar ||
          `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=0066FF&color=fff`;
        const title = s.professionalTitle || u.professionalHeadline || s.title || "Freelance Specialist";
        const category = determineCategory(s.category || s.skills || []);
        const categoryLabel = s.category || "General Freelance";

        // Exact database metrics
        const rating = typeof s.avgRating === "number" && s.avgRating > 0 ? s.avgRating : (typeof s.rating === "number" ? s.rating : 0);
        const reviewCount = typeof s.reviewCount === "number" ? s.reviewCount : (typeof s.reviews === "number" ? s.reviews : 0);
        const hourlyRate = typeof s.hourlyRate === "number" && s.hourlyRate > 0 ? s.hourlyRate : (typeof s.startingPrice === "number" ? s.startingPrice : 0);
        const completedOrders = typeof s.completedOrders === "number" ? s.completedOrders : (typeof s.ordersCount === "number" ? s.ordersCount : 0);
        const location = u.location || s.location || "Remote";
        const bio = s.bio || s.description || u.bio || "Dedicated freelance professional delivering verified deliverables.";
        const rawSkills = Array.isArray(s.skills) && s.skills.length > 0 ? s.skills : (Array.isArray(s.tags) ? s.tags : []);
        const startingPrice = typeof s.startingPrice === "number" && s.startingPrice > 0 ? s.startingPrice : hourlyRate;

        // Skills with reference / project score badge
        const skillsWithScores = rawSkills.map((sk: string, i: number) => ({
          name: sk,
          score: Math.min(completedOrders > 0 ? completedOrders + (i % 3) : 5, 99),
        }));

        return {
          id: sellerId,
          name,
          avatar,
          title,
          category,
          categoryLabel,
          rating,
          reviewCount,
          hourlyRate,
          completedOrders,
          location,
          bio,
          skills: skillsWithScores,
          startingPrice,
          isAvailable: s.isAvailable !== false,
        };
      });
    }
    return [];
  }, [rawSellers]);

  // Derived location list from active sellers
  const locationCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    allFreelancers.forEach((f) => {
      const loc = f.location || "Remote";
      counts[loc] = (counts[loc] || 0) + 1;
    });
    return counts;
  }, [allFreelancers]);

  // Filter & Sort Pipeline
  const filteredFreelancers = useMemo(() => {
    return allFreelancers
      .filter((f) => {
        // Search text
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchName = f.name.toLowerCase().includes(q);
          const matchTitle = f.title.toLowerCase().includes(q);
          const matchBio = f.bio.toLowerCase().includes(q);
          const matchSkill = f.skills.some((sk: any) => sk?.name?.toLowerCase().includes(q));
          if (!matchName && !matchTitle && !matchBio && !matchSkill) return false;
        }

        // Category Filter
        if (selectedCategory !== "all" && f.category !== selectedCategory) {
          return false;
        }

        // Price / Rate filter
        const price = f.startingPrice || f.hourlyRate;
        if (excludeUnpriced && (!price || price <= 0)) return false;
        if (minPrice && price < Number(minPrice)) return false;
        if (maxPrice && price > Number(maxPrice)) return false;

        // Location Filter
        if (selectedLocation !== "all" && f.location !== selectedLocation) {
          return false;
        }
        if (locationSearch.trim() && !f.location.toLowerCase().includes(locationSearch.toLowerCase())) {
          return false;
        }

        // Availability filter
        if (onlyAvailable && !f.isAvailable) return false;

        return true;
      })
      .sort((a, b) => {
        if (sortBy === "rating") return b.rating - a.rating || b.reviewCount - a.reviewCount;
        if (sortBy === "orders") return b.completedOrders - a.completedOrders;
        if (sortBy === "price-low") return a.startingPrice - b.startingPrice;
        if (sortBy === "price-high") return b.startingPrice - a.startingPrice;
        return 0; // recommended default
      });
  }, [
    allFreelancers,
    searchQuery,
    selectedCategory,
    minPrice,
    maxPrice,
    excludeUnpriced,
    selectedLocation,
    locationSearch,
    onlyAvailable,
    sortBy,
  ]);

  const totalPages = Math.ceil(filteredFreelancers.length / perPage) || 1;
  const paginatedFreelancers = useMemo(() => {
    const start = (currentPage - 1) * perPage;
    return filteredFreelancers.slice(start, start + perPage);
  }, [filteredFreelancers, currentPage, perPage]);

  // Reset page to 1 when filters change
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedCategory, minPrice, maxPrice, excludeUnpriced, selectedLocation, locationSearch, onlyAvailable, sortBy, perPage]);

  const isLoggedIn = status === "authenticated" || !!(session as any)?.user;

  const pageContent = (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <div className="flex flex-col lg:flex-row items-start gap-8">
        {/* ════════════════════════════════════════════════════════════════ */}
        {/* LEFT SIDEBAR: FILTERS ACCORDIONS                                */}
        {/* ════════════════════════════════════════════════════════════════ */}
        <aside className="w-full lg:w-72 shrink-0 space-y-4">
          {/* Search Input Box */}
          <div className="relative">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search skills, roles, names..."
              className="w-full bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-2xl pl-9 pr-8 py-3 text-xs font-semibold outline-none focus:border-blue-500 shadow-xs placeholder:text-slate-400"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* 1. Price / Budget Range Filter */}
          <div className="bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-2xl p-5 shadow-xs">
            <button
              onClick={() => setRateExpanded(!rateExpanded)}
              className="w-full flex items-center justify-between font-bold text-sm text-slate-900 dark:text-zinc-100 cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <CreditCard size={16} className="text-slate-400" />
                <span>Starting Price (₹)</span>
              </div>
              <ChevronDown
                size={16}
                className={`text-slate-400 transition-transform duration-200 ${rateExpanded ? "rotate-180" : ""}`}
              />
            </button>

            {rateExpanded && (
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-zinc-800 space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Min</label>
                    <input
                      type="number"
                      placeholder="Min ₹"
                      value={minPrice}
                      min={0}
                      onChange={(e) => setMinPrice(e.target.value)}
                      onKeyDown={(e) => ['e', 'E', '+', '-'].includes(e.key) && e.preventDefault()}
                      className="w-full mt-1 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Max</label>
                    <input
                      type="number"
                      placeholder="Max ₹"
                      value={maxPrice}
                      min={0}
                      onChange={(e) => setMaxPrice(e.target.value)}
                      onKeyDown={(e) => ['e', 'E', '+', '-'].includes(e.key) && e.preventDefault()}
                      className="w-full mt-1 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-zinc-400 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={excludeUnpriced}
                    onChange={(e) => setExcludeUnpriced(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span>Exclude unpriced profiles</span>
                </label>
              </div>
            )}
          </div>

          {/* 2. Discipline / Category Filter */}
          <div className="bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-2xl p-5 shadow-xs">
            <button
              onClick={() => setCategoryExpanded(!categoryExpanded)}
              className="w-full flex items-center justify-between font-bold text-sm text-slate-900 dark:text-zinc-100 cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <Sparkles size={16} className="text-slate-400" />
                <span>Category Domain</span>
              </div>
              <ChevronDown
                size={16}
                className={`text-slate-400 transition-transform duration-200 ${categoryExpanded ? "rotate-180" : ""}`}
              />
            </button>

            {categoryExpanded && (
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-zinc-800 space-y-2">
                <button
                  onClick={() => setSelectedCategory("all")}
                  className={`w-full text-left text-xs px-2.5 py-1.5 rounded-lg font-bold transition-all flex items-center justify-between cursor-pointer ${selectedCategory === "all"
                    ? "bg-blue-50 dark:bg-blue-950/60 text-[#0066FF] font-extrabold"
                    : "text-slate-600 dark:text-zinc-400 hover:bg-slate-50 dark:hover:bg-zinc-800"
                    }`}
                >
                  <span>All Disciplines</span>
                  <span className="text-[11px] font-normal text-slate-400">{allFreelancers.length}</span>
                </button>

                {DOMAIN_CATEGORIES.map((cat) => {
                  const count = allFreelancers.filter((f) => f.category === cat.id).length;
                  const isSelected = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`w-full text-left text-xs px-2.5 py-1.5 rounded-lg font-semibold transition-all flex items-center justify-between cursor-pointer ${isSelected
                        ? "bg-blue-50 dark:bg-blue-950/60 text-[#0066FF] font-bold"
                        : "text-slate-600 dark:text-zinc-400 hover:bg-slate-50 dark:hover:bg-zinc-800"
                        }`}
                    >
                      <span className="truncate">{cat.label}</span>
                      <span className="text-[11px] font-normal text-slate-400 ml-2">{count}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* 3. Place of Performance / Location Filter */}
          <div className="bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-2xl p-5 shadow-xs">
            <button
              onClick={() => setLocationExpanded(!locationExpanded)}
              className="w-full flex items-center justify-between font-bold text-sm text-slate-900 dark:text-zinc-100 cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <MapPin size={16} className="text-slate-400" />
                <span>Place of performance</span>
              </div>
              <ChevronDown
                size={16}
                className={`text-slate-400 transition-transform duration-200 ${locationExpanded ? "rotate-180" : ""}`}
              />
            </button>

            {locationExpanded && (
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-zinc-800 space-y-3">
                <div className="relative">
                  <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="City/Region search..."
                    value={locationSearch}
                    onChange={(e) => setLocationSearch(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg pl-8 pr-2.5 py-1.5 text-xs font-medium outline-none focus:border-blue-500"
                  />
                </div>

                <div className="space-y-1 max-h-36 overflow-y-auto custom-scrollbar pr-1">
                  {Object.entries(locationCounts).map(([loc, count]) => (
                    <button
                      key={loc}
                      onClick={() => setSelectedLocation(selectedLocation === loc ? "all" : loc)}
                      className={`w-full text-left text-xs px-2 py-1 rounded-md transition-colors flex items-center justify-between cursor-pointer ${selectedLocation === loc
                        ? "bg-blue-50 dark:bg-blue-950 text-[#0066FF] font-bold"
                        : "text-slate-600 dark:text-zinc-400 hover:bg-slate-50"
                        }`}
                    >
                      <span className="truncate">{loc}</span>
                      <span className="text-[11px] text-slate-400">{count}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 4. Reset Filters Action */}
          <button
            onClick={() => {
              setSearchQuery("");
              setSelectedCategory("all");
              setMinPrice("");
              setMaxPrice("");
              setExcludeUnpriced(false);
              setSelectedLocation("all");
              setLocationSearch("");
              setOnlyAvailable(false);
            }}
            className="w-full py-2.5 text-xs font-bold text-slate-500 hover:text-slate-900 dark:hover:text-zinc-100 transition-colors border border-slate-200 dark:border-zinc-800 rounded-xl bg-white dark:bg-zinc-900 cursor-pointer"
          >
            Reset All Filters
          </button>
        </aside>

        {/* ════════════════════════════════════════════════════════════════ */}
        {/* RIGHT FEED: HORIZONTAL PROFILE CARDS                           */}
        {/* ════════════════════════════════════════════════════════════════ */}
        <section className="flex-1 w-full space-y-4">
          {/* Header Control Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2">
            <h2 className="text-xl font-bold text-slate-950 dark:text-white tracking-tight">
              All freelancers ({filteredFreelancers.length})
            </h2>

            <div className="flex items-center gap-4 self-end sm:self-auto text-xs">
              {/* Profiles per page */}
              <div className="flex items-center gap-1.5">
                <span className="text-slate-400 font-semibold">Profiles per page:</span>
                <select
                  value={perPage}
                  onChange={(e) => setPerPage(Number(e.target.value))}
                  className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg px-2.5 py-1 font-bold text-slate-700 dark:text-zinc-300 outline-none cursor-pointer"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                </select>
              </div>

              {/* Sort By */}
              <div className="flex items-center gap-1.5">
                <span className="text-slate-400 font-semibold">Sort:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg px-2.5 py-1 font-bold text-slate-700 dark:text-zinc-300 outline-none cursor-pointer"
                >
                  <option value="recommended">Recommended</option>
                  <option value="rating">Highest Rated</option>
                  <option value="orders">Completed Orders</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                </select>
              </div>
            </div>
          </div>

          {/* Loading Skeletons */}
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 animate-pulse flex flex-col md:flex-row gap-6 items-start justify-between"
                >
                  <div className="flex gap-4 items-start flex-1">
                    <div className="w-16 h-16 rounded-full bg-slate-200 dark:bg-zinc-800 shrink-0" />
                    <div className="space-y-2.5 flex-1">
                      <div className="h-5 w-48 bg-slate-200 dark:bg-zinc-800 rounded" />
                      <div className="h-3 w-32 bg-slate-200 dark:bg-zinc-800 rounded" />
                      <div className="flex gap-2 pt-2">
                        <div className="h-6 w-24 bg-slate-100 dark:bg-zinc-800 rounded-md" />
                        <div className="h-6 w-20 bg-slate-100 dark:bg-zinc-800 rounded-md" />
                      </div>
                    </div>
                  </div>
                  <div className="w-48 space-y-2 pt-1">
                    <div className="h-4 w-36 bg-slate-100 dark:bg-zinc-800 rounded" />
                    <div className="h-4 w-28 bg-slate-100 dark:bg-zinc-800 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredFreelancers.length === 0 ? (
            <div className="text-center py-16 bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 p-8 shadow-xs">
              <User className="w-12 h-12 text-slate-400 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-900 dark:text-zinc-100">
                No freelancers match your criteria
              </h3>
              <p className="text-xs text-slate-500 mt-1 mb-5">
                Try adjusting your filters or clearing search keywords.
              </p>
              <button
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCategory("all");
                  setMinPrice("");
                  setMaxPrice("");
                  setSelectedLocation("all");
                }}
                className="px-5 py-2 bg-[#0066FF] text-white text-xs font-bold rounded-xl cursor-pointer"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            /* Horizontal Freelancer Cards List */
            <div className="space-y-4">
              {paginatedFreelancers.map((freelancer) => {
                const isSaved = savedSellers.has(freelancer.id);
                return (
                  <div
                    key={freelancer.id}
                    onClick={() => handleFreelancerClick(freelancer.id)}
                    className="bg-[#dcecfe]/80 dark:bg-zinc-900 border border-[#c2ddfd] dark:border-zinc-800 hover:border-[#60a5fa] dark:hover:border-[#60a5fa] rounded-2xl p-5 sm:p-6 shadow-xs hover:shadow-md transition-all flex flex-col lg:flex-row gap-6 justify-between items-start cursor-pointer group relative"
                  >
                    {/* Left: Avatar + Title + Skills Chips */}
                    <div className="flex gap-4 sm:gap-5 items-start flex-1 min-w-0">
                      {/* Avatar with Online Status */}
                      <div className="relative shrink-0">
                        <img
                          src={freelancer.avatar}
                          alt={freelancer.name}
                          className="w-16 h-16 sm:w-18 sm:h-18 rounded-full object-cover border-2 border-white dark:border-zinc-800 shadow-xs group-hover:scale-102 transition-transform"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(freelancer.name)}&background=0066FF&color=fff`;
                          }}
                        />
                        <span
                          className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-emerald-500 border-2 border-white dark:border-zinc-900 rounded-full"
                          title="Available"
                        />
                      </div>

                      {/* Middle Content */}
                      <div className="flex-1 min-w-0">
                        {/* Professional Title Headline */}
                        <h3 className="text-base sm:text-lg font-bold text-[#0052ff] dark:text-[#3385FF] hover:underline leading-snug tracking-tight">
                          {freelancer.title}
                        </h3>

                        {/* Freelancer Name & References meta row */}
                        <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-zinc-400 mt-1 mb-3">
                          <span className="font-bold text-slate-900 dark:text-zinc-200">{freelancer.name}</span>
                          <span>•</span>
                          <span className="flex items-center gap-1">
                            <span className="text-slate-500">References:</span>
                            <span className="font-bold text-slate-800 dark:text-zinc-300">{freelancer.reviewCount}</span>
                          </span>
                          {freelancer.rating > 0 && (
                            <>
                              <span>•</span>
                              <span className="flex items-center gap-0.5 font-bold text-slate-800 dark:text-zinc-200">
                                <Star size={12} className="fill-amber-500 text-amber-500" />
                                <span>{freelancer.rating.toFixed(1)}</span>
                              </span>
                            </>
                          )}
                        </div>

                        {/* Skills Chips with Reference Count Badges (compact size) */}
                        {freelancer.skills.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            {freelancer.skills.slice(0, 4).map((skill: { name: string; score: number }) => (
                              <span
                                key={skill.name}
                                className="inline-flex items-center rounded-md bg-white dark:bg-cyan-950/70 text-[#0369A1] dark:text-cyan-300 border border-[#bae6fd] dark:border-cyan-800 text-[11px] font-semibold px-2 py-0.5 gap-1.5 shadow-2xs"
                              >
                                <span>{skill.name}</span>
                                <span className="text-[9.5px] font-bold opacity-85 bg-[#E0F2FE] dark:bg-cyan-900 px-1 rounded">
                                  {skill.score}
                                </span>
                              </span>
                            ))}
                            {freelancer.skills.length > 4 && (
                              <span className="inline-flex items-center rounded-md bg-white/80 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 border border-[#c2ddfd] dark:border-zinc-700 text-[10.5px] font-bold px-2 py-0.5 shadow-2xs">
                                +{freelancer.skills.length - 4}
                              </span>
                            )}
                          </div>
                        )}

                        {/* Freelancer Bio */}
                        {freelancer.bio && (
                          <p className="text-xs sm:text-[13px] text-slate-600 dark:text-zinc-400 line-clamp-2 leading-relaxed mt-3">
                            {freelancer.bio}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Right Column: Metadata Details & Actions */}
                    <div className="w-full lg:w-60 shrink-0 lg:border-l lg:border-slate-100 lg:dark:border-zinc-800 lg:pl-6 space-y-2.5 text-xs text-slate-600 dark:text-zinc-400">
                      {/* Top Action Buttons (Save Bookmark) */}
                      <div className="flex items-center justify-end gap-2 mb-1">
                        <button
                          onClick={(e) => toggleSave(freelancer.id, e)}
                          className={`w-7 h-7 rounded-full flex items-center justify-center backdrop-blur-xs transition-all duration-200 cursor-pointer shadow-2xs ${isSaved
                            ? "bg-[#6941C6] text-white border border-[#6941C6] hover:bg-[#5932B6]"
                            : "bg-slate-100 dark:bg-zinc-800 text-slate-400 dark:text-zinc-400 hover:bg-[#6941C6] hover:text-white"
                            }`}
                          title={isSaved ? "Saved" : "Save Profile"}
                        >
                          <Bookmark
                            className={`w-3.5 h-3.5 transition-colors ${isSaved ? "fill-white text-white" : ""}`}
                            strokeWidth={2}
                          />
                        </button>
                      </div>

                      {/* Check availability */}
                      <div className="flex items-center gap-2 font-medium">
                        <Calendar size={14} className="text-slate-400 shrink-0" />
                        <span className="text-slate-700 dark:text-zinc-300">
                          {freelancer.isAvailable ? "Check availability" : "Currently busy"}
                        </span>
                      </div>

                      {/* Starting Price / Rate */}
                      <div className="flex items-center gap-2 font-medium">
                        <CreditCard size={14} className="text-slate-400 shrink-0" />
                        <span className="font-bold text-slate-900 dark:text-zinc-100">
                          {freelancer.startingPrice > 0 ? `Starting at ₹${freelancer.startingPrice.toLocaleString()}` : "Rate on request"}
                        </span>
                      </div>

                      {/* Location */}
                      <div className="flex items-center gap-2">
                        <MapPin size={14} className="text-slate-400 shrink-0" />
                        <span className="truncate">{freelancer.location}</span>
                      </div>

                      {/* Contract ready badge */}
                      <div className="flex items-center gap-1.5 text-emerald-600 font-semibold pt-1">
                        <CheckCircle2 size={14} className="shrink-0" />
                        <span>Contract ready • Escrow</span>
                      </div>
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
                      {Math.min(currentPage * perPage, filteredFreelancers.length)}
                    </span>{" "}
                    of{" "}
                    <span className="font-bold text-slate-900 dark:text-zinc-100">
                      {filteredFreelancers.length}
                    </span>{" "}
                    freelancers
                  </div>

                  <div className="flex items-center gap-1.5">
                    {/* Previous Button */}
                    <button
                      onClick={() => {
                        setCurrentPage((p) => Math.max(p - 1, 1));
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      disabled={currentPage === 1}
                      className="px-3 py-2 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 font-bold hover:bg-slate-50 dark:hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center gap-1 cursor-pointer"
                    >
                      <ChevronLeft size={14} />
                      <span>Previous</span>
                    </button>

                    {/* Numbered page buttons */}
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                      <button
                        key={pageNum}
                        onClick={() => {
                          setCurrentPage(pageNum);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className={`w-9 h-9 rounded-xl font-bold transition-all cursor-pointer ${currentPage === pageNum
                          ? "bg-[#0066FF] text-white shadow-xs"
                          : "bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800"
                          }`}
                      >
                        {pageNum}
                      </button>
                    ))}

                    {/* Next Button */}
                    <button
                      onClick={() => {
                        setCurrentPage((p) => Math.min(p + 1, totalPages));
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      disabled={currentPage === totalPages}
                      className="px-3 py-2 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 font-bold hover:bg-slate-50 dark:hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center gap-1 cursor-pointer"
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
    <div className="min-h-screen bg-[#f8fafc] dark:bg-zinc-950 font-plus-jakarta text-slate-900 dark:text-zinc-50 selection:bg-blue-600 selection:text-white">
      <Navbar />
      {pageContent}
      <Footer />
    </div>
  );
}

function determineCategory(catOrSkills: string | string[]): string {
  const str = (Array.isArray(catOrSkills) ? catOrSkills.join(" ") : String(catOrSkills)).toLowerCase();
  if (str.includes("design") || str.includes("ui") || str.includes("ux") || str.includes("figma")) return "design";
  if (str.includes("ai") || str.includes("machine") || str.includes("data") || str.includes("python")) return "ai";
  if (str.includes("video") || str.includes("motion") || str.includes("3d") || str.includes("animation")) return "video";
  if (str.includes("market") || str.includes("seo") || str.includes("ads")) return "marketing";
  if (str.includes("write") || str.includes("copy") || str.includes("translat")) return "writing";
  return "tech";
}
