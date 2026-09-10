"use client";

import React, { useState, useMemo, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { freelanceApi } from "@/lib/freelance-api";
import { useMyProposals } from "@/hooks/freelance/useProposals";
import { Search, ChevronRight, ChevronLeft, Bookmark, ArrowUpRight, CheckCircle2, Star, MapPin, Clock, Calendar, Zap, Briefcase, Users, Code2, Video, GraduationCap, Sparkles, Globe, Palette, Megaphone, FileText, Music, Cpu, Layers, Database, Camera, IndianRupee, Target, Timer, Lightbulb, WandSparkles, Flame, Rocket, MoreHorizontal, Edit3, Eye } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { ListFilterSkeleton } from "@/components/skeletons/PageSkeletonVariants";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/EmptyState";
import UserAvatar from "@/components/ui/UserAvatar";

import { CATEGORIES as STANDARD_CATEGORIES } from "@/app/_shared/constants";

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

const CATEGORY_MAP: Record<string, string> = {
  "web development": "Programming & Tech",
  "software development": "Programming & Tech",
  "mobile app development": "Programming & Tech",
  "full stack": "Programming & Tech",
  "frontend": "Programming & Tech",
  "backend": "Programming & Tech",
  "devops": "Programming & Tech",
  "logo design": "Graphics & Design",
  "ui/ux design": "Graphics & Design",
  "graphic design": "Graphics & Design",
  "illustration": "Graphics & Design",
  "content writing": "Writing & Translation",
  "copywriting": "Writing & Translation",
  "translation": "Writing & Translation",
  "video editing": "Video & Animation",
  "animation": "Video & Animation",
  "seo": "Digital Marketing",
  "social media marketing": "Digital Marketing",
  "accounting": "Finance",
  "data science": "Data",
  "data analytics": "Data",
  "machine learning": "AI Services",
  "artificial intelligence": "AI Services"
};

export function normalizeCategory(name: string): string {
  if (!name) return "Other";
  const trimmed = name.trim();
  const lower = trimmed.toLowerCase();

  if (CATEGORY_MAP[lower]) return CATEGORY_MAP[lower];

  const standard = STANDARD_CATEGORIES.find(c => c.toLowerCase() === lower);
  if (standard) return standard;

  if (lower.includes("tech") || lower.includes("program") || lower.includes("code") || lower.includes("developer") || lower.includes("development")) {
    return "Programming & Tech";
  }
  if (lower.includes("design") || lower.includes("graphic") || lower.includes("ui") || lower.includes("ux") || lower.includes("art")) {
    return "Graphics & Design";
  }
  if (lower.includes("video") || lower.includes("anim")) {
    return "Video & Animation";
  }
  if (lower.includes("writ") || lower.includes("translat") || lower.includes("content") || lower.includes("copy")) {
    return "Writing & Translation";
  }
  if (lower.includes("market") || lower.includes("seo") || lower.includes("ad")) {
    return "Digital Marketing";
  }
  if (lower.includes("music") || lower.includes("audio") || lower.includes("voice")) {
    return "Music & Audio";
  }
  if (lower.includes("business") || lower.includes("consult")) {
    return "Business";
  }
  if (lower.includes("finance") || lower.includes("account")) {
    return "Finance";
  }
  if (lower.includes("ai") || lower.includes("ml") || lower.includes("gpt")) {
    return "AI Services";
  }
  if (lower.includes("data")) {
    return "Data";
  }
  if (lower.includes("tutor") || lower.includes("edu") || lower.includes("teach") || lower.includes("course")) {
    return "Education & Tutoring";
  }

  return trimmed;
}

// Helper to map category names to matching Lucide icons
function getCategoryIcon(name: string) {
  const lower = name.toLowerCase();
  if (lower.includes("code") || lower.includes("program") || lower.includes("tech") || lower.includes("web")) return <Code2 size={14} className="shrink-0" />;
  if (lower.includes("design") || lower.includes("graphic")) return <Palette size={14} className="shrink-0" />;
  if (lower.includes("market")) return <Megaphone size={14} className="shrink-0" />;
  if (lower.includes("video") || lower.includes("anim")) return <Video size={14} className="shrink-0" />;
  if (lower.includes("write") || lower.includes("translat") || lower.includes("content")) return <FileText size={14} className="shrink-0" />;
  if (lower.includes("audio") || lower.includes("music")) return <Music size={14} className="shrink-0" />;
  if (lower.includes("business")) return <Briefcase size={14} className="shrink-0" />;
  if (lower.includes("finance") || lower.includes("account")) return <IndianRupee size={14} className="shrink-0" />;
  if (lower.includes("ai") || lower.includes("ml")) return <Cpu size={14} className="shrink-0" />;
  if (lower.includes("data")) return <Database size={14} className="shrink-0" />;
  if (lower.includes("photo")) return <Camera size={14} className="shrink-0" />;
  if (lower.includes("consult")) return <Users size={14} className="shrink-0" />;
  if (lower.includes("growth") || lower.includes("personal") || lower.includes("life")) return <Sparkles size={14} className="shrink-0" />;
  if (lower.includes("edu") || lower.includes("tutor") || lower.includes("learn")) return <GraduationCap size={14} className="shrink-0" />;
  return <Layers size={14} className="shrink-0" />;
}

// Helper for time ago
function formatTimeAgo(dateString: string) {
  if (!dateString) return "Just now";
  const diff = (new Date().getTime() - new Date(dateString).getTime()) / 1000;
  if (diff < 60) return "Just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export default function MarketplaceView() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: session } = useSession();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [activeSort, setActiveSort] = useState<string>('newest');
  const projectListRef = useRef<HTMLDivElement>(null);
  const categoryScrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const checkCategoryScroll = () => {
    if (categoryScrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = categoryScrollRef.current;
      setCanScrollLeft(scrollLeft > 8);
      setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 8);
    }
  };

  const handleScrollCategory = (direction: 'left' | 'right') => {
    if (categoryScrollRef.current) {
      const amount = direction === 'left' ? -280 : 280;
      categoryScrollRef.current.scrollBy({ left: amount, behavior: 'smooth' });
    }
  };

  // 1. Projects for multiple sections
  const { data: projectsData, isLoading: loadingProjects } = useQuery({
    queryKey: ['marketplace-projects-all', activeCategory, activeSort, searchQuery],
    queryFn: () => freelanceApi.getProjects({
      limit: 50,
      sort: activeSort,
      category: activeCategory || undefined,
      q: searchQuery || undefined
    })
  });


  // 2. Active Orders
  const { data: activeOrdersData, isLoading: loadingOrders } = useQuery({
    queryKey: ['marketplace-active-orders'],
    queryFn: () => freelanceApi.getSellerOrders(1, 3),
    enabled: !!session?.user
  });


  // 3. Featured Projects
  const { data: featuredProjectsData, isLoading: loadingFeatured } = useQuery({
    queryKey: ['marketplace-projects-featured'],
    queryFn: () => freelanceApi.getProjects({ limit: 4, sort: 'budget_high' })
  });

  // 4. Seller Profile (for recommendations)
  const { data: sellerProfile } = useQuery({
    queryKey: ['my-seller-profile'],
    queryFn: () => freelanceApi.getMyProfile(),
    enabled: !!session?.user,
    retry: false
  });

  // 5. Recommended Clients (Real Backend Endpoint)
  const { data: recommendedClients, isLoading: loadingClients } = useQuery({
    queryKey: ['marketplace-recommended-clients'],
    queryFn: () => freelanceApi.getRecommendedClients()
  });

  // 6. Marketplace Aggregations (Categories & Skills)
  const { data: aggregations, isLoading: loadingAggregations } = useQuery({
    queryKey: ['marketplace-aggregations'],
    queryFn: () => freelanceApi.getMarketplaceAggregations()
  });

  // 7. Bookmarks (Saved Projects)
  const { data: savedIds } = useQuery({
    queryKey: ['marketplace-saved-projects'],
    queryFn: () => freelanceApi.getSavedProjectIds(),
    enabled: !!session?.user,
    refetchOnMount: "always"
  });

  // 8. Freelancer's Submitted Proposals
  const { data: myProposals } = useMyProposals({
    enabled: !!session?.user
  });

  const appliedProjectIds = useMemo(() => {
    const set = new Set<string>();
    if (Array.isArray(myProposals)) {
      myProposals.forEach((p: any) => {
        const pId = p.projectId?._id || p.projectId?.id || p.projectId;
        const status = (p.status || '').toLowerCase();
        // Only active/pending/accepted/shortlisted count as applied.
        // Withdrawn and rejected proposals do not prevent applying again.
        if (pId && status !== 'withdrawn' && status !== 'rejected' && status !== 'declined') {
          set.add(String(pId));
        }
      });
    }
    return set;
  }, [myProposals]);

  const [savedProjects, setSavedProjects] = useState<Set<string>>(new Set());

  // Sync initial state when savedIds loaded or from localStorage
  React.useEffect(() => {
    const combinedSet = new Set<string>();
    if (Array.isArray(savedIds)) {
      savedIds.forEach((id: any) => combinedSet.add(String(id)));
    }
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("saved_projects");
        if (raw && raw.trim() && raw !== "undefined") {
          const localList = JSON.parse(raw);
          if (Array.isArray(localList)) {
            localList.forEach((p: any) => {
              const pId = p._id || p.id;
              if (pId) combinedSet.add(String(pId));
            });
          }
        }
      } catch (e) { }
    }
    setSavedProjects(combinedSet);
  }, [savedIds]);

  const toggleSave = async (id: string) => {
    if (!id) return;
    if (!session?.user) {
      toast.error("Please log in to save projects");
      return router.push('/login');
    }
    const isSaved = savedProjects.has(id);


    // Sync localStorage list as well
    let localSaved: any[] = [];
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("saved_projects");
        if (raw && raw.trim() && raw !== "undefined") localSaved = JSON.parse(raw);
        if (!Array.isArray(localSaved)) localSaved = [];
      } catch (e) {
        localSaved = [];
      }
    }

    const allProjList = projectsData?.projects || [];
    if (isSaved) {
      localSaved = localSaved.filter((p: any) => String(p._id || p.id) !== String(id));
    } else {
      const projObj = allProjList.find((p: any) => String(p._id || p.id) === String(id));
      if (projObj && !localSaved.some((p: any) => String(p._id || p.id) === String(id))) {
        localSaved.push(projObj);
      }
    }
    if (typeof window !== "undefined") {
      localStorage.setItem("saved_projects", JSON.stringify(localSaved));
    }

    // Optimistic UI update
    setSavedProjects(prev => {
      const next = new Set(prev);
      if (isSaved) next.delete(id);
      else next.add(id);
      return next;
    });

    try {
      if (isSaved) {
        await freelanceApi.unsaveProject(id);
        toast.success("Project removed from saved list");
      } else {
        await freelanceApi.saveProject(id);
        toast.success("Project saved successfully!");
      }
      queryClient.invalidateQueries({ queryKey: ['marketplace-saved-projects'] });
    } catch (e) {
      // Revert on failure
      setSavedProjects(prev => {
        const next = new Set(prev);
        if (isSaved) next.add(id);
        else next.delete(id);
        return next;
      });
      toast.error(isSaved ? "Failed to remove bookmark." : "Failed to bookmark project. Please try again.");
    }
  };

  const allProjects = useMemo(() => {
    return (projectsData?.projects || []).filter((p: any) => {
      const status = (p?.status || '').toLowerCase();
      const isAwarded = !!p?.awardedFreelancerId;
      return (status === 'open' || status === '') && !isAwarded && status !== 'awarded' && status !== 'closed' && status !== 'in_progress' && status !== 'hired';
    });
  }, [projectsData?.projects]);

  const categoryCounts = useMemo(() => {
    const aggMap = new Map<string, number>();

    (aggregations?.categories || []).forEach((cat: any) => {
      const canonical = normalizeCategory(cat.name);
      aggMap.set(canonical, (aggMap.get(canonical) || 0) + (cat.count || 0));
    });

    return STANDARD_CATEGORIES.map(name => ({
      name,
      count: aggMap.get(name) || 0,
      icon: '📂'
    }));
  }, [aggregations?.categories]);

  const popularSkills = aggregations?.skills || [];

  type FeedTab = 'best_matches' | 'high_budget' | 'urgent' | 'fewest_bids' | 'recent';

  const [activeFeedTab, setActiveFeedTab] = useState<FeedTab>('best_matches');
  const [feedPage, setFeedPage] = useState(0);
  const [feedDirection, setFeedDirection] = useState<number>(1);
  const FEED_PER_PAGE = 6;

  const tabFilteredProjects = useMemo(() => {
    let list = [...allProjects];

    if (activeFeedTab === 'best_matches') {
      if (sellerProfile?.skills?.length) {
        const matched = list.filter((p: any) =>
          p.skillsRequired?.some((s: string) => sellerProfile.skills!.includes(s)) ||
          Boolean(sellerProfile.category && p.category === sellerProfile.category)
        );
        return matched.length > 0 ? matched : list;
      }
      return list;
    }

    if (activeFeedTab === 'high_budget') {
      return [...list].sort((a: any, b: any) => {
        const bBudget = Number(b.budgetMax || b.budgetMin || 0);
        const aBudget = Number(a.budgetMax || a.budgetMin || 0);
        return bBudget - aBudget;
      });
    }

    if (activeFeedTab === 'urgent') {
      return [...list].sort((a: any, b: any) => {
        const aDays = a.durationDays || 999;
        const bDays = b.durationDays || 999;
        return aDays - bDays;
      });
    }

    if (activeFeedTab === 'fewest_bids') {
      return [...list].sort((a: any, b: any) => {
        const aBids = a.proposalsCount ?? a.proposals?.length ?? 0;
        const bBids = b.proposalsCount ?? b.proposals?.length ?? 0;
        return aBids - bBids;
      });
    }

    if (activeFeedTab === 'recent') {
      return [...list].sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    return list;
  }, [allProjects, activeFeedTab, sellerProfile]);

  const totalFeedPages = Math.max(1, Math.ceil(tabFilteredProjects.length / FEED_PER_PAGE));

  const currentFeedProjects = useMemo(() => {
    const start = feedPage * FEED_PER_PAGE;
    return tabFilteredProjects.slice(start, start + FEED_PER_PAGE);
  }, [tabFilteredProjects, feedPage]);

  const activeOrders = activeOrdersData?.data || [];

  const handleSearch = (query?: string | React.MouseEvent | React.KeyboardEvent) => {
    const q = typeof query === 'string' ? query : searchQuery;
    if (q && q.trim()) {
      router.push(`/seller/marketplace/search?q=${encodeURIComponent(q.trim())}`);
    } else {
      router.push(`/seller/marketplace/search`);
    }
  };


  return (
    <div className="min-h-screen bg-[#FBFCFF] font-plus-jakarta text-slate-800 pb-0 overflow-x-hidden w-full relative">
      {/* Hero Section */}
      <div className="relative overflow-hidden w-full bg-gradient-to-r from-[#EEF2FC] via-[#F1F5FC] to-[#F4F7FB] min-h-[400px] sm:min-h-[460px] lg:min-h-[540px] flex items-center">
        {/* Full-width Background SVG with Smooth Left Gradient Fade */}
        <div className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden flex items-center justify-end [mask-image:linear-gradient(to_right,transparent_0%,transparent_10%,black_40%)] [-webkit-mask-image:linear-gradient(to_right,transparent_0%,transparent_10%,black_40%)]">
          <div className="relative w-full h-full scale-[0.88] origin-right translate-y-6 lg:translate-y-8">
            <Image
              src="/freelance/Rectangle-6469.svg"
              alt="Marketplace Hero Background"
              fill
              className="object-cover object-right"
              priority
              sizes="100vw"
            />
          </div>
        </div>

        {/* Soft Ambient Left Blend Overlay */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#EEF2FC] via-[#EEF2FC]/70 to-transparent pointer-events-none z-[1] w-full lg:w-[55%]" />

        {/* Foreground Hero Content */}
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 pt-22 sm:pt-26 lg:pt-28 pb-10 sm:pb-12 lg:pb-12 relative z-10">
          <div className="max-w-3xl text-center lg:text-left flex flex-col items-center lg:items-start min-w-0">
            <h1 className="text-display-h1 leading-[1.1] font-extrabold text-slate-900 tracking-tight mb-4 sm:mb-6 px-1 sm:px-0 break-words w-full dark:text-zinc-50">
              Find projects that <br className="hidden sm:block" />
              <span className="text-blue-600">match your skills</span>
            </h1>
            <p className="text-body-lg text-slate-600 max-w-[560px] mb-6 sm:mb-8 leading-relaxed px-2 sm:px-0">
              Browse verified client projects and start working immediately. No guesswork — just opportunities.
            </p>

            <div className="relative w-full max-w-2xl mb-6 flex flex-col sm:flex-row items-center bg-white rounded-2xl sm:rounded-full shadow-xs p-1.5 border border-slate-200 gap-2 sm:gap-0 box-border">
              <div className="flex items-center w-full sm:w-auto flex-1 pl-3 sm:pl-4 min-w-0">
                <Search className="w-5 h-5 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  placeholder="Search projects, technologies or skills..."
                  className="w-full bg-transparent border-none outline-none px-3 sm:px-4 text-slate-700 text-sm h-11 sm:h-12 min-w-0 font-medium"
                />
              </div>
              <Button onClick={() => handleSearch()} className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white font-bold px-6 py-3.5 sm:py-2.5 rounded-xl sm:rounded-full text-xs transition-colors whitespace-nowrap shrink-0 flex items-center justify-center min-h-[44px]">
                Browse Projects
              </Button>
            </div>


            <div className="flex items-center justify-center lg:justify-start w-full overflow-hidden">
              <div className="flex items-center gap-2 sm:gap-3 text-[12px] sm:text-[13px] font-medium text-slate-500 overflow-x-auto scroll-smooth [-webkit-overflow-scrolling:touch] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pb-1 max-w-full w-full">
                <span className="text-slate-400 shrink-0 mr-1">Trending:</span>
                {loadingAggregations ? (
                  <span className="text-slate-400">Loading...</span>
                ) : popularSkills && popularSkills.length > 0 ? (
                  popularSkills.slice(0, 5).map((skill: any, index: number) => (
                    <button
                      key={index}
                      onClick={() => router.push(`/seller/marketplace/search?q=${encodeURIComponent(skill.name)}`)}
                      className="bg-white/50 sm:bg-transparent border sm:border-none border-slate-200 px-3 sm:px-0 py-1.5 sm:py-0 rounded-full text-[#0052FF] hover:underline whitespace-nowrap shrink-0 min-h-[32px] flex items-center cursor-pointer"
                    >
                      {skill.name}
                    </button>
                  ))
                ) : (
                  <>
                    <button onClick={() => router.push('/seller/marketplace/search?q=React%20Developer')} className="bg-white/50 sm:bg-transparent border sm:border-none border-slate-200 px-3 sm:px-0 py-1.5 sm:py-0 rounded-full text-[#0052FF] hover:underline whitespace-nowrap shrink-0 min-h-[32px] flex items-center cursor-pointer">React Developer</button>
                    <button onClick={() => router.push('/seller/marketplace/search?q=UI%2FUX%20Design')} className="bg-white/50 sm:bg-transparent border sm:border-none border-slate-200 px-3 sm:px-0 py-1.5 sm:py-0 rounded-full text-[#0052FF] hover:underline whitespace-nowrap shrink-0 min-h-[32px] flex items-center cursor-pointer">UI/UX Design</button>
                    <button onClick={() => router.push('/seller/marketplace/search?q=Python')} className="bg-white/50 sm:bg-transparent border sm:border-none border-slate-200 px-3 sm:px-0 py-1.5 sm:py-0 rounded-full text-[#0052FF] hover:underline whitespace-nowrap shrink-0 min-h-[32px] flex items-center cursor-pointer">Python</button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Category Pills Row with Scroll Arrows */}
      <div className="border-b border-slate-200 bg-white sticky top-[72px] z-40 shadow-sm sm:shadow-none w-full relative group/categories">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-3 sm:py-4 relative">

          {/* Left Arrow Button */}
          {canScrollLeft && (
            <div className="absolute left-1 sm:left-3 top-1/2 -translate-y-1/2 z-20 flex items-center pr-3 bg-gradient-to-r from-white via-white/95 to-transparent h-full">
              <button
                type="button"
                onClick={() => handleScrollCategory('left')}
                className="w-8 h-8 rounded-full bg-white border border-slate-200 shadow-md flex items-center justify-center text-slate-700 hover:text-blue-600 hover:border-blue-300 transition-all active:scale-95 cursor-pointer"
                title="Scroll Left"
              >
                <ChevronLeft size={16} />
              </button>
            </div>
          )}

          {/* Scrollable Container */}
          <div
            ref={categoryScrollRef}
            onScroll={checkCategoryScroll}
            className="flex items-center gap-2.5 sm:gap-3 overflow-x-auto scroll-smooth [-webkit-overflow-scrolling:touch] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden w-full"
          >
            <button onClick={() => router.push('/seller/marketplace/search')} className="flex items-center gap-2 px-4 py-2 rounded-full text-[13px] font-bold shrink-0 whitespace-nowrap min-h-[36px] bg-[#0052FF] text-white cursor-pointer">
              <Layers size={14} className="shrink-0" /> All Projects
              <span className="bg-white/20 text-white px-1.5 py-0.5 rounded text-[10px]">{projectsData?.total || 0}</span>
            </button>
            {loadingAggregations ? (
              Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-9 w-28 bg-slate-100 rounded-full animate-pulse shrink-0"></div>)
            ) : categoryCounts.map(cat => (
              <button onClick={() => router.push(`/seller/marketplace/search?category=${encodeURIComponent(cat.name)}`)} key={cat.name} className="flex items-center gap-2 px-4 py-2 rounded-full text-[13px] font-bold shrink-0 whitespace-nowrap transition-colors min-h-[36px] bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer">
                <span className="text-slate-500">{getCategoryIcon(cat.name)}</span>
                <span>{cat.name}</span>
                <span className="bg-slate-200 text-slate-600 px-1.5 py-0.5 rounded text-[10px]">{cat.count}</span>
              </button>
            ))}
          </div>

          {/* Right Arrow Button */}
          {canScrollRight && (
            <div className="absolute right-1 sm:right-3 top-1/2 -translate-y-1/2 z-20 flex items-center pl-3 bg-gradient-to-l from-white via-white/95 to-transparent h-full">
              <button
                type="button"
                onClick={() => handleScrollCategory('right')}
                className="w-8 h-8 rounded-full bg-white border border-slate-200 shadow-md flex items-center justify-center text-slate-700 hover:text-blue-600 hover:border-blue-300 transition-all active:scale-95 cursor-pointer"
                title="Scroll Right"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="relative w-full overflow-hidden">
        <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 sm:py-14 flex flex-col gap-10 sm:gap-16 relative z-10">

          {/* ── OPTION 1: COMPACT WORKROOM BANNER STRIP ───────────────── */}
          {session?.user && activeOrders && activeOrders.length > 0 && (() => {
            const primaryActiveOrder = activeOrders[0];
            const remainingCount = activeOrders.length - 1;
            const progress = primaryActiveOrder.milestones?.length
              ? Math.round((primaryActiveOrder.milestones.filter((m: any) => m.status === 'completed' || m.status === 'released').length / primaryActiveOrder.milestones.length) * 100)
              : 0;

            const formatDueDays = (deadline: string) => {
              if (!deadline) return 'Flexible';
              const diffDays = Math.ceil((new Date(deadline).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
              if (diffDays < 0) return 'Past due';
              if (diffDays === 0) return 'Due today';
              if (diffDays === 1) return 'Due tomorrow';
              return `Due in ${diffDays}d`;
            };

            return (
              <div className="relative w-full rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-3 sm:p-4 shadow-2xs -mb-2">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 sm:gap-4">

                  {/* Left: Icon, Active Tag, Client & Project Title */}
                  <div className="flex items-center gap-3 sm:gap-3.5 min-w-0 flex-1">
                    <div className="w-9 h-9 rounded-xl bg-blue-600/10 dark:bg-blue-500/20 border border-blue-500/20 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                      <Briefcase className="w-4.5 h-4.5" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                          Active Workroom
                        </span>
                        <span className="text-slate-300 dark:text-zinc-700 font-bold">·</span>
                        <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-zinc-400 font-medium">
                          {primaryActiveOrder.client?.avatar ? (
                            <img src={primaryActiveOrder.client.avatar} alt="client" className="w-4 h-4 rounded-full object-cover shrink-0" />
                          ) : (
                            <div className="w-4 h-4 rounded-full bg-slate-200 dark:bg-zinc-700 flex items-center justify-center text-[9px] font-bold text-slate-700 dark:text-zinc-200 shrink-0">
                              {primaryActiveOrder.client?.firstName?.[0] || 'C'}
                            </div>
                          )}
                          <span>{primaryActiveOrder.client?.firstName} {primaryActiveOrder.client?.lastName}</span>
                        </div>
                      </div>

                      <h3
                        onClick={() => router.push(`/workroom/${primaryActiveOrder._id}`)}
                        className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-zinc-50 truncate hover:text-blue-600 transition-colors cursor-pointer"
                      >
                        {primaryActiveOrder.projectTitle}
                      </h3>
                    </div>
                  </div>

                  {/* Right / Center: Progress, Due Date, and Actions */}
                  <div className="flex flex-wrap items-center gap-3 sm:gap-4 shrink-0 justify-between lg:justify-end">
                    {/* Progress Bar & Label */}
                    <div className="flex items-center gap-2.5 min-w-[130px]">
                      <div className="w-20 sm:w-24 h-2 bg-slate-200/80 dark:bg-zinc-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-600 rounded-full transition-all duration-500"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                      <span className="text-xs font-bold text-slate-700 dark:text-zinc-300 font-mono tabular-nums">
                        {progress}%
                      </span>
                    </div>

                    {/* Due Date Badge */}
                    {primaryActiveOrder.deadline && (
                      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/80 dark:bg-zinc-900/80 border border-slate-200/60 dark:border-zinc-800 text-xs font-bold text-slate-700 dark:text-zinc-300 font-mono tabular-nums shadow-2xs">
                        <Calendar className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                        <span>{formatDueDays(primaryActiveOrder.deadline)}</span>
                      </div>
                    )}

                    {/* Enter Workroom CTA */}
                    <Button
                      type="button"
                      onClick={() => router.push(`/workroom/${primaryActiveOrder._id}`)}
                      className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 shadow-xs cursor-pointer h-9 shrink-0"
                    >
                      Enter Workroom <ArrowUpRight className="w-4 h-4" />
                    </Button>

                    {/* More orders link */}
                    {remainingCount > 0 && (
                      <Link
                        href="/seller/orders"
                        className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-0.5 whitespace-nowrap"
                      >
                        +{remainingCount} more <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* ── UNIFIED SMART TABBED FEED SECTION ─────────────────────── */}
          <section ref={projectListRef}>
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-3 sm:gap-0 mb-6">
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="text-heading-h4 font-extrabold text-slate-900 dark:text-zinc-50 tracking-tight">Explore Opportunities</h2>
                </div>
                <p className="text-body-sm text-slate-500 font-medium mt-1">
                  {activeFeedTab === 'best_matches' && 'Projects tailored to your skills, past projects, and domain expertise.'}
                  {activeFeedTab === 'high_budget' && 'Top tier opportunities with highest client budgets and payout potential.'}
                  {activeFeedTab === 'urgent' && 'Time-sensitive projects requiring fast turnaround and expedited delivery.'}
                  {activeFeedTab === 'fewest_bids' && 'Fresh postings with minimal competition where your bid stands out.'}
                  {activeFeedTab === 'recent' && 'The latest verified project listings posted by active clients.'}
                </p>
              </div>

              {/* View all in Search button */}
              <button
                type="button"
                onClick={() => router.push('/seller/marketplace/search')}
                className="text-xs text-blue-600 font-bold hover:underline flex items-center gap-1 self-start sm:self-auto shrink-0 py-1 sm:py-0 cursor-pointer"
              >
                Advanced Search <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Interactive Tab Controls */}
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 dark:border-zinc-800 pb-3 mb-6 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <div className="flex items-center gap-2 shrink-0">
                {[
                  { id: 'best_matches' as FeedTab, label: 'Best Matches', icon: <WandSparkles className="w-3.5 h-3.5" /> },
                  { id: 'high_budget' as FeedTab, label: 'High Budget', icon: <IndianRupee className="w-3.5 h-3.5" /> },
                  { id: 'urgent' as FeedTab, label: 'Urgent (< 7d)', icon: <Timer className="w-3.5 h-3.5" /> },
                  { id: 'fewest_bids' as FeedTab, label: 'Fewest Bids', icon: <Users className="w-3.5 h-3.5" /> },
                  { id: 'recent' as FeedTab, label: 'Recently Added', icon: <Clock className="w-3.5 h-3.5" /> }
                ].map((tab) => {
                  const isActive = activeFeedTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setActiveFeedTab(tab.id);
                        setFeedPage(0);
                      }}
                      className={`h-9 px-4 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${isActive
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800'
                        }`}
                    >
                      {tab.icon}
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Pagination Controls on Top Right of Feed */}
              {tabFilteredProjects.length > FEED_PER_PAGE && (
                <div className="hidden sm:flex items-center gap-2 shrink-0 pl-2">
                  <button
                    onClick={() => {
                      setFeedDirection(-1);
                      setFeedPage(prev => Math.max(0, prev - 1));
                    }}
                    disabled={feedPage === 0}
                    className={`p-1.5 rounded-full border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 transition-all ${feedPage === 0
                      ? 'opacity-30 cursor-not-allowed'
                      : 'hover:bg-slate-50 dark:hover:bg-zinc-800 hover:text-slate-900 dark:hover:text-zinc-100 active:scale-95 cursor-pointer shadow-xs'
                      }`}
                    aria-label="Previous feed page"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>

                  <div className="flex items-center gap-1.5">
                    {Array.from({ length: totalFeedPages }).map((_, idx) => (
                      <button
                        key={idx}
                        onClick={() => {
                          setFeedDirection(idx > feedPage ? 1 : -1);
                          setFeedPage(idx);
                        }}
                        className={`transition-all duration-300 rounded-full cursor-pointer ${idx === feedPage
                          ? 'w-5 h-2 bg-blue-600'
                          : 'w-2 h-2 bg-slate-300 dark:bg-zinc-700 hover:bg-slate-400'
                          }`}
                        aria-label={`Go to feed page ${idx + 1}`}
                      />
                    ))}
                  </div>

                  <button
                    onClick={() => {
                      setFeedDirection(1);
                      setFeedPage(prev => Math.min(totalFeedPages - 1, prev + 1));
                    }}
                    disabled={feedPage >= totalFeedPages - 1}
                    className={`p-1.5 rounded-full border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 transition-all ${feedPage >= totalFeedPages - 1
                      ? 'opacity-30 cursor-not-allowed'
                      : 'hover:bg-slate-50 dark:hover:bg-zinc-800 hover:text-slate-900 dark:hover:text-zinc-100 active:scale-95 cursor-pointer shadow-xs'
                      }`}
                    aria-label="Next feed page"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            {/* Project Cards Grid */}
            {loadingProjects ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="bg-white border border-slate-200 rounded-2xl p-6 animate-pulse flex flex-col h-[280px]">
                    <div className="flex justify-between mb-4">
                      <div className="w-3/4 h-5 bg-slate-200 rounded"></div>
                      <div className="w-6 h-6 bg-slate-200 rounded"></div>
                    </div>
                    <div className="w-full h-4 bg-slate-100 rounded mb-2"></div>
                    <div className="w-4/5 h-4 bg-slate-100 rounded mb-5"></div>
                    <div className="flex gap-2 mb-6">
                      <div className="w-16 h-6 bg-slate-100 rounded-md"></div>
                      <div className="w-20 h-6 bg-slate-100 rounded-md"></div>
                    </div>
                    <div className="mt-auto flex justify-between items-center pt-4 border-t border-slate-100">
                      <div className="w-24 h-5 bg-slate-200 rounded"></div>
                      <div className="w-20 h-8 bg-slate-200 rounded-lg"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : currentFeedProjects.length === 0 ? (
              <div className="py-12 bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl">
                <EmptyState
                  icon={Briefcase}
                  title="No Projects in this Feed"
                  description="Try selecting another tab or browse all projects using search."
                  action={
                    <Button
                      onClick={() => router.push('/seller/marketplace/search')}
                      className="mt-4 bg-blue-600 hover:bg-blue-700 text-white font-bold px-5 py-2.5 rounded-xl text-xs"
                    >
                      Open Search & Filter
                    </Button>
                  }
                />
              </div>
            ) : (
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={`${activeFeedTab}-${feedPage}`}
                  initial={{ opacity: 0, x: feedDirection > 0 ? 25 : -25 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: feedDirection > 0 ? -25 : 25 }}
                  transition={{ duration: 0.25, ease: [0.25, 0.1, 0.25, 1.0] }}
                  className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5"
                >
                  {currentFeedProjects.map((job: any, i: number) => {
                    const bidsCount = job.proposalsCount ?? job.proposals?.length ?? 0;
                    const isHighBudget = Number(job.budgetMin || 0) >= 15000;

                    return (
                      <motion.div
                        key={job._id || i}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.2, delay: i * 0.03 }}
                        className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl p-5 sm:p-6 shadow-xs hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 flex flex-col justify-between group"
                      >
                        <div>
                          {/* ── 1. Top Header Row: Client Info (Avatar + Name + Rating) & Right Badge/Bookmark ── */}
                          <div className="flex items-center justify-between mb-3.5 gap-3">
                            {/* Left: Client Profile Header */}
                            <div
                              onClick={(e) => {
                                e.stopPropagation();
                                const clientId = job.clientId?._id || job.clientId?.id || job.clientId;
                                if (clientId) router.push(`/profile/client/${clientId}`);
                              }}
                              className="flex items-center gap-2.5 cursor-pointer group/client min-w-0"
                            >
                              <UserAvatar
                                src={job.clientId?.avatar}
                                name={job.clientId?.firstName ? `${job.clientId.firstName} ${job.clientId.lastName || ''}`.trim() : 'Client'}
                                size="sm"
                                shape="circle"
                                className="w-9 h-9 border border-slate-100 dark:border-zinc-800 shadow-2xs shrink-0"
                              />

                              <div className="flex flex-col min-w-0">
                                <span className="text-sm font-semibold text-slate-900 dark:text-zinc-100 truncate group-hover/client:text-blue-600 transition-colors">
                                  {job.clientId?.firstName ? `${job.clientId.firstName} ${job.clientId.lastName || ''}`.trim() : 'Client Profile'}
                                </span>
                                {(job.clientId?.rating || job.rating) ? (
                                  <div className="flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-zinc-400">
                                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0" />
                                    <span>{Number(job.clientId?.rating || job.rating).toFixed(1)}</span>
                                    <span className="text-slate-400 font-normal">({job.clientId?.totalReviews || job.clientId?.reviewCount || 0} reviews)</span>
                                  </div>
                                ) : (
                                  <div className="flex items-center gap-1 text-xs font-medium text-slate-400">
                                    <Star className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                                    <span>New Client</span>
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Right: Highlight Badge (Featured, Top Match, Hot) + Bookmark */}
                            <div className="flex items-center gap-2 shrink-0">
                              {isHighBudget ? (
                                <span className="bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 font-bold px-3 py-1 rounded-full text-xs shrink-0 border border-indigo-100 dark:border-indigo-900/40">
                                  Featured
                                </span>
                              ) : activeFeedTab === 'best_matches' || i % 3 === 0 ? (
                                <span className="bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-300 font-bold px-3 py-1 rounded-full text-xs shrink-0 border border-blue-100 dark:border-blue-900/40">
                                  Top Match
                                </span>
                              ) : (
                                <span className="bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-300 font-bold px-3 py-1 rounded-full text-xs shrink-0 border border-amber-100 dark:border-amber-900/40">
                                  Hot
                                </span>
                              )}

                              <button
                                onClick={() => toggleSave(job._id)}
                                className={`p-1.5 rounded-lg transition-colors cursor-pointer shrink-0 ${savedProjects.has(job._id)
                                  ? 'text-blue-600 bg-blue-50 dark:bg-blue-950/40'
                                  : 'text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200'
                                  }`}
                                title={savedProjects.has(job._id) ? 'Saved' : 'Bookmark'}
                              >
                                <Bookmark className={`w-4 h-4 ${savedProjects.has(job._id) ? 'fill-blue-600' : ''}`} />
                              </button>
                            </div>
                          </div>

                          {/* ── 2. Compact 2-Line Project Title Container ── */}
                          <div className="h-[2.6rem] sm:h-[2.75rem] mb-1.5 flex items-start overflow-hidden">
                            <h3
                              onClick={() => router.push(`/seller/project/${job._id}`)}
                              className="text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-50 leading-snug line-clamp-2 break-words group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors cursor-pointer"
                            >
                              {job.title}
                            </h3>
                          </div>

                          {/* ── 3. Compact 2-Line Description Copy Container ── */}
                          <div className="h-[2.25rem] mb-3 flex items-start overflow-hidden">
                            <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400 leading-snug line-clamp-2 break-words font-medium">
                              {stripHtmlTags(job.description)}
                            </p>
                          </div>

                          {/* ── 4. Fixed Height Skills Pill Tags ── */}
                          <div className="h-7 mb-4 flex items-center gap-1.5 sm:gap-2 overflow-hidden">
                            {job.skillsRequired?.slice(0, 4).map((t: string) => (
                              <span
                                key={t}
                                className="bg-[#F5F5F7] dark:bg-zinc-800 text-[#555555] dark:text-zinc-300 px-3.5 py-1 rounded-full text-xs font-medium shrink-0"
                              >
                                {t}
                              </span>
                            ))}
                          </div>

                          {/* ── 5. Metadata 2x2 Grid / Key Stats Section (Tighter Spacing) ── */}
                          <div className="grid grid-cols-2 gap-y-2 gap-x-4 mb-3 text-sm font-semibold text-slate-700 dark:text-zinc-300">
                            {/* Price Range */}
                            <div className="flex items-center gap-1 text-emerald-600 font-extrabold text-base sm:text-lg">
                              <span className="text-emerald-600 font-bold font-mono">₹</span>
                              <span className="text-slate-900 dark:text-zinc-50 font-mono tabular-nums">
                                {Number(job.budgetMin || 0).toLocaleString('en-IN')}
                                {job.budgetMax ? ` – ₹${Number(job.budgetMax).toLocaleString('en-IN')}` : ''}
                              </span>
                            </div>

                            {/* Duration */}
                            <div className="flex items-center gap-1.5 text-slate-600 dark:text-zinc-400 text-xs sm:text-sm font-medium">
                              <Clock className="w-4 h-4 text-indigo-500 shrink-0" />
                              <span>{job.durationDays ? `${job.durationDays} days` : '4–6 weeks'}</span>
                            </div>

                            {/* Experience Level */}
                            <div className="flex items-center gap-1.5 text-slate-600 dark:text-zinc-400 text-xs sm:text-sm font-medium">
                              <Zap className="w-4 h-4 text-amber-500 shrink-0" />
                              <span>{job.experienceLevel || 'Expert'}</span>
                            </div>

                            {/* Proposals Count */}
                            <div className="flex items-center gap-1.5 text-slate-600 dark:text-zinc-400 text-xs sm:text-sm font-medium">
                              <Users className="w-4 h-4 text-slate-400 shrink-0" />
                              <span>{bidsCount === 0 ? 'No proposals' : bidsCount === 1 ? '1 proposal' : `${bidsCount} proposals`}</span>
                            </div>
                          </div>
                        </div>

                        {/* ── 6. Bottom Footer Row (Posted Time + Solid Apply Now Button) ── */}
                        <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-zinc-800/80 mt-1">
                          <span className="text-xs font-medium text-slate-400 dark:text-zinc-500">
                            {formatPostedTime(job.createdAt)}
                          </span>

                          {appliedProjectIds.has(String(job._id)) ? (
                            <Button
                              type="button"
                              onClick={() => router.push(`/seller/project/${job._id}`)}
                              className="h-10 px-5 text-xs sm:text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl flex items-center gap-1.5 transition-all shrink-0 cursor-pointer shadow-md shadow-emerald-500/20"
                            >
                              Submitted <CheckCircle2 className="w-4 h-4 text-white" />
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              onClick={() => router.push(`/seller/project/${job._id}`)}
                              className="h-10 px-5 text-xs sm:text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl flex items-center gap-1.5 transition-all shrink-0 cursor-pointer shadow-md shadow-blue-500/20 active:scale-95"
                            >
                              Apply Now <ArrowUpRight className="w-4 h-4 text-white" />
                            </Button>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </motion.div>
              </AnimatePresence>
            )}

            {/* Bottom Mobile Pagination / View All */}
            {tabFilteredProjects.length > FEED_PER_PAGE && (
              <div className="flex sm:hidden items-center justify-between gap-3 pt-6 border-t border-slate-100 dark:border-zinc-800 mt-6">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setFeedDirection(-1);
                    setFeedPage(prev => Math.max(0, prev - 1));
                  }}
                  disabled={feedPage === 0}
                  className="text-xs font-bold"
                >
                  Previous
                </Button>
                <span className="text-xs text-slate-500 font-mono">
                  Page {feedPage + 1} of {totalFeedPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setFeedDirection(1);
                    setFeedPage(prev => Math.min(totalFeedPages - 1, prev + 1));
                  }}
                  disabled={feedPage >= totalFeedPages - 1}
                  className="text-xs font-bold"
                >
                  Next
                </Button>
              </div>
            )}
          </section>

          {/* Section 6: Recommended Clients */}
          <section className="mt-12">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-2 sm:gap-0 mb-5 sm:mb-6">
              <div>
                <h2 className="text-heading-h4 font-extrabold text-slate-900 dark:text-zinc-50 tracking-tight">Recommended Clients</h2>
                <p className="text-body-sm text-slate-500 font-medium mt-1">Verified companies frequently hiring top freelancers</p>
              </div>
            </div>

            {loadingClients ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                {[1, 2, 3, 4].map(i => (
                  <div key={i} className="bg-white border border-slate-200 rounded-2xl p-6 animate-pulse flex flex-col items-center h-[260px]">
                    <div className="w-14 h-14 bg-slate-200 rounded-full mb-3"></div>
                    <div className="w-32 h-5 bg-slate-200 rounded mb-2"></div>
                    <div className="w-20 h-3 bg-slate-100 rounded mb-1"></div>
                    <div className="w-16 h-3 bg-slate-100 rounded mb-4"></div>
                    <div className="w-3/4 h-3 bg-slate-100 rounded mb-auto"></div>
                    <div className="w-full h-10 bg-slate-100 rounded-xl mt-4"></div>
                  </div>
                ))}
              </div>
            ) : recommendedClients?.length === 0 ? (
              <div className="py-8 bg-white border border-slate-200/80 rounded-2xl">
                <EmptyState
                  icon={Briefcase}
                  title="No Recommended Clients"
                  description="No recommended client profiles at the moment."
                />
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
                {recommendedClients?.map((client: any, i: number) => (
                  <div key={i} className="bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-6 shadow-xs hover:shadow-md transition-all duration-300 flex flex-col items-center text-center min-w-0">
                    <div className="relative mb-3.5 shrink-0">
                      {client.avatar ? (
                        <img src={client.avatar} className="w-16 h-16 rounded-full shadow-xs object-cover" alt="avatar" />
                      ) : (
                        <div className="w-16 h-16 rounded-full shadow-xs bg-slate-100 flex items-center justify-center text-body-lg font-bold text-slate-700">{client.name[0]}</div>
                      )}
                      <div className="absolute -bottom-0.5 -right-0.5 bg-white rounded-full p-[1.5px]"><CheckCircle2 className="w-4 h-4 text-blue-500 fill-blue-500" /></div>
                    </div>
                    <h3 className="text-heading-h6 font-bold text-slate-900 mb-1 break-words px-2">{client.name}</h3>
                    <div className="text-body-sm text-slate-500 mb-1 break-words font-medium">{client.type}</div>
                    <div className="text-body-sm text-slate-400 flex items-center justify-center gap-1 mb-4 font-medium"><MapPin className="w-3.5 h-3.5 shrink-0 text-slate-400" /> {client.location}</div>

                    <div className="flex items-center justify-center gap-2 text-body-sm font-semibold text-slate-700 mb-5 w-full font-mono tabular-nums">
                      <div className="flex items-center gap-1"><Star className="w-4 h-4 fill-amber-400 text-amber-400" /> {client.rating} <span className="text-slate-400 font-normal">({client.reviews})</span></div>
                      <span className="text-slate-300">•</span>
                      <div className="flex items-center gap-1 text-slate-500 font-medium"><Briefcase className="w-4 h-4 text-slate-400" /> {client.active} active</div>
                    </div>

                    <div className="w-full mt-auto flex flex-col gap-3 pt-3 border-t border-slate-100">
                      <div className="text-body-sm text-slate-500 font-medium">Total spent: <span className="text-body-reg font-bold text-slate-900 font-mono tabular-nums">{client.spent}</span></div>
                      <Button type="button" variant="outline" size="sm" onClick={() => router.push(`/profile/client/${client.id}?view=client`)} className="w-full text-blue-600 border-blue-200 bg-white hover:bg-blue-50/70 font-bold h-9.5 text-body-sm rounded-xl transition-all cursor-pointer">View Profile</Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Section 7: Popular Skills */}
          <section>
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-2 sm:gap-0 mb-5 sm:mb-6">
              <div>
                <h2 className="text-heading-h4 font-extrabold text-slate-900 dark:text-zinc-50 tracking-tight">Popular Skills in Demand</h2>
                <p className="text-body-sm text-slate-500 font-medium mt-1">Explore projects by skills clients need most</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 sm:gap-3">
              {loadingAggregations ? (
                Array.from({ length: 8 }).map((_, i) => <div key={i} className="w-28 h-9 bg-slate-100 dark:bg-zinc-800 rounded-full animate-pulse"></div>)
              ) : popularSkills.length === 0 ? (
                <div className="text-xs text-slate-500 font-medium">No skills data available yet.</div>
              ) : popularSkills.map((skill: any) => (
                <button
                  key={skill.name}
                  onClick={() => router.push(`/seller/marketplace/search?q=${encodeURIComponent(skill.name)}`)}
                  className="bg-[#F1F3F5] dark:bg-zinc-800/90 hover:bg-[#E2E5E9] dark:hover:bg-zinc-700 px-4 py-2 rounded-full transition-all cursor-pointer inline-flex items-center justify-center border-0"
                >
                  <span className="text-xs sm:text-[13px] font-medium text-slate-700 dark:text-zinc-200">{skill.name}</span>
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Section 8: Full-width Two-Column CTA Section (Matching App Theme) */}
      <section className="w-full bg-gradient-to-r from-[#EEF2FC] via-[#F1F5FC] to-[#F4F7FB] dark:from-zinc-900 dark:via-zinc-900/90 dark:to-zinc-950 border-y border-slate-200/80 dark:border-zinc-800 relative overflow-hidden py-14 sm:py-16 lg:py-20">
        {/* Soft Ambient Theme Glows */}
        <div className="absolute top-0 right-1/4 w-[350px] sm:w-[500px] h-[350px] sm:h-[500px] bg-blue-500/10 dark:bg-blue-500/15 rounded-full blur-[90px] sm:blur-[120px] pointer-events-none -translate-y-1/2" />
        <div className="absolute bottom-0 left-1/4 w-[300px] sm:w-[450px] h-[300px] sm:h-[450px] bg-indigo-500/10 dark:bg-indigo-500/15 rounded-full blur-[80px] sm:blur-[110px] pointer-events-none translate-y-1/3" />

        <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 xl:gap-10 items-center">

            {/* Left Column: Headline, Copy, Checklist & Action Buttons (6 cols) */}
            <div className="lg:col-span-6 xl:col-span-6 flex flex-col text-left">
              <h2 className="text-2xl sm:text-3xl lg:text-[36px] font-extrabold text-slate-900 dark:text-zinc-50 leading-tight mb-3.5 tracking-tight">
                Don&apos;t just bid on projects. <br className="hidden sm:inline" />
                <span className="text-blue-600 dark:text-blue-400">Let clients hire you directly.</span>
              </h2>
              <p className="text-slate-600 dark:text-zinc-400 text-sm sm:text-base leading-relaxed mb-6 font-medium max-w-xl">
                Publish packaged gigs with your own scope, timeline, and fixed prices. Spend less time sending proposals and let interested clients book your services right away.
              </p>

              <ul className="flex flex-col gap-2.5 text-xs sm:text-sm font-semibold text-slate-700 dark:text-zinc-300 mb-8">
                <li className="flex items-center gap-2.5">
                  <div className="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </div>
                  <span>Set your own rates & turnaround timelines</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <div className="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </div>
                  <span>Protected milestone & escrow payments</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <div className="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </div>
                  <span>Direct bookings without bidding wars</span>
                </li>
              </ul>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => router.push('/seller/create-gig')}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-7 py-3.5 rounded-xl text-sm flex items-center justify-center gap-2 transition-all shadow-md shadow-blue-500/20 hover:shadow-lg hover:shadow-blue-500/30 cursor-pointer min-h-[44px]"
                >
                  Create a Gig <ArrowUpRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => router.push('/seller/marketplace/search')}
                  className="bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-200 border border-slate-200 dark:border-zinc-800 font-bold px-6 py-3.5 rounded-xl text-sm transition-all flex items-center justify-center cursor-pointer min-h-[44px] shadow-2xs"
                >
                  Browse Open Projects
                </button>
              </div>
            </div>

            {/* Right Column: Tilted Fan Stack (Using Exact My Gigs Page Card Design) */}
            <div className="lg:col-span-6 xl:col-span-6 relative w-full flex justify-center lg:justify-end py-6 group">
              {/* Centered Tilted Deck Canvas */}
              <div className="relative w-full max-w-[440px] sm:max-w-[500px] h-[390px] sm:h-[420px] flex items-center justify-center">

                {/* ── CARD 1: Back-Left Layer (-18° tilt, widely spread left) ── */}
                <div className="absolute inset-x-0 mx-auto w-[240px] sm:w-[265px] -rotate-[18deg] -translate-x-14 sm:-translate-x-22 -translate-y-6 sm:-translate-y-8 scale-[0.93] opacity-90 hover:opacity-100 flex flex-col bg-white dark:bg-zinc-900 rounded-2xl overflow-hidden border border-slate-200/90 dark:border-zinc-800 shadow-xl transition-all duration-300 hover:rotate-0 hover:scale-105 hover:z-50 hover:-translate-y-2 cursor-pointer z-10">
                  <div className="h-[130px] sm:h-[140px] relative overflow-hidden bg-slate-100 dark:bg-zinc-800">
                    <img
                      src="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=500&auto=format&fit=crop&q=80"
                      alt="AI Development"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute bottom-2.5 left-2.5">
                      <span className="px-2 py-0.5 bg-slate-900/80 backdrop-blur-md text-white text-[9.5px] font-extrabold rounded-md uppercase tracking-wider">AI Services</span>
                    </div>
                    <div className="absolute top-2.5 right-2.5">
                      <div className="w-7 h-7 rounded-full bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md shadow-xs text-slate-700 dark:text-zinc-200 flex items-center justify-center">
                        <MoreHorizontal size={14} />
                      </div>
                    </div>
                  </div>
                  <div className="p-3.5 flex flex-col justify-between flex-1 gap-2.5 text-left">
                    <h3 className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-zinc-100 line-clamp-2 leading-snug">
                      I will build custom AI agents & LLM integrations
                    </h3>
                    <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-zinc-800">
                      <div className="flex items-center justify-between text-[10.5px] font-medium text-slate-500 dark:text-zinc-400">
                        <span className="flex items-center gap-1"><Clock size={11} className="text-slate-400" /> 5 Days Delivery</span>
                        <span className="font-mono text-slate-400">#89241</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[9.5px] font-bold text-slate-400 uppercase tracking-wider">Starting at</span>
                        <div className="text-sm font-extrabold text-slate-900 dark:text-zinc-50 font-mono">₹22,000</div>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                        <span className="h-7 px-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 font-bold rounded-lg text-[10px] flex items-center justify-center gap-1"><Edit3 size={11} /> Edit</span>
                        <span className="h-7 px-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 font-bold rounded-lg text-[10px] flex items-center justify-center gap-1"><Eye size={11} /> Preview</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* ── CARD 2: Middle-Left Layer (-9° tilt, spread mid-left) ── */}
                <div className="absolute inset-x-0 mx-auto w-[240px] sm:w-[265px] -rotate-[9deg] -translate-x-7 sm:-translate-x-11 -translate-y-2 scale-[0.96] opacity-95 hover:opacity-100 flex flex-col bg-white dark:bg-zinc-900 rounded-2xl overflow-hidden border border-slate-200/90 dark:border-zinc-800 shadow-xl transition-all duration-300 hover:rotate-0 hover:scale-105 hover:z-50 hover:-translate-y-2 cursor-pointer z-20">
                  <div className="h-[130px] sm:h-[140px] relative overflow-hidden bg-slate-100 dark:bg-zinc-800">
                    <img
                      src="https://images.unsplash.com/photo-1626785774573-4b799315345d?w=500&auto=format&fit=crop&q=80"
                      alt="Brand Identity"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute bottom-2.5 left-2.5">
                      <span className="px-2 py-0.5 bg-slate-900/80 backdrop-blur-md text-white text-[9.5px] font-extrabold rounded-md uppercase tracking-wider">Brand Lab</span>
                    </div>
                    <div className="absolute top-2.5 right-2.5">
                      <div className="w-7 h-7 rounded-full bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md shadow-xs text-slate-700 dark:text-zinc-200 flex items-center justify-center">
                        <MoreHorizontal size={14} />
                      </div>
                    </div>
                  </div>
                  <div className="p-3.5 flex flex-col justify-between flex-1 gap-2.5 text-left">
                    <h3 className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-zinc-100 line-clamp-2 leading-snug">
                      I will design premium brand identity & logo suite
                    </h3>
                    <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-zinc-800">
                      <div className="flex items-center justify-between text-[10.5px] font-medium text-slate-500 dark:text-zinc-400">
                        <span className="flex items-center gap-1"><Clock size={11} className="text-slate-400" /> 3 Days Delivery</span>
                        <span className="font-mono text-slate-400">#48192</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[9.5px] font-bold text-slate-400 uppercase tracking-wider">Starting at</span>
                        <div className="text-sm font-extrabold text-slate-900 dark:text-zinc-50 font-mono">₹6,000</div>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                        <span className="h-7 px-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 font-bold rounded-lg text-[10px] flex items-center justify-center gap-1"><Edit3 size={11} /> Edit</span>
                        <span className="h-7 px-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 font-bold rounded-lg text-[10px] flex items-center justify-center gap-1"><Eye size={11} /> Preview</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* ── CARD 3: Back-Right Layer (+14° tilt, widely spread right) ── */}
                <div className="absolute inset-x-0 mx-auto w-[240px] sm:w-[265px] rotate-[14deg] translate-x-12 sm:translate-x-20 -translate-y-4 sm:-translate-y-6 scale-[0.95] opacity-95 hover:opacity-100 flex flex-col bg-white dark:bg-zinc-900 rounded-2xl overflow-hidden border border-slate-200/90 dark:border-zinc-800 shadow-2xl transition-all duration-300 hover:rotate-0 hover:scale-105 hover:z-50 hover:-translate-y-2 cursor-pointer z-30">
                  <div className="h-[130px] sm:h-[140px] relative overflow-hidden bg-slate-100 dark:bg-zinc-800">
                    <img
                      src="https://images.unsplash.com/photo-1581291518857-4e27b48ff24e?w=500&auto=format&fit=crop&q=80"
                      alt="Mobile UI/UX"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute bottom-2.5 left-2.5">
                      <span className="px-2 py-0.5 bg-slate-900/80 backdrop-blur-md text-white text-[9.5px] font-extrabold rounded-md uppercase tracking-wider">Mobile UI/UX</span>
                    </div>
                    <div className="absolute top-2.5 right-2.5">
                      <div className="w-7 h-7 rounded-full bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md shadow-xs text-slate-700 dark:text-zinc-200 flex items-center justify-center">
                        <MoreHorizontal size={14} />
                      </div>
                    </div>
                  </div>
                  <div className="p-3.5 flex flex-col justify-between flex-1 gap-2.5 text-left">
                    <h3 className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-zinc-100 line-clamp-2 leading-snug">
                      I will design modern mobile app UI/UX in Figma
                    </h3>
                    <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-zinc-800">
                      <div className="flex items-center justify-between text-[10.5px] font-medium text-slate-500 dark:text-zinc-400">
                        <span className="flex items-center gap-1"><Clock size={11} className="text-slate-400" /> 2 Days Delivery</span>
                        <span className="font-mono text-slate-400">#39104</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[9.5px] font-bold text-slate-400 uppercase tracking-wider">Starting at</span>
                        <div className="text-sm font-extrabold text-slate-900 dark:text-zinc-50 font-mono">₹8,500</div>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                        <span className="h-7 px-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 font-bold rounded-lg text-[10px] flex items-center justify-center gap-1"><Edit3 size={11} /> Edit</span>
                        <span className="h-7 px-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 font-bold rounded-lg text-[10px] flex items-center justify-center gap-1"><Eye size={11} /> Preview</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* ── CARD 4: Top Foreground Layer (Centered, z-40) ── */}
                <div className="absolute inset-x-0 mx-auto w-[245px] sm:w-[275px] rotate-[0deg] translate-x-0 translate-y-3.5 sm:translate-y-5 scale-100 flex flex-col bg-white dark:bg-zinc-900 rounded-2xl overflow-hidden border border-slate-200/90 dark:border-zinc-800 shadow-2xl shadow-slate-300/80 dark:shadow-black/80 transition-all duration-300 hover:rotate-0 hover:scale-105 hover:z-50 hover:-translate-y-1 cursor-pointer z-40">
                  <div className="h-[135px] sm:h-[145px] relative overflow-hidden bg-slate-100 dark:bg-zinc-800">
                    <img
                      src="https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=500&auto=format&fit=crop&q=80"
                      alt="Web Development"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute bottom-2.5 left-2.5">
                      <span className="px-2 py-0.5 bg-slate-900/80 backdrop-blur-md text-white text-[9.5px] font-extrabold rounded-md uppercase tracking-wider">Web Architecture</span>
                    </div>
                    <div className="absolute top-2.5 right-2.5">
                      <div className="w-7 h-7 rounded-full bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md shadow-xs text-slate-700 dark:text-zinc-200 flex items-center justify-center">
                        <MoreHorizontal size={14} />
                      </div>
                    </div>
                  </div>
                  <div className="p-3.5 flex flex-col justify-between flex-1 gap-2.5 text-left">
                    <h3 className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-zinc-100 line-clamp-2 leading-snug">
                      I will build full stack web application with React & Node.js
                    </h3>
                    <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-zinc-800">
                      <div className="flex items-center justify-between text-[10.5px] font-medium text-slate-500 dark:text-zinc-400">
                        <span className="flex items-center gap-1"><Clock size={11} className="text-slate-400" /> 3 Days Delivery</span>
                        <span className="font-mono text-slate-400">#74920</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[9.5px] font-bold text-slate-400 uppercase tracking-wider">Starting at</span>
                        <div className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-zinc-50 font-mono">₹15,000</div>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                        <span className="h-7.5 px-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 font-bold rounded-lg text-[10.5px] flex items-center justify-center gap-1"><Edit3 size={12} /> Edit</span>
                        <span className="h-7.5 px-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 font-bold rounded-lg text-[10.5px] flex items-center justify-center gap-1"><Eye size={12} /> Preview</span>
                      </div>
                    </div>
                  </div>
                </div>

              </div>
            </div>

          </div>
        </div>
      </section>

    </div>
  );
}

// Icon helpers
function MessageSquareIcon(props: any) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>
  );
}
function UsersIcon(props: any) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>
  );
}