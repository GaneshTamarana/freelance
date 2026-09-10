"use client";

import React, { useState, useRef, useEffect, Suspense } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
    Search, Bell, Mail, Briefcase, Star, CheckCircle2,
    ChevronDown, ChevronLeft, ChevronRight, X, Bookmark,
    ArrowRight, ArrowUp, SlidersHorizontal, TrendingUp, Clock, Shield, Home, ArrowLeft, Send,
    Check, MapPin
} from "lucide-react";
import dynamic from "next/dynamic";
import { EmptyState } from "@/components/ui/EmptyState";

const ShareModal = dynamic(() => import("@/components/Common/ShareModal"), { ssr: false });

import HeaderAvatarSidebar from "@/app/_shared/HeaderAvatarSidebar";
import GigCard from "@/app/_shared/GigCard";
import CategoryBreadcrumbs from "@/app/_shared/components/category/CategoryBreadcrumbs";
import CategoryBanner from "@/app/_shared/components/category/CategoryBanner";
import BrowsingHistorySection from "@/app/_shared/components/category/BrowsingHistorySection";
import {
    getCategoryBySlug, MEGA_MENUS, CATEGORIES,
    FILTER_OPTIONS, nameToSlug, slugToName
} from "./categoryDatabase";
import { useGigs } from "@/hooks/freelance/useGigs";
import { Gig } from "@/types/freelance";

// ─── FreelancerCard ─────────────────────────────────────────────────────────


// ─── Main Category Page Content ──────────────────────────────────────────────
function CategoryPageContent() {
    const params = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();
    const serviceParam = searchParams?.get("service");

    const slug = params.slug as string;
    const category = getCategoryBySlug(slug);
    const categoryName = category?.name ?? slugToName(slug);

    // Nav state
    const [searchQuery, setSearchQuery] = useState("");
    const [isOnline, setIsOnline] = useState(true);
    const [activeNav, setActiveNav] = useState<string | null>(null);
    const [hoveredNavItem, setHoveredNavItem] = useState<string | null>(null);
    const [sharingGig, setSharingGig] = useState<Gig | null>(null);

    // Sub-nav / mega-menu state
    const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);
    const categoriesRef = useRef<HTMLDivElement>(null);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(true);

    const checkScroll = () => {
        if (categoriesRef.current) {
            const { scrollLeft, scrollWidth, clientWidth } = categoriesRef.current;
            setCanScrollLeft(scrollLeft > 0);
            setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 1);
        }
    };
    useEffect(() => {
        checkScroll();
        window.addEventListener("resize", checkScroll);
        setTimeout(checkScroll, 100);
        return () => window.removeEventListener("resize", checkScroll);
    }, []);
    const scrollByAmount = (amount: number) => {
        categoriesRef.current?.scrollBy({ left: amount, behavior: "smooth" });
    };

    // Filters
    const [selectedFilters, setSelectedFilters] = useState<Record<string, string>>({
        "Budget Range": "Any Budget",
        "Delivery Time": "Anytime",
        "Seller Level": "Any Level",
        "Rating": "Any Rating"
    });
    const [minPrice, setMinPrice] = useState<string>("");
    const [maxPrice, setMaxPrice] = useState<string>("");
    const [activeFilterDropdown, setActiveFilterDropdown] = useState<string | null>(null);
    const filtersRef = useRef<HTMLDivElement>(null);

    // Sub-service filter (from URL query param or mega-menu click)
    const [activeSubService, setActiveSubService] = useState<string | null>(null);
    const [activeGroupTitle, setActiveGroupTitle] = useState<string | null>(null);

    // Automatically synchronize activeSubService with URL ?service= param
    useEffect(() => {
        if (serviceParam) {
            setActiveSubService(serviceParam);
        } else {
            setActiveSubService(null);
        }
    }, [serviceParam]);

    // Sort
    const [activeSort, setActiveSort] = useState("Recommended");
    const [sortDropdownOpen, setSortDropdownOpen] = useState(false);

    // Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const ITEMS_PER_PAGE = 8;

    // Mapping for backend filters
    const DELIVERY_MAPPING: any = { "Express (24h)": 1, "Up to 3 Days": 3, "Up to 7 Days": 7 };
    const LEVEL_MAPPING: any = { "Top Rated Seller": "top_rated", "Level 2 Seller": "level_2", "Level 1 Seller": "level_1", "New Seller": "new_seller" };
    const RATING_MAPPING: any = { "4.5 & Above": 4.5, "4.0 & Above": 4.0, "3.0 & Above": 3.0 };

    const gigQueryParams = React.useMemo(() => {
        const params: any = {
            page: currentPage,
            limit: ITEMS_PER_PAGE,
            category: categoryName,
            q: searchQuery || activeSubService || undefined
        };

        // 1. Budget Filter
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

        // 2. Delivery Time
        if (selectedFilters["Delivery Time"] !== "Anytime") {
            params.deliveryTime = DELIVERY_MAPPING[selectedFilters["Delivery Time"]];
        }

        // 3. Seller Level
        if (selectedFilters["Seller Level"] !== "Any Level") {
            params.sellerLevel = LEVEL_MAPPING[selectedFilters["Seller Level"]];
        }

        // 4. Rating
        if (selectedFilters["Rating"] !== "Any Rating") {
            params.rating = RATING_MAPPING[selectedFilters["Rating"]];
        }

        // 5. Sort Mapping
        const SORT_MAPPING: any = { "Best selling": "orders", "Top Rated": "rating", "Newest arrivals": "newest" };
        if (activeSort !== "Recommended") {
            params.sort = SORT_MAPPING[activeSort];
        }

        return params;
    }, [currentPage, categoryName, searchQuery, activeSubService, selectedFilters, minPrice, maxPrice, activeSort]);

    const { data: gigsData, isLoading: loading } = useGigs(gigQueryParams);

    const gigs = gigsData?.gigs || [];
    const totalCount = gigsData?.total || 0;
    const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);

    useEffect(() => { setCurrentPage(1); }, [searchQuery, selectedFilters, activeSubService, activeSort]);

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

    const hasActiveFilters =
        Object.values(selectedFilters).some(v => !["Any Budget", "Anytime", "Any Level", "Any Rating"].includes(v)) ||
        !!activeSubService || !!searchQuery.trim();

    const clearAll = () => {
        setSearchQuery("");
        setActiveSubService(null);
        setMinPrice("");
        setMaxPrice("");
        setSelectedFilters({ "Budget Range": "Any Budget", "Delivery Time": "Anytime", "Seller Level": "Any Level", "Rating": "Any Rating" });
        setActiveFilterDropdown(null);
    };

    // fallback if slug not in DB
    if (!category) {
        return (
            <div className="min-h-screen bg-[#F4F4F0] flex flex-col items-center justify-center gap-4 text-center px-6">
                <div className="text-5xl">🔍</div>
                <h1 className="text-2xl font-black text-[#0A0A0A]">Category Not Found</h1>
                <Link href="/" className="mt-2 px-8 py-3 bg-[#0A0A0A] text-white rounded-2xl text-xs font-black uppercase tracking-widest">
                    Back to Marketplace
                </Link>
            </div>
        );
    }

    const megaMenuSections = MEGA_MENUS[categoryName] ?? [];

    // Quick-link pills: all sub-section titles for this category
    const subcategoryPills = megaMenuSections.flatMap(col => col.map(s => s.title));

    return (
        <div className="w-full font-plus-jakarta relative overflow-hidden">
            {/* ── TOP AMBIENT CATEGORY ACCENT GLOW GRADIENT ─────────────────── */}
            <div className="absolute top-0 left-0 right-0 h-[260px] sm:h-[300px] pointer-events-none overflow-hidden z-0" aria-hidden="true">
                <div
                    className="w-full h-full transition-all duration-300"
                    style={{
                        background: `linear-gradient(to bottom, ${category.accentColor}12 0%, ${category.accentColor}04 55%, transparent 100%)`
                    }}
                />
            </div>

            {/* ── MAIN CONTENT ─────────────────────────────────────────────── */}
            <main className="max-w-[1440px] mx-auto w-full px-4 sm:px-6 md:px-8 lg:px-10 pt-5 sm:pt-7 pb-24 relative z-10">
                <CategoryBreadcrumbs categoryName={categoryName} subService={activeSubService} onClearSubService={() => setActiveSubService(null)} />

                {/* Filters + sort bar */}
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 mb-6 sm:mb-8 border-b border-slate-200/60 dark:border-zinc-800 pb-4 mt-5 sm:mt-7" ref={filtersRef}>
                    <div className="flex items-center gap-2 flex-wrap relative w-full md:w-auto md:flex-1">
                        {/* Browse Services Dropdown */}
                        <div className="relative shrink-0">
                            <button
                                onClick={() => setActiveFilterDropdown(activeFilterDropdown === "Browse Services" ? null : "Browse Services")}
                                className={`h-10 px-3.5 rounded-md text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all cursor-pointer border ${
                                    activeSubService || activeFilterDropdown === "Browse Services"
                                        ? "bg-brand-primary/10 text-brand-primary dark:bg-brand-primary/20 dark:text-brand-primary-light font-bold border-transparent"
                                        : "bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800/80 shadow-2xs"
                                }`}
                            >
                                <span className="whitespace-nowrap">
                                    {activeSubService ? `Service: ${activeSubService}` : "Browse Services"}
                                </span>
                                <ChevronDown className={`w-4 h-4 text-brand-primary dark:text-brand-primary-light transition-transform duration-200 ${activeFilterDropdown === "Browse Services" ? "rotate-180" : ""}`} />
                            </button>

                            <AnimatePresence>
                                {activeFilterDropdown === "Browse Services" && (
                                    <motion.div
                                        initial={{ opacity: 0, y: 8, scale: 0.95 }}
                                        animate={{ opacity: 1, y: 0, scale: 1 }}
                                        exit={{ opacity: 0, y: 8, scale: 0.95 }}
                                        transition={{ duration: 0.18 }}
                                        className="absolute top-full left-0 mt-2 w-[1060px] max-w-[94vw] bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 shadow-2xl rounded-md z-50 p-5 overflow-hidden font-plus-jakarta"
                                    >
                                        {/* Header Row */}
                                        <div className="flex items-center justify-between pb-3.5 mb-4 border-b border-slate-100 dark:border-zinc-800">
                                            <div className="flex items-center gap-2.5">
                                                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                                                    {categoryName} Services
                                                </span>
                                                {activeSubService && (
                                                    <span className="text-xs font-bold text-brand-primary bg-brand-primary/10 dark:bg-brand-primary/20 px-2.5 py-1 rounded-full border border-brand-primary/30 dark:text-brand-primary-light">
                                                        Selected: {activeSubService}
                                                    </span>
                                                )}
                                            </div>
                                            {activeSubService && (
                                                <button
                                                    onClick={() => {
                                                        setActiveSubService(null);
                                                        setActiveFilterDropdown(null);
                                                    }}
                                                    className="text-xs sm:text-sm font-bold text-slate-500 hover:text-slate-900 dark:hover:text-zinc-100 transition-colors cursor-pointer"
                                                >
                                                    Clear selection
                                                </button>
                                            )}
                                        </div>

                                        {/* Two Panel Split Layout */}
                                        {(() => {
                                            const allSections = megaMenuSections.flatMap(col => col);
                                            const activeSecTitle = activeGroupTitle || allSections[0]?.title;
                                            const activeSecObj = allSections.find(s => s.title === activeSecTitle) || allSections[0];

                                            return (
                                                <div className="flex flex-col sm:flex-row gap-5 min-h-[300px]">
                                                    {/* Left Panel: Service Groups */}
                                                    <div className="w-full sm:w-72 shrink-0 border-b sm:border-b-0 sm:border-r border-slate-100 dark:border-zinc-800 pb-3 sm:pb-0 sm:pr-4 space-y-1 max-h-[220px] sm:max-h-[360px] overflow-y-auto [scrollbar-width:thin] [scrollbar-color:var(--color-brand-primary)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-brand-primary/30 hover:[&::-webkit-scrollbar-thumb]:bg-brand-primary/60 [&::-webkit-scrollbar-thumb]:rounded-full" data-lenis-prevent>
                                                        <span className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500 px-3 mb-2 block">
                                                            Service Groups
                                                        </span>
                                                        {allSections.map((sec) => {
                                                            const isGroupActive = activeSecTitle === sec.title;
                                                            return (
                                                                <button
                                                                    key={sec.title}
                                                                    onMouseEnter={() => setActiveGroupTitle(sec.title)}
                                                                    onClick={() => setActiveGroupTitle(sec.title)}
                                                                    className={`w-full text-left px-3.5 py-2.5 rounded-md text-sm font-bold transition-all flex items-center justify-between cursor-pointer border-0 ${
                                                                        isGroupActive
                                                                            ? "bg-brand-primary/10 dark:bg-brand-primary/20 text-brand-primary dark:text-brand-primary-light font-extrabold"
                                                                            : "text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800/60"
                                                                    }`}
                                                                >
                                                                    <span className="truncate">{sec.title}</span>
                                                                    <ChevronRight size={15} className={`shrink-0 ${isGroupActive ? "text-brand-primary dark:text-brand-primary-light" : "text-slate-400 opacity-50"}`} />
                                                                </button>
                                                            );
                                                        })}
                                                    </div>

                                                    {/* Right Panel: Services List inside selected Group */}
                                                    <div className="flex-1 sm:pl-1 max-h-[360px] overflow-y-auto [scrollbar-width:thin] [scrollbar-color:var(--color-brand-primary)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-brand-primary/30 hover:[&::-webkit-scrollbar-thumb]:bg-brand-primary/60 [&::-webkit-scrollbar-thumb]:rounded-full" data-lenis-prevent>
                                                        <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-slate-100 dark:border-zinc-800">
                                                            <h4 className="text-sm font-bold uppercase tracking-tight text-slate-900 dark:text-zinc-100">
                                                                {activeSecObj?.title}
                                                            </h4>
                                                            <span className="text-xs font-bold text-slate-400">
                                                                {activeSecObj?.items.length || 0} services
                                                            </span>
                                                        </div>
                                                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
                                                            {activeSecObj?.items.map((item) => {
                                                                const isSel = activeSubService === item;
                                                                return (
                                                                    <button
                                                                        key={item}
                                                                        onClick={() => {
                                                                            setActiveSubService(activeSubService === item ? null : item);
                                                                            setActiveFilterDropdown(null);
                                                                        }}
                                                                        className={`text-left px-3.5 py-2.5 rounded-md text-sm font-bold transition-all cursor-pointer flex items-center justify-between border ${
                                                                            isSel
                                                                                ? "bg-brand-primary/10 dark:bg-brand-primary/20 text-brand-primary dark:text-brand-primary-light border-brand-primary/40 dark:border-brand-primary/30 font-extrabold"
                                                                                : "bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 border-slate-200/80 dark:border-zinc-800 hover:border-slate-300 hover:bg-slate-50 dark:hover:bg-zinc-800"
                                                                        }`}
                                                                    >
                                                                        <span className="truncate">{item}</span>
                                                                        {isSel && <Check size={14} className="text-brand-primary dark:text-brand-primary-light shrink-0 ml-1.5" />}
                                                                    </button>
                                                                );
                                                            })}
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })()}
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>



                        {Object.keys({ "Service Type": ["All Service Types", ...CATEGORIES], ...FILTER_OPTIONS }).map(filter => {
                            if (filter === "Service Type") return null; // match minimal look
                            const optionsList = filter === "Service Type" ? ["All Service Types", ...CATEGORIES] : (FILTER_OPTIONS as any)[filter];
                            const defaultValues: Record<string, string> = { "Budget Range": "Any Budget", "Delivery Time": "Anytime", "Seller Level": "Any Level", "Rating": "Any Rating" };
                            const currentVal = selectedFilters[filter];
                            const isActive = filter !== "Service Type" && currentVal !== defaultValues[filter];
                            const buttonLabel = filter === "Service Type" ? "Service Type" : (isActive ? currentVal : filter);
                            return (
                                <div key={filter} className="relative shrink-0">
                                    <button
                                        onClick={() => setActiveFilterDropdown(activeFilterDropdown === filter ? null : filter)}
                                        className={`h-10 px-3.5 flex items-center gap-2 rounded-md text-sm font-semibold transition-all cursor-pointer shrink-0 border ${isActive || activeFilterDropdown === filter
                                            ? "bg-brand-primary/10 text-brand-primary dark:bg-brand-primary/20 dark:text-brand-primary-light font-bold border-transparent"
                                            : "bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800/80 shadow-2xs"
                                            }`}
                                    >
                                        <span className="whitespace-nowrap">{buttonLabel}</span>
                                        <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isActive || activeFilterDropdown === filter ? "rotate-180 text-brand-primary dark:text-brand-primary-light" : "text-slate-400"}`} />
                                    </button>

                                    <AnimatePresence>
                                        {activeFilterDropdown === filter && (
                                            <motion.div
                                                initial={{ opacity: 0, y: 8, scale: 0.95 }}
                                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                                exit={{ opacity: 0, y: 8, scale: 0.95 }}
                                                transition={{ duration: 0.18 }}
                                                className="absolute top-full left-0 mt-2 w-64 bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 shadow-2xl rounded-md z-50 overflow-hidden"
                                            >
                                                <div data-lenis-prevent className="p-1.5 flex flex-col gap-0.5 max-h-[440px] overflow-y-auto custom-scrollbar">
                                                    {optionsList.map((opt: string) => {
                                                        const isSel = filter === "Service Type" ? opt === categoryName : selectedFilters[filter] === opt;

                                                        if (filter === "Budget Range" && opt === "Custom Amount") {
                                                            return (
                                                                <div key={opt} className="p-3 bg-slate-50/70 dark:bg-zinc-800/50 rounded-md mt-1 space-y-2.5 border border-slate-100 dark:border-zinc-800">
                                                                    <div className="flex items-center justify-between mb-0.5">
                                                                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">Custom Range</span>
                                                                        {isSel && <CheckCircle2 size={13} className="text-brand-primary dark:text-brand-primary-light" />}
                                                                    </div>
                                                                    <div className="flex gap-1.5">
                                                                        <div className="relative flex-1">
                                                                            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-semibold">₹</span>
                                                                            <input
                                                                                type="number"
                                                                                placeholder="Min"
                                                                                value={minPrice}
                                                                                onChange={(e) => setMinPrice(e.target.value)}
                                                                                className="w-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-md py-1.5 pl-5 pr-1.5 text-xs font-semibold outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/25 transition-all"
                                                                            />
                                                                        </div>
                                                                        <div className="relative flex-1">
                                                                            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-semibold">₹</span>
                                                                            <input
                                                                                type="number"
                                                                                placeholder="Max"
                                                                                value={maxPrice}
                                                                                onChange={(e) => setMaxPrice(e.target.value)}
                                                                                className="w-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-md py-1.5 pl-5 pr-1.5 text-xs font-semibold outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/25 transition-all"
                                                                            />
                                                                        </div>
                                                                    </div>
                                                                    <button
                                                                        onClick={() => {
                                                                            setSelectedFilters(prev => ({ ...prev, [filter]: "Custom Amount" }));
                                                                            setActiveFilterDropdown(null);
                                                                        }}
                                                                        className="w-full bg-brand-primary text-white py-2 rounded-md text-xs font-bold hover:bg-brand-primary-hover transition-all shadow-xs cursor-pointer active:scale-[0.98]"
                                                                    >
                                                                        Apply Custom
                                                                    </button>
                                                                </div>
                                                            );
                                                        }

                                                        return (
                                                            <button
                                                                key={opt}
                                                                onClick={() => {
                                                                    if (filter === "Service Type") {
                                                                        if (opt === "All Service Types") router.push("/client/marketplace");
                                                                        else if (opt !== categoryName) router.push(`/category/${nameToSlug(opt)}`);
                                                                    } else {
                                                                        setSelectedFilters(prev => ({ ...prev, [filter]: opt }));
                                                                    }
                                                                    setActiveFilterDropdown(null);
                                                                }}
                                                                className={`w-full text-left px-4 py-2.5 rounded-md text-sm font-semibold transition-all flex items-center justify-between cursor-pointer ${isSel
                                                                    ? "text-brand-primary dark:text-brand-primary-light bg-brand-primary/10 dark:bg-brand-primary/20 font-bold"
                                                                    : "text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800"
                                                                    }`}
                                                            >
                                                                <span>{opt}</span>
                                                                {isSel && <CheckCircle2 size={14} className="text-brand-primary dark:text-brand-primary-light" />}
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                            )
                        })}

                        {hasActiveFilters && (
                            <div className="relative shrink-0">
                                <button onClick={clearAll} className="h-10 px-4 rounded-md bg-red-50 text-red-600 hover:bg-red-100 font-semibold text-sm flex items-center gap-1.5 transition-colors cursor-pointer shrink-0">
                                    <X className="w-4 h-4" /> <span>Clear</span>
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Sort */}
                    <div className="relative flex items-center gap-2 shrink-0 self-end md:self-auto">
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
                                        {["Recommended", "Best selling", "Top Rated", "Newest arrivals"].map(opt => (
                                            <button
                                                key={opt}
                                                onClick={() => { setActiveSort(opt); setSortDropdownOpen(false); }}
                                                className={`w-full text-left px-4 py-2.5 rounded-md text-sm font-semibold transition-all flex items-center justify-between cursor-pointer ${activeSort === opt ? "text-brand-primary dark:text-brand-primary-light bg-brand-primary/10 dark:bg-brand-primary/20 font-bold" : "text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800"}`}
                                            >
                                                <span>{opt}</span>
                                                {activeSort === opt && <CheckCircle2 size={14} className="text-brand-primary dark:text-brand-primary-light" />}
                                            </button>
                                        ))}
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>



                {/* Cards */}
                {loading ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-4 gap-6 relative z-10">
                        {[...Array(8)].map((_, i) => (
                            <div key={i} className="flex flex-col bg-white rounded-2xl overflow-hidden border border-gray-100/80 animate-pulse w-full max-w-[360px] mx-auto">
                                <div className="h-[100px] sm:h-[130px] lg:h-[120px] xl:h-[130px] bg-gray-100 w-full" />
                                <div className="p-4 flex flex-col flex-grow gap-2">
                                    <div className="space-y-2 mb-1 sm:mb-2">
                                        <div className="h-4 w-full bg-gray-100 rounded-lg" />
                                        <div className="h-3 w-16 bg-gray-100 rounded-lg sm:bg-emerald-50/50 sm:w-28 sm:rounded-full" />
                                    </div>
                                    <div className="hidden sm:block space-y-2">
                                        <div className="space-y-1.5">
                                            <div className="h-3 w-full bg-gray-50 rounded" />
                                            <div className="h-3 w-3/4 bg-gray-50 rounded" />
                                        </div>
                                        <div className="flex flex-wrap gap-1.5 pt-1">
                                            {[1, 2].map(j => <div key={j} className="h-5 w-14 bg-gray-50 rounded-md" />)}
                                        </div>
                                    </div>
                                    <div className="hidden sm:grid mt-auto pt-3.5 sm:pt-5.5 border-t border-gray-100 grid grid-cols-3 gap-1.5 sm:gap-2.5">
                                        <div className="space-y-1">
                                            <div className="h-2.5 w-10 bg-gray-50 rounded" />
                                            <div className="h-5 w-14 bg-gray-100 rounded" />
                                        </div>
                                        <div className="space-y-1">
                                            <div className="h-2.5 w-10 bg-gray-50 rounded" />
                                            <div className="h-5 w-10 bg-gray-100 rounded" />
                                        </div>
                                        <div className="space-y-1">
                                            <div className="h-2.5 w-10 bg-gray-50 rounded" />
                                            <div className="h-5 w-10 bg-gray-100 rounded" />
                                        </div>
                                    </div>
                                    <div className="flex sm:hidden mt-auto pt-2 border-t border-gray-100 justify-between items-center">
                                        <div className="space-y-1">
                                            <div className="h-2.5 w-8 bg-gray-100 rounded" />
                                            <div className="h-4 w-12 bg-gray-100 rounded" />
                                        </div>
                                        <div className="h-6 w-12 bg-gray-200 rounded" />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : gigs.length === 0 ? (
                    <div className="py-20 sm:py-28 mb-10 text-center flex flex-col items-center justify-center select-none">
                        {/* Clean Search Icon without background gradient */}
                        <div className="mb-4 text-slate-400 dark:text-zinc-500">
                            <Search className="w-10 h-10 sm:w-12 sm:h-12" strokeWidth={1.5} />
                        </div>

                        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-zinc-50 tracking-tight mb-2">
                            No matching services found
                        </h2>
                        <p className="text-slate-500 dark:text-zinc-400 font-medium text-xs sm:text-sm max-w-sm mb-6 leading-relaxed">
                            We couldn't find any services matching your active filters. Try removing filters or searching something different.
                        </p>
                        <button
                            onClick={clearAll}
                            className="inline-flex items-center gap-2 px-6 py-2.5 bg-slate-900 dark:bg-zinc-100 text-white dark:text-zinc-900 font-bold text-xs uppercase tracking-wider rounded-md shadow-md hover:bg-brand-primary dark:hover:bg-brand-primary hover:text-white transition-all cursor-pointer"
                        >
                            Clear All Filters
                        </button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-4 gap-6 relative z-10">
                        {gigs.map((g, i) => (
                            <GigCard
                                key={g._id}
                                gig={g}
                                index={i}
                                onShare={(gig) => setSharingGig(gig)}
                            />
                        ))}
                    </div>
                )}

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="flex items-center justify-center gap-2 mt-12 border-t border-black/5 pt-10">
                        <button onClick={() => setCurrentPage(p => Math.max(p - 1, 1))} disabled={currentPage === 1} className="w-10 h-10 flex items-center justify-center rounded-full border border-black/5 hover:border-black/20 disabled:opacity-50 bg-white shadow-sm transition-all">
                            <ChevronLeft size={16} />
                        </button>
                        {[...Array(totalPages)].map((_, i) => (
                            <button key={i} onClick={() => { setCurrentPage(i + 1); window.scrollTo({ top: 300, behavior: "smooth" }); }}
                                className={`w-10 h-10 flex items-center justify-center rounded-full text-sm font-bold transition-all ${currentPage === i + 1 ? "bg-[#0A0A0A] text-white shadow-md" : "text-gray-500 hover:bg-gray-100"}`}>
                                {i + 1}
                            </button>
                        ))}
                        <button onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))} disabled={currentPage === totalPages} className="w-10 h-10 flex items-center justify-center rounded-full border border-black/5 hover:border-black/20 disabled:opacity-50 bg-white shadow-sm transition-all">
                            <ChevronRight size={16} />
                        </button>
                    </div>
                )}

                {/* Mega-menu subcategory explorer */}
                {/* ── YOUR BROWSING HISTORY CAROUSEL ────────────────────────────── */}
                <BrowsingHistorySection />
            </main>

            <ShareModal
                isOpen={!!sharingGig}
                onClose={() => setSharingGig(null)}
                item={sharingGig}
                type="gig"
            />

            <button
                onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    try {
                        window.scrollTo({ top: 0, behavior: "smooth" });
                        document.documentElement.scrollTo({ top: 0, behavior: "smooth" });
                    } catch (err) {
                        window.scrollTo(0, 0);
                    }
                    setTimeout(() => {
                        document.documentElement.scrollTop = 0;
                        document.body.scrollTop = 0;
                    }, 0);
                }}
                type="button"
                title="Scroll to Top"
                className="fixed bottom-6 right-6 z-50 p-3 bg-white dark:bg-zinc-800 border border-slate-200/80 dark:border-zinc-700 rounded-full shadow-lg hover:bg-slate-50 dark:hover:bg-zinc-750 transition-all cursor-pointer group"
            >
                <ArrowUp size={20} className="text-slate-600 dark:text-zinc-300 group-hover:-translate-y-0.5 transition-transform" />
            </button>

            <style>{`
                .hide-scrollbar::-webkit-scrollbar { display: none; }
                .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
            `}</style>
        </div>
    );
}

export default function CategoryPage() {
    return (
        <Suspense fallback={<div className="min-h-screen bg-[#FBFCFF]" />}>
            <CategoryPageContent />
        </Suspense>
    );
}