"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  Search, Bell, Mail, Bookmark, ChevronDown, ChevronLeft, ChevronRight, CheckCircle2,
  X, Briefcase, ArrowRight, Clock, Star, MapPin, Sparkles, Award, ShieldCheck, HeartHandshake, LayoutGrid, List,
  CreditCard, Shield, Headphones, RefreshCw
} from "lucide-react";

import dynamic from "next/dynamic";
import FreelanceHero from "./FreelanceHero";
import GigCard from "./GigCard";
import SellerCard from "./SellerCard";
import GigCardSkeleton, { FreelancerCardSkeleton } from "./components/skeletons/GigCardSkeleton";
import { CATEGORIES, nameToSlug } from "./constants";
import { freelanceApi } from "@/lib/freelance-api";
import { Gig } from "@/types/freelance";
import { useGigs } from "@/hooks/freelance/useGigs";
import { useTopRatedFreelancers } from "@/hooks/freelance/useSellerProfile";
import { toast } from "sonner";

const ShareModal = dynamic(() => import("@/components/Common/ShareModal"), { ssr: false });

const FILTER_OPTIONS = {
  "Budget Range": ["Any Budget", "Under ₹500", "₹500 - ₹1000", "₹1000 - ₹5000", "₹5000 & Above", "Custom Amount"],
  "Delivery Time": ["Anytime", "Express (24h)", "Up to 3 Days", "Up to 7 Days"],
  "Seller Level": ["Any Level", "Top Rated Seller", "Level 2 Seller", "Level 1 Seller", "New Seller"],
  "Rating": ["Any Rating", "4.5 & Above", "4.0 & Above", "3.0 & Above"]
};

const SORT_OPTIONS = ["Recommended", "Best selling", "Newest arrivals"];

const DEMO_FREELANCERS = [
  {
    _id: "demo-rohit",
    userId: { _id: "demo-rohit", firstName: "Rohit", lastName: "Sharma", avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80", freelancerVerificationStatus: "VERIFIED" },
    professionalTitle: "UI/UX Designer",
    description: "will design modern and responsive website UI/UX for your business",
    avgRating: 5.0,
    reviewCount: 245,
    deliveryTime: 2,
    startingPrice: 8500,
    level: "top_rated"
  },
  {
    _id: "demo-anjali",
    userId: { _id: "demo-anjali", firstName: "Anjali", lastName: "Mehta", avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&auto=format&fit=crop&q=80", freelancerVerificationStatus: "VERIFIED" },
    professionalTitle: "Full Stack Developer",
    description: "I will build scalable web applications using MERN stack",
    avgRating: 5.0,
    reviewCount: 189,
    deliveryTime: 5,
    startingPrice: 15000,
    level: "top_rated"
  },
  {
    _id: "demo-arjun",
    userId: { _id: "demo-arjun", firstName: "Arjun", lastName: "Verma", avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&auto=format&fit=crop&q=80", freelancerVerificationStatus: "VERIFIED" },
    professionalTitle: "Brand Identity Designer",
    description: "I will create professional logo and brand identity for your business",
    avgRating: 4.9,
    reviewCount: 167,
    deliveryTime: 3,
    startingPrice: 6000,
    level: "top_rated"
  },
  {
    _id: "demo-priya",
    userId: { _id: "demo-priya", firstName: "Priya", lastName: "Nair", avatar: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=400&auto=format&fit=crop&q=80", freelancerVerificationStatus: "VERIFIED" },
    professionalTitle: "Mobile UI/UX Designer",
    description: "I will design beautiful and intuitive mobile app UI/UX",
    avgRating: 4.9,
    reviewCount: 153,
    deliveryTime: 2,
    startingPrice: 3500,
    level: "top_rated"
  }
];

export default function MarketplaceHome() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlQuery = searchParams ? (searchParams.get("q") || "") : "";
  const [searchQuery, setSearchQuery] = useState(urlQuery);
  const [freelancerSearchQuery, setFreelancerSearchQuery] = useState("");
  const freelancersSectionRef = useRef<HTMLDivElement>(null);
  const gigsSectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const q = searchParams?.get("q");
    const view = searchParams?.get("view");
    if (q || view === "explore") {
      const paramsStr = searchParams ? searchParams.toString() : "";
      router.replace(`/client/search${paramsStr ? `?${paramsStr}` : ""}`);
    }
  }, [searchParams, router]);

  useEffect(() => {
    if (urlQuery !== searchQuery) {
      setSearchQuery(urlQuery);
    }
  }, [urlQuery]);

  const { data: topRatedResponse, isLoading: loadingFreelancers, isError: isErrorFreelancers } = useTopRatedFreelancers();
  const topRatedFreelancers = useMemo(() => {
    if (!topRatedResponse) return [];
    return Array.isArray(topRatedResponse) ? topRatedResponse : ((topRatedResponse as any).data || []);
  }, [topRatedResponse]);

  const filteredFreelancers = useMemo(() => {
    if (!freelancerSearchQuery.trim()) return topRatedFreelancers;
    const q = freelancerSearchQuery.toLowerCase().trim();
    return topRatedFreelancers.filter(
      (dev: any) =>
        (dev.userId?.firstName + ' ' + dev.userId?.lastName).toLowerCase().includes(q) ||
        (dev.professionalTitle || '').toLowerCase().includes(q) ||
        (dev.description || '').toLowerCase().includes(q) ||
        (dev.skills || []).some((skill: string) => skill.toLowerCase().includes(q))
    );
  }, [freelancerSearchQuery, topRatedFreelancers]);

  const [activeFilterDropdown, setActiveFilterDropdown] = useState<string | null>(null);
  const [dropdownAnchor, setDropdownAnchor] = useState<{ top: number; left: number } | null>(null);
  const filterButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const filtersRef = useRef<HTMLDivElement>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  const [selectedFilters, setSelectedFilters] = useState({
    "Service Type": "All Service Types",
    "Budget Range": "Any Budget",
    "Delivery Time": "Anytime",
    "Seller Level": "Any Level",
    "Rating": "Any Rating"
  });

  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [activeSort, setActiveSort] = useState("Recommended");
  const [currentPage, setCurrentPage] = useState(1);
  const [isViewAllExpanded, setIsViewAllExpanded] = useState(false);
  const [sortDropdownOpen, setSortDropdownOpen] = useState(false);
  const [hasViewedAll, setHasViewedAll] = useState(false);
  const [sharingGig, setSharingGig] = useState<Gig | null>(null);
  const { data: session, status } = useSession();

  // Derive seller status directly from session roles — no separate API call.
  // MarketplaceHeader is the single owner of sync-roles and updates the session when roles drift.
  // When the session updates here, this derived value re-renders automatically.
  const sessionRoles: string[] = (session?.user as any)?.roles ?? [];
  const isFreelancer = sessionRoles.some(
    (r: string) => r.toLowerCase() === 'freelancer' || r.toLowerCase() === 'seller'
  );

  const [savedGigIds, setSavedGigIds] = useState<Set<string>>(new Set());
  const [savedSellerIds, setSavedSellerIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (status === "authenticated") {
      freelanceApi.getSavedGigs().then(data => {
        const ids = new Set((data || []).map((g: any) => g._id));
        setSavedGigIds(ids);
      }).catch(console.error);

      freelanceApi.getSavedSellerIds().then(data => {
        const ids = new Set(data || []);
        setSavedSellerIds(ids);
      }).catch(console.error);
    }
  }, [status]);

  const toggleSaveSeller = async (e: React.MouseEvent, devOrId: any) => {
    e.stopPropagation();
    if (status !== "authenticated") {
      router.push("/auth/signin");
      return;
    }

    const targetObj = typeof devOrId === 'object' && devOrId !== null ? devOrId : null;
    const idsToMatch = [
      targetObj?.userId?._id,
      targetObj?.userId?.id,
      targetObj?._id,
      targetObj?.id,
      typeof devOrId === 'string' ? devOrId : null
    ].filter(Boolean) as string[];

    if (idsToMatch.length === 0) return;

    const isSaved = idsToMatch.some(id => savedSellerIds.has(id));
    const primaryId = targetObj?.userId?._id || targetObj?.userId?.id || targetObj?._id || targetObj?.id || devOrId;

    try {
      if (isSaved) {
        setSavedSellerIds(prev => {
          const next = new Set(prev);
          idsToMatch.forEach(id => next.delete(id));
          return next;
        });
        await freelanceApi.unsaveSeller(primaryId);
        toast.success("Removed from bookmarks");
      } else {
        setSavedSellerIds(prev => {
          const next = new Set(prev);
          idsToMatch.forEach(id => next.add(id));
          return next;
        });
        await freelanceApi.saveSeller(primaryId);
        toast.success("Saved to bookmarks");
      }
    } catch (err) {
      console.error("Failed to toggle save seller", err);
      toast.error("Failed to update bookmark");
      setSavedSellerIds(prev => {
        const next = new Set(prev);
        if (isSaved) {
          idsToMatch.forEach(id => next.add(id));
        } else {
          idsToMatch.forEach(id => next.delete(id));
        }
        return next;
      });
    }
  };

  const ITEMS_PER_PAGE = 8;

  const isExploreUrl = Boolean(
    searchQuery ||
    searchParams?.get("q") ||
    searchParams?.get("view") === "explore" ||
    searchParams?.get("sort") === "recommended" ||
    searchParams?.get("category")
  );

  const hasActiveFilters = useMemo(() => {
    return (
      isExploreUrl ||
      selectedFilters["Budget Range"] !== "Any Budget" ||
      selectedFilters["Delivery Time"] !== "Anytime" ||
      selectedFilters["Seller Level"] !== "Any Level" ||
      selectedFilters["Rating"] !== "Any Rating" ||
      searchQuery.trim() !== ""
    );
  }, [selectedFilters, searchQuery, isExploreUrl]);

  const isExploreView = isExploreUrl || hasViewedAll || Boolean(searchQuery) || hasActiveFilters;

  const gigQueryParams = useMemo(() => {
    const params: any = {
      page: isExploreView ? currentPage : 1,
      limit: 20,
      q: searchQuery || undefined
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
      const delMap: any = { "Express (24h)": 1, "Up to 3 Days": 3, "Up to 7 Days": 7 };
      params.deliveryTime = delMap[selectedFilters["Delivery Time"]];
    }

    if (selectedFilters["Seller Level"] !== "Any Level") {
      const lvlMap: any = { "Top Rated Seller": "top_rated", "Level 2 Seller": "level_2", "Level 1 Seller": "level_1", "New Seller": "new_seller" };
      params.sellerLevel = lvlMap[selectedFilters["Seller Level"]];
    }

    if (selectedFilters["Rating"] !== "Any Rating") {
      const ratMap: any = { "4.5 & Above": 4.5, "4.0 & Above": 4.0, "3.0 & Above": 3.0 };
      params.rating = ratMap[selectedFilters["Rating"]];
    }

    const sMap: any = { "Recommended": "newest", "Best selling": "orders", "Newest arrivals": "newest" };
    params.sort = sMap[activeSort] || "newest";

    return params;
  }, [currentPage, selectedFilters, searchQuery, minPrice, maxPrice, activeSort, hasViewedAll, isExploreView]);

  const { data: gigsData, isLoading: loading } = useGigs(gigQueryParams);
  const gigs = gigsData?.gigs || [];
  const cappedGigs = useMemo(() => gigs.slice(0, 20), [gigs]);

  // Home view Recommended section pagination: 8 items per view, capped at 20 total
  const homeTotalPages = Math.ceil(cappedGigs.length / ITEMS_PER_PAGE) || 1;

  // Explore view full marketplace pagination: 20 items per page, pagination ONLY if total > 20
  const exploreTotalPages = Math.ceil((gigsData?.total || 0) / 20) || 1;

  const handleSearchSubmit = (q: string) => {
    if (q.trim()) {
      router.push(`/client/search?q=${encodeURIComponent(q)}`);
    }
  };

  const handleCategoryClick = (slug: string) => {
    router.push(`/category/${slug}`);
  };

  return (
    <div className="w-full">
      <div className="space-y-4 pb-4">

        {/* 1. Hero */}
        <div className="w-full">
          <FreelanceHero onSearch={(query) => {
            if (query.trim()) {
              router.push(`/client/search?q=${encodeURIComponent(query)}`);
            }
          }} />
        </div>

        {/* 2. Recommended Gigs (Paginated 5-row expanded view up to 20 items) */}
        <section id="gigs" ref={gigsSectionRef} className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 scroll-mt-24">
          <div className="flex flex-row items-end justify-between mb-8 sm:mb-10 gap-4">
            <div className="flex flex-col text-left flex-1 min-w-0">
              <span className="text-blue-600 dark:text-blue-400 text-xs font-bold uppercase tracking-widest mb-1.5">
                HANDPICKED FOR YOU
              </span>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-zinc-50 leading-tight">
                Recommended Gigs
              </h3>
              <p className="text-xs sm:text-sm font-normal text-slate-500 dark:text-zinc-400 mt-1.5 leading-relaxed">
                Handpicked services from top freelancers, just for you. Explore and find the perfect match for your project.
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0 mb-1">
              {/* Top Pagination Controls — Left & Right Arrows Only */}
              {homeTotalPages > 1 && (
                <div className="flex items-center gap-1.5">
                  <button
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="w-7 h-7 rounded-full border border-slate-200 dark:border-zinc-800 flex items-center justify-center text-xs font-bold text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-900 disabled:opacity-40 cursor-pointer transition-all"
                    title="Previous Page"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    disabled={currentPage === homeTotalPages}
                    onClick={() => setCurrentPage((p) => Math.min(homeTotalPages, p + 1))}
                    className="w-7 h-7 rounded-full border border-slate-200 dark:border-zinc-800 flex items-center justify-center text-xs font-bold text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-900 disabled:opacity-40 cursor-pointer transition-all"
                    title="Next Page"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
              <button
                onClick={() => {
                  router.push("/client/search?view=explore&sort=recommended");
                }}
                className="hidden sm:flex items-center text-blue-600 dark:text-blue-400 font-bold text-xs sm:text-sm hover:text-blue-700 transition-colors shrink-0 cursor-pointer"
              >
                View All <span className="ml-1 text-sm leading-none">›</span>
              </button>
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[...Array(8)].map((_, i) => (
                <GigCardSkeleton key={i} />
              ))}
            </div>
          ) : cappedGigs.length === 0 ? (
            <p className="text-slate-400 text-sm font-medium text-center py-10">No services found.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {cappedGigs.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE).map((gig, index) => (
                <GigCard
                  key={gig._id}
                  gig={gig}
                  index={index}
                  isInitiallySaved={savedGigIds.has(gig._id)}
                  onShare={(g) => setSharingGig(g)}
                />
              ))}
            </div>
          )}
        </section>

        {/* 4. Top Rated Freelancers (Figma Styled Specification) */}
        <section
          ref={freelancersSectionRef}
          className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12"
        >

          {/* Header Section */}
          <div className="flex flex-row items-end justify-between mb-8 gap-4">
            <div className="flex flex-col text-left flex-1 min-w-0">
              <span className="text-[#2563EB] text-[13px] font-bold uppercase tracking-[0.7px] mb-1.5 leading-[18px]">
                TOP PICKS
              </span>
              <h3 className="text-2xl sm:text-[30px] font-extrabold text-[#111827] dark:text-zinc-50 leading-tight sm:leading-[34px] tracking-[-0.7px] mb-1.5">
                {freelancerSearchQuery ? (
                  <>
                    <span>Top Freelancers for "{freelancerSearchQuery}"</span>
                    <button
                      onClick={() => setFreelancerSearchQuery("")}
                      className="text-xs bg-red-50 hover:bg-red-100 text-red-600 font-bold px-3 py-1.5 rounded-full transition-all inline-flex items-center gap-1 cursor-pointer shadow-sm ml-2"
                    >
                      Clear Search <X className="w-3.5 h-3.5" />
                    </button>
                  </>
                ) : (
                  "Top Rated Freelancers"
                )}
              </h3>
              <p className="text-sm sm:text-[15px] font-normal text-[#6B7280] dark:text-zinc-400 leading-relaxed">
                Explore highly rated professionals trusted by clients worldwide. Quality work. Happy clients. Guaranteed.
              </p>
            </div>
            <button
              onClick={() => {
                // window.scrollTo({ top: 0, left: 0, behavior: "instant" });
                router.push("/browse-freelancers");
              }}
              className="hidden sm:flex items-center text-[#2563EB] font-bold text-[15px] leading-[22px] hover:text-blue-700 transition-colors shrink-0 mb-1 cursor-pointer"
            >
              View All <span className="ml-1 text-sm leading-none">›</span>
            </button>
          </div>

          {/* Cards grid */}
          {loadingFreelancers ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
              {[...Array(3)].map((_, i) => (
                <FreelancerCardSkeleton key={i} />
              ))}
            </div>
          ) : isErrorFreelancers ? (
            <div className="py-12 text-center bg-red-50/50 dark:bg-red-900/10 rounded-3xl border border-red-100 dark:border-red-900/30 p-8 w-full">
              <p className="text-red-500 font-semibold text-sm">
                Unable to load top rated freelancers at the moment. Please try again later.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 w-full">
              {(filteredFreelancers.length > 0 ? filteredFreelancers : DEMO_FREELANCERS).map((dev: any, i: number) => {
                const firstName = dev.userId?.firstName || dev.firstName || '';
                const lastName = dev.userId?.lastName || dev.lastName || '';
                const name = `${firstName} ${lastName}`.trim() || dev.name || 'Rohit Sharma';
                const avatar = dev.userId?.avatar || dev.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=DBEAFE&color=2563EB`;
                const role = dev.professionalTitle || dev.role || "UI/UX Designer";
                const bio = dev.description || dev.bio || "will design modern and responsive website UI/UX for your business";
                const isVerified = dev.userId?.freelancerVerificationStatus === 'VERIFIED' || dev.isVerified !== false;
                const rating = typeof dev.avgRating === 'number' && dev.avgRating > 0
                  ? dev.avgRating
                  : typeof dev.rating === 'number' && dev.rating > 0
                    ? dev.rating
                    : 0;

                const reviews = typeof dev.reviewCount === 'number'
                  ? dev.reviewCount
                  : typeof dev.reviews === 'number'
                    ? dev.reviews
                    : 0;

                const sellerId = dev?.userId?._id || dev?.userId?.id || dev?._id || dev?.id || i;
                const isSaved = [dev?.userId?._id, dev?.userId?.id, dev?._id, dev?.id].some(id => id && savedSellerIds.has(id));

                return (
                  <SellerCard
                    key={sellerId || i}
                    seller={dev}
                    isSaved={isSaved}
                    onToggleSave={toggleSaveSeller}
                    index={i}
                  />
                );
              })}
            </div>
          )}
        </section>

        {/* Trust / Why Choose Us Section (Framed Tinted Container with White Raised Cards) */}
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 mt-4 mb-2">
          {/* Top Gradient Divider */}
          <div className="w-full h-px bg-gradient-to-r from-transparent via-slate-200/80 dark:via-zinc-800 to-transparent mb-6" />

          <section className="bg-slate-50/80 dark:bg-zinc-900/40 border border-slate-200/80 dark:border-zinc-800 rounded-3xl p-6 sm:p-10 shadow-2xs">
            <div className="flex flex-col items-center gap-10 max-w-7xl mx-auto">
              <div className="flex flex-col items-center text-center">
                <span className="text-blue-600 dark:text-blue-400 text-xs font-bold uppercase tracking-widest bg-blue-50/80 dark:bg-blue-950/60 px-3 py-1 rounded-full border border-blue-100 dark:border-blue-900/40 mb-3 inline-block">
                  TRUST & GUARANTEE
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-zinc-50 font-plus-jakarta tracking-tight leading-tight">
                  Why Hire on EduProva Freelance?
                </h2>
                <p className="text-xs sm:text-sm font-normal text-slate-500 dark:text-zinc-400 max-w-xl mt-2 leading-relaxed">
                  Everything you need to hire top freelancers with complete confidence, transparent pricing, and escrow protection.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full">
                {/* Card 1: Proof of Quality */}
                <div className="bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-2xl p-6 flex flex-row items-start gap-4 transition-all duration-300 shadow-xs hover:shadow-md hover:border-indigo-200 dark:hover:border-indigo-900 hover:-translate-y-0.5">
                  <div className="w-12 h-12 rounded-xl bg-[#E0E7FF] dark:bg-indigo-950/60 p-3 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-6 h-6 text-[#4F46E5] dark:text-indigo-400" />
                  </div>
                  <div className="flex flex-col text-left gap-1">
                    <h4 className="text-[16px] font-bold text-slate-900 dark:text-zinc-100 font-inter leading-[24px]">
                      Proof of Quality
                    </h4>
                    <p className="text-[14px] font-normal text-slate-500 dark:text-zinc-400 font-inter leading-[23px]">
                      Check any freelancer's work samples, client reviews, and identity verification before hiring.
                    </p>
                  </div>
                </div>

                {/* Card 2: Safe & Secure Payments */}
                <div className="bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-2xl p-6 flex flex-row items-start gap-4 transition-all duration-300 shadow-xs hover:shadow-md hover:border-emerald-200 dark:hover:border-emerald-900 hover:-translate-y-0.5">
                  <div className="w-12 h-12 rounded-xl bg-[#DCFCE7] dark:bg-emerald-950/60 p-3 flex items-center justify-center shrink-0">
                    <CreditCard className="w-6 h-6 text-[#16A34A] dark:text-emerald-400" />
                  </div>
                  <div className="flex flex-col text-left gap-1">
                    <h4 className="text-[16px] font-bold text-slate-900 dark:text-zinc-100 font-inter leading-[24px]">
                      No Upfront Risk
                    </h4>
                    <p className="text-[14px] font-normal text-slate-500 dark:text-zinc-400 font-inter leading-[23px]">
                      Your payment is held securely in escrow and only released when you approve the completed work.
                    </p>
                  </div>
                </div>

                {/* Card 3: Trusted Marketplace */}
                <div className="bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-2xl p-6 flex flex-row items-start gap-4 transition-all duration-300 shadow-xs hover:shadow-md hover:border-purple-200 dark:hover:border-purple-900 hover:-translate-y-0.5">
                  <div className="w-12 h-12 rounded-xl bg-[#F3E8FF] dark:bg-purple-950/60 p-3 flex items-center justify-center shrink-0">
                    <Shield className="w-6 h-6 text-[#9333EA] dark:text-purple-400" />
                  </div>
                  <div className="flex flex-col text-left gap-1">
                    <h4 className="text-[16px] font-bold text-slate-900 dark:text-zinc-100 font-inter leading-[24px]">
                      Trusted Marketplace
                    </h4>
                    <p className="text-[14px] font-normal text-slate-500 dark:text-zinc-400 font-inter leading-[23px]">
                      A reliable platform connecting businesses with skilled freelancers.
                    </p>
                  </div>
                </div>

                {/* Card 4: 24/7 Support */}
                <div className="bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-2xl p-6 flex flex-row items-start gap-4 transition-all duration-300 shadow-xs hover:shadow-md hover:border-blue-200 dark:hover:border-blue-900 hover:-translate-y-0.5">
                  <div className="w-12 h-12 rounded-xl bg-[#DBEAFE] dark:bg-blue-950/60 p-3 flex items-center justify-center shrink-0">
                    <Headphones className="w-6 h-6 text-[#2563EB] dark:text-blue-400" />
                  </div>
                  <div className="flex flex-col text-left gap-1">
                    <h4 className="text-[16px] font-bold text-slate-900 dark:text-zinc-100 font-inter leading-[24px]">
                      24/7 Support
                    </h4>
                    <p className="text-[14px] font-normal text-slate-500 dark:text-zinc-400 font-inter leading-[23px]">
                      We're here to help anytime with dedicated support for your projects.
                    </p>
                  </div>
                </div>

                {/* Card 5: Money-Back Guarantee */}
                <div className="bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-2xl p-6 flex flex-row items-start gap-4 transition-all duration-300 shadow-xs hover:shadow-md hover:border-amber-200 dark:hover:border-amber-900 hover:-translate-y-0.5">
                  <div className="w-12 h-12 rounded-xl bg-[#FEF3C7] dark:bg-amber-950/60 p-3 flex items-center justify-center shrink-0">
                    <RefreshCw className="w-6 h-6 text-[#D97706] dark:text-amber-400" />
                  </div>
                  <div className="flex flex-col text-left gap-1">
                    <h4 className="text-[16px] font-bold text-slate-900 dark:text-zinc-100 font-inter leading-[24px]">
                      Money-Back Guarantee
                    </h4>
                    <p className="text-[14px] font-normal text-slate-500 dark:text-zinc-400 font-inter leading-[23px]">
                      Not satisfied? Get a full refund within 14 days of project delivery if standards aren't met with terms & conditions.
                    </p>
                  </div>
                </div>

                {/* Card 6: Quality Standards */}
                <div className="bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-2xl p-6 flex flex-row items-start gap-4 transition-all duration-300 shadow-xs hover:shadow-md hover:border-teal-200 dark:hover:border-teal-900 hover:-translate-y-0.5">
                  <div className="w-12 h-12 rounded-xl bg-[#CCFBF1] dark:bg-teal-950/60 p-3 flex items-center justify-center shrink-0">
                    <Award className="w-6 h-6 text-[#0D9488] dark:text-teal-400" />
                  </div>
                  <div className="flex flex-col text-left gap-1">
                    <h4 className="text-[16px] font-bold text-slate-900 dark:text-zinc-100 font-inter leading-[24px]">
                      Quality Standards
                    </h4>
                    <p className="text-[14px] font-normal text-slate-500 dark:text-zinc-400 font-inter leading-[23px]">
                      Every freelancer is vetted to maintain high professional service standards.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Bottom Gradient Divider */}
          <div className="w-full h-px bg-gradient-to-r from-transparent via-slate-200/80 dark:via-zinc-800 to-transparent mt-4" />
        </div>

      </div>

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
