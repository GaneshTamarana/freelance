"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Search, ChevronDown, ChevronLeft, ChevronRight, CheckCircle2,
  X, LayoutGrid, List, ArrowRight
} from "lucide-react";

import dynamic from "next/dynamic";
import GigCard from "./GigCard";
import BrowsingHistorySection from "./components/category/BrowsingHistorySection";
import { useGigs } from "@/hooks/freelance/useGigs";
import { Gig } from "@/types/freelance";
import { freelanceApi } from "@/lib/freelance-api";
import { useSession } from "next-auth/react";

const ShareModal = dynamic(() => import("@/components/Common/ShareModal"), { ssr: false });

const FILTER_OPTIONS = {
  "Budget Range": ["Any Budget", "Under ₹500", "₹500 - ₹1000", "₹1000 - ₹5000", "₹5000 & Above", "Custom Amount"],
  "Delivery Time": ["Anytime", "Express (24h)", "Up to 3 Days", "Up to 7 Days"],
  "Seller Level": ["Any Level", "Top Rated Seller", "Level 2 Seller", "Level 1 Seller", "New Seller"],
  "Rating": ["Any Rating", "4.5 & Above", "4.0 & Above", "3.0 & Above"]
};

const SORT_OPTIONS = ["Recommended", "Best selling", "Newest arrivals"];

export default function MarketplaceSearch() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const urlQuery = searchParams ? (searchParams.get("q") || "") : "";
  const categoryParam = searchParams ? (searchParams.get("category") || "") : "";
  const sortParam = searchParams ? (searchParams.get("sort") || "Recommended") : "Recommended";

  const [searchQuery, setSearchQuery] = useState(urlQuery);
  const [activeSort, setActiveSort] = useState(sortParam);
  const [sortDropdownOpen, setSortDropdownOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [currentPage, setCurrentPage] = useState(1);
  const [sharingGig, setSharingGig] = useState<Gig | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem("marketplaceSearchViewMode");
    if (saved === "list" || saved === "grid") {
      setViewMode(saved);
    }
  }, []);

  const handleViewModeChange = (mode: "grid" | "list") => {
    setViewMode(mode);
    localStorage.setItem("marketplaceSearchViewMode", mode);
  };

  const { data: session, status } = useSession();
  const [savedGigIds, setSavedGigIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (status === "authenticated") {
      freelanceApi.getSavedGigs().then(data => {
        const ids = new Set((data || []).map((g: any) => g._id));
        setSavedGigIds(ids);
      }).catch(console.error);
    }
  }, [status]);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [searchParams]);

  useEffect(() => {
    if (urlQuery !== searchQuery) {
      setSearchQuery(urlQuery);
    }
  }, [urlQuery]);

  const [selectedFilters, setSelectedFilters] = useState<Record<string, string>>({
    "Budget Range": "Any Budget",
    "Delivery Time": "Anytime",
    "Seller Level": "Any Level",
    "Rating": "Any Rating"
  });

  const [minPrice, setMinPrice] = useState<string>("");
  const [maxPrice, setMaxPrice] = useState<string>("");
  const [activeFilterDropdown, setActiveFilterDropdown] = useState<string | null>(null);
  const [dropdownAnchor, setDropdownAnchor] = useState<{ top: number; left: number } | null>(null);
  const filterButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const filtersRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (filtersRef.current && !filtersRef.current.contains(event.target as Node)) {
        setActiveFilterDropdown(null);
        setSortDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const DELIVERY_MAPPING: Record<string, number> = { "Express (24h)": 1, "Up to 3 Days": 3, "Up to 7 Days": 7 };
  const LEVEL_MAPPING: Record<string, string> = { "Top Rated Seller": "top_rated", "Level 2 Seller": "level_2", "Level 1 Seller": "level_1", "New Seller": "new_seller" };
  const RATING_MAPPING: Record<string, number> = { "4.5 & Above": 4.5, "4.0 & Above": 4.0, "3.0 & Above": 3.0 };

  const ITEMS_PER_PAGE = 8;

  const gigQueryParams = useMemo(() => {
    const params: any = {
      page: currentPage,
      limit: ITEMS_PER_PAGE,
      q: searchQuery.trim() || undefined,
      category: categoryParam || undefined
    };

    if (selectedFilters["Budget Range"] === "Under ₹500") {
      params.maxPrice = 500;
    } else if (selectedFilters["Budget Range"] === "₹500 - ₹1000") {
      params.minPrice = 500;
      params.maxPrice = 1000;
    } else if (selectedFilters["Budget Range"] === "₹1000 - ₹5000") {
      params.minPrice = 1000;
      params.maxPrice = 5000;
    } else if (selectedFilters["Budget Range"] === "₹5000 & Above") {
      params.minPrice = 5000;
    } else if (selectedFilters["Budget Range"] === "Custom Amount") {
      if (minPrice) params.minPrice = Number(minPrice);
      if (maxPrice) params.maxPrice = Number(maxPrice);
    }

    if (selectedFilters["Delivery Time"] !== "Anytime") {
      params.deliveryTime = DELIVERY_MAPPING[selectedFilters["Delivery Time"]];
    }
    if (selectedFilters["Seller Level"] !== "Any Level") {
      params.sellerLevel = LEVEL_MAPPING[selectedFilters["Seller Level"]];
    }
    if (selectedFilters["Rating"] !== "Any Rating") {
      params.rating = RATING_MAPPING[selectedFilters["Rating"]];
    }

    const SORT_MAPPING: Record<string, string> = { "Best selling": "orders", "Top Rated": "rating", "Newest arrivals": "newest" };
    if (activeSort !== "Recommended") {
      params.sort = SORT_MAPPING[activeSort];
    }

    return params;
  }, [currentPage, searchQuery, categoryParam, selectedFilters, minPrice, maxPrice, activeSort]);

  const { data: gigsData, isLoading: loading } = useGigs(gigQueryParams);

  const gigs = gigsData?.gigs || [];
  const totalCount = gigsData?.total || 0;
  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedFilters, activeSort]);

  const hasActiveFilters = useMemo(() => {
    return (
      selectedFilters["Budget Range"] !== "Any Budget" ||
      selectedFilters["Delivery Time"] !== "Anytime" ||
      selectedFilters["Seller Level"] !== "Any Level" ||
      selectedFilters["Rating"] !== "Any Rating" ||
      searchQuery.trim() !== ""
    );
  }, [selectedFilters, searchQuery]);

  const clearAllFilters = () => {
    setSearchQuery("");
    setMinPrice("");
    setMaxPrice("");
    setSelectedFilters({
      "Budget Range": "Any Budget",
      "Delivery Time": "Anytime",
      "Seller Level": "Any Level",
      "Rating": "Any Rating"
    });
  };

  return (
    <div className="w-full font-plus-jakarta bg-slate-50/50 dark:bg-zinc-950 min-h-screen">
      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 pt-5 sm:pt-7 pb-24">
        {/* Header titles (Centered without Back to Home button) */}
        <div className="flex flex-col items-center justify-center text-center mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-zinc-50 tracking-tight">
            {searchQuery ? `Search Results for "${searchQuery}"` : "Discover All Services"}
          </h1>
          <p className="text-body-sm text-slate-500 dark:text-zinc-400 font-medium mt-1">
            {totalCount} services matches found
          </p>
        </div>

        {/* Filters Row */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-200/60 dark:border-zinc-800 pb-4 mb-8" ref={filtersRef}>
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1 w-full sm:w-auto">
            {Object.keys(FILTER_OPTIONS).map((filter, i) => {
              const def: Record<string, string> = { "Budget Range": "Any Budget", "Delivery Time": "Anytime", "Seller Level": "Any Level", "Rating": "Any Rating" };
              const cur = selectedFilters[filter];
              const isActive = cur !== def[filter];
              const isDropdownOpen = activeFilterDropdown === filter;

              return (
                <div key={i} className="relative shrink-0">
                  <button
                    ref={(el) => { filterButtonRefs.current[filter] = el; }}
                    onClick={() => {
                      if (isDropdownOpen) {
                        setActiveFilterDropdown(null);
                        setDropdownAnchor(null);
                      } else {
                        const btn = filterButtonRefs.current[filter];
                        if (btn) {
                          const rect = btn.getBoundingClientRect();
                          setDropdownAnchor({ top: rect.bottom + window.scrollY + 6, left: rect.left + window.scrollX });
                        }
                        setActiveFilterDropdown(filter);
                      }
                    }}
                    className={`h-10 px-3.5 flex items-center gap-2 rounded-md text-sm font-semibold transition-all cursor-pointer shrink-0 border ${isActive || isDropdownOpen
                      ? "bg-brand-primary/10 dark:bg-brand-primary/20 text-brand-primary dark:text-brand-primary-light font-bold border-transparent"
                      : "bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800/80 shadow-2xs"
                      }`}
                  >
                    <span>{isActive ? cur : filter}</span>
                    <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isActive || isDropdownOpen ? "rotate-180 text-brand-primary dark:text-brand-primary-light" : "text-slate-400"}`} />
                  </button>
                </div>
              );
            })}

            {hasActiveFilters && (
              <button
                onClick={clearAllFilters}
                className="h-10 px-4 rounded-md bg-red-50 text-red-600 hover:bg-red-100 font-semibold text-sm flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" /> Clear
              </button>
            )}
          </div>

          {/* Right Controls: Sort & View Mode */}
          <div className="flex items-center gap-3 shrink-0 self-end sm:self-auto">
            {/* Sort Dropdown */}
            <div className="relative flex items-center gap-2 shrink-0">
              <span className="font-medium text-slate-600 dark:text-zinc-400 text-sm">Sort by:</span>
              <button
                onClick={() => setSortDropdownOpen(!sortDropdownOpen)}
                className="h-10 px-3.5 flex items-center gap-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-md text-sm font-semibold text-slate-900 dark:text-zinc-100 hover:bg-slate-50 dark:hover:bg-zinc-800/80 shadow-2xs cursor-pointer shrink-0"
              >
                <span>{activeSort}</span>
                <ChevronDown className={`w-3.5 h-3.5 text-slate-500 transition-transform duration-200 ${sortDropdownOpen ? "rotate-180" : ""}`} />
              </button>

              <AnimatePresence>
                {sortDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.95 }}
                    className="absolute top-full right-0 mt-2 w-52 bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 shadow-2xl rounded-md z-50 overflow-hidden"
                  >
                    <div className="p-1.5 flex flex-col gap-0.5">
                      {SORT_OPTIONS.map((option, idx) => (
                        <button
                          key={idx}
                          onClick={() => {
                            setActiveSort(option);
                            setSortDropdownOpen(false);
                          }}
                          className={`w-full text-left px-4 py-2.5 rounded-md text-sm font-semibold transition-all ${activeSort === option
                              ? "text-brand-primary dark:text-brand-primary-light bg-brand-primary/10 dark:bg-brand-primary/20"
                              : "text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800"
                            }`}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* View Mode Toggle */}
            <div className="flex items-center gap-1 bg-slate-100/90 dark:bg-zinc-900 p-1 rounded-md border border-slate-200/80 dark:border-zinc-800 shadow-2xs shrink-0">
              <button
                onClick={() => handleViewModeChange("grid")}
                className={`p-1.5 rounded-md transition-all cursor-pointer ${viewMode === "grid"
                    ? "bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-50 border border-slate-200/80 dark:border-zinc-700 shadow-2xs"
                    : "text-slate-400 dark:text-zinc-500 hover:text-slate-700 dark:hover:text-zinc-300"
                  }`}
                title="Grid view"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => handleViewModeChange("list")}
                className={`p-1.5 rounded-md transition-all cursor-pointer ${viewMode === "list"
                    ? "bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-50 border border-slate-200/80 dark:border-zinc-700 shadow-2xs"
                    : "text-slate-400 dark:text-zinc-500 hover:text-slate-700 dark:hover:text-zinc-300"
                  }`}
                title="List view"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Filter Dropdown Floating Menu */}
        <AnimatePresence>
          {activeFilterDropdown && dropdownAnchor && (
            <>
              <div
                className="fixed inset-0 z-[49] bg-transparent"
                onClick={() => {
                  setActiveFilterDropdown(null);
                  setDropdownAnchor(null);
                }}
              />
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.95 }}
                style={{
                  position: "fixed",
                  top: dropdownAnchor.top - window.scrollY,
                  left: dropdownAnchor.left,
                  zIndex: 50
                }}
                className="w-56 bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 shadow-2xl rounded-md overflow-hidden py-1"
              >
                {(FILTER_OPTIONS as any)[activeFilterDropdown].map((option: string, idx: number) => {
                  const isSelected = selectedFilters[activeFilterDropdown] === option;
                  if (activeFilterDropdown === "Budget Range" && option === "Custom Amount") {
                    return (
                      <div key={idx} className="p-3 bg-slate-50 dark:bg-zinc-900/50 rounded-md mt-1 space-y-3 border border-slate-100 dark:border-zinc-800 mx-1">
                        <div className="flex gap-2">
                          <input
                            type="number"
                            placeholder="Min"
                            value={minPrice}
                            onChange={(e) => setMinPrice(e.target.value)}
                            className="w-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-md py-1.5 px-2.5 text-xs font-medium outline-none"
                          />
                          <input
                            type="number"
                            placeholder="Max"
                            value={maxPrice}
                            onChange={(e) => setMaxPrice(e.target.value)}
                            className="w-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-md py-1.5 px-2.5 text-xs font-medium outline-none"
                          />
                        </div>
                        <button
                          onClick={() => {
                            setSelectedFilters(prev => ({ ...prev, "Budget Range": "Custom Amount" }));
                            setActiveFilterDropdown(null);
                            setDropdownAnchor(null);
                          }}
                          className="w-full bg-brand-primary hover:bg-brand-primary-hover text-white py-1.5 rounded-md text-[10px] font-semibold uppercase tracking-wider transition-all cursor-pointer"
                        >
                          Apply Custom
                        </button>
                      </div>
                    );
                  }
                  return (
                    <button
                      key={idx}
                      onClick={() => {
                        setSelectedFilters(prev => ({ ...prev, [activeFilterDropdown]: option }));
                        setActiveFilterDropdown(null);
                        setDropdownAnchor(null);
                      }}
                      className={`w-full text-left px-4 py-2 rounded-md text-xs font-semibold transition-all flex items-center justify-between cursor-pointer ${isSelected
                          ? "text-brand-primary dark:text-brand-primary-light bg-brand-primary/10 dark:bg-brand-primary/20"
                          : "text-slate-600 dark:text-zinc-400 hover:bg-slate-50 dark:hover:bg-zinc-800"
                        }`}
                    >
                      <span>{option}</span>
                      {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-brand-primary dark:text-brand-primary-light" />}
                    </button>
                  );
                })}
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* Results Grid / List */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="h-[320px] bg-slate-100 dark:bg-zinc-900 rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : gigs.length === 0 ? (
          <div className="py-16 sm:py-20 text-center flex flex-col items-center justify-center select-none">
            <div className="mb-4 text-slate-400 dark:text-zinc-500">
              <Search className="w-10 h-10 sm:w-12 sm:h-12" strokeWidth={1.5} />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-zinc-50 tracking-tight mb-2">
              No matching services found
            </h2>
            <p className="text-slate-500 dark:text-zinc-400 font-medium text-xs sm:text-sm max-w-sm mb-6 leading-relaxed">
              We couldn't find any services matching your active query or filters. Try searching something different.
            </p>
            <button
              onClick={clearAllFilters}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-slate-900 dark:bg-zinc-100 text-white dark:text-zinc-900 font-bold text-xs uppercase tracking-wider rounded-md shadow-md hover:bg-brand-primary dark:hover:bg-brand-primary hover:text-white transition-all cursor-pointer"
            >
              Clear All Filters
            </button>
          </div>
        ) : (
          <div className={`grid gap-6 ${viewMode === "grid" ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" : "grid-cols-1"}`}>
            {gigs.map((g, i) => (
              <GigCard
                key={g._id}
                gig={g}
                index={i}
                viewMode={viewMode}
                isInitiallySaved={savedGigIds.has(g._id)}
                onShare={(gig) => setSharingGig(gig)}
              />
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-12 border-t border-slate-200/80 dark:border-zinc-800 pt-8">
            <button
              onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
              disabled={currentPage === 1}
              className="w-10 h-10 flex items-center justify-center rounded-md border border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-800 disabled:opacity-50 transition-all cursor-pointer"
            >
              <ChevronLeft size={16} />
            </button>
            {[...Array(totalPages)].map((_, i) => (
              <button
                key={i}
                onClick={() => { setCurrentPage(i + 1); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                className={`w-10 h-10 flex items-center justify-center rounded-md text-sm font-bold transition-all cursor-pointer ${currentPage === i + 1
                    ? "bg-slate-900 dark:bg-zinc-100 text-white dark:text-zinc-900 shadow-sm"
                    : "text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800"
                  }`}
              >
                {i + 1}
              </button>
            ))}
            <button
              onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="w-10 h-10 flex items-center justify-center rounded-md border border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-800 disabled:opacity-50 transition-all cursor-pointer"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        )}

        {/* Browsing History Carousel */}
        <BrowsingHistorySection />
      </main>

      {/* Share Modal */}
      {sharingGig && (
        <ShareModal
          isOpen={!!sharingGig}
          onClose={() => setSharingGig(null)}
          item={sharingGig}
          type="gig"
        />
      )}
    </div>
  );
}
