'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSession } from 'next-auth/react';
import {
  Search,
  SlidersHorizontal,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  X,
  Clock,
  Briefcase,
  Bookmark,
  ArrowUpRight,
  ArrowUpDown,
  ShieldCheck,
  Star,
  Cpu,
  Layers,
  CheckCircle2,
  Info,
  RotateCcw,
  Code2,
  Palette,
  Megaphone,
  Video,
  FileText,
  Music,
  Database,
  Camera,
  IndianRupee,
  Users,
  Sparkles,
  GraduationCap
} from 'lucide-react';
import { freelanceApi } from '@/lib/freelance-api';
import { useMyProposals } from '@/hooks/freelance/useProposals';
import { getAvatarUrl } from '@/lib/utils';
import { toast } from 'sonner';
import { ProposalModal } from '@/app/seller/marketplace/components/ProposalModal';
import ProjectDetailsModal from '@/app/seller/marketplace/components/ProjectDetailsModal';
import { Skeleton } from '@/components/skeletons/Skeleton';
import { CATEGORIES as STANDARD_CATEGORIES } from '@/app/_shared/constants';

const CATEGORY_MAP: Record<string, string> = {
  'web development': 'Programming & Tech',
  'software development': 'Programming & Tech',
  'mobile app development': 'Programming & Tech',
  'full stack': 'Programming & Tech',
  'frontend': 'Programming & Tech',
  'backend': 'Programming & Tech',
  'devops': 'Programming & Tech',
  'logo design': 'Graphics & Design',
  'ui/ux design': 'Graphics & Design',
  'graphic design': 'Graphics & Design',
  'illustration': 'Graphics & Design',
  'content writing': 'Writing & Translation',
  'copywriting': 'Writing & Translation',
  'translation': 'Writing & Translation',
  'video editing': 'Video & Animation',
  'animation': 'Video & Animation',
  'seo': 'Digital Marketing',
  'social media marketing': 'Digital Marketing',
  'accounting': 'Finance',
  'data science': 'Data',
  'data analytics': 'Data',
  'machine learning': 'AI Services',
  'artificial intelligence': 'AI Services'
};

export function normalizeCategory(name: string): string {
  if (!name) return 'Other';
  const trimmed = name.trim();
  const lower = trimmed.toLowerCase();

  if (CATEGORY_MAP[lower]) return CATEGORY_MAP[lower];

  const standard = STANDARD_CATEGORIES.find(c => c.toLowerCase() === lower);
  if (standard) return standard;

  if (lower.includes('tech') || lower.includes('program') || lower.includes('code') || lower.includes('developer') || lower.includes('development')) {
    return 'Programming & Tech';
  }
  if (lower.includes('design') || lower.includes('graphic') || lower.includes('ui') || lower.includes('ux') || lower.includes('art')) {
    return 'Graphics & Design';
  }
  if (lower.includes('video') || lower.includes('anim')) {
    return 'Video & Animation';
  }
  if (lower.includes('writ') || lower.includes('translat') || lower.includes('content') || lower.includes('copy')) {
    return 'Writing & Translation';
  }
  if (lower.includes('market') || lower.includes('seo') || lower.includes('ad')) {
    return 'Digital Marketing';
  }
  if (lower.includes('music') || lower.includes('audio') || lower.includes('voice')) {
    return 'Music & Audio';
  }
  if (lower.includes('business') || lower.includes('consult')) {
    return 'Business';
  }
  if (lower.includes('finance') || lower.includes('account')) {
    return 'Finance';
  }
  if (lower.includes('ai') || lower.includes('ml') || lower.includes('gpt')) {
    return 'AI Services';
  }
  if (lower.includes('data')) {
    return 'Data';
  }
  if (lower.includes('tutor') || lower.includes('edu') || lower.includes('teach') || lower.includes('course')) {
    return 'Education & Tutoring';
  }

  return trimmed;
}

// Helper to map category names to matching Lucide icons
function getCategoryIcon(name: string) {
  const lower = name.toLowerCase();
  if (lower.includes("code") || lower.includes("program") || lower.includes("tech") || lower.includes("web")) return <Code2 size={13} className="shrink-0" />;
  if (lower.includes("design") || lower.includes("graphic")) return <Palette size={13} className="shrink-0" />;
  if (lower.includes("market")) return <Megaphone size={13} className="shrink-0" />;
  if (lower.includes("video") || lower.includes("anim")) return <Video size={13} className="shrink-0" />;
  if (lower.includes("write") || lower.includes("translat") || lower.includes("content")) return <FileText size={13} className="shrink-0" />;
  if (lower.includes("audio") || lower.includes("music")) return <Music size={13} className="shrink-0" />;
  if (lower.includes("business")) return <Briefcase size={13} className="shrink-0" />;
  if (lower.includes("finance") || lower.includes("account")) return <IndianRupee size={13} className="shrink-0" />;
  if (lower.includes("ai") || lower.includes("ml")) return <Cpu size={13} className="shrink-0" />;
  if (lower.includes("data")) return <Database size={13} className="shrink-0" />;
  if (lower.includes("photo")) return <Camera size={13} className="shrink-0" />;
  if (lower.includes("consult")) return <Users size={13} className="shrink-0" />;
  if (lower.includes("growth") || lower.includes("personal") || lower.includes("life")) return <Sparkles size={13} className="shrink-0" />;
  if (lower.includes("edu") || lower.includes("tutor") || lower.includes("learn")) return <GraduationCap size={13} className="shrink-0" />;
  return <Layers size={13} className="shrink-0" />;
}

// Helper to map category names to dynamic U-shaped top aura gradients
function getCategoryGradient(name: string | null) {
  if (!name) {
    return 'radial-gradient(ellipse 85% 70% at 50% 0%, rgba(99, 102, 241, 0.18) 0%, rgba(59, 130, 246, 0.10) 45%, rgba(147, 51, 234, 0.04) 75%, transparent 100%)';
  }
  const lower = name.toLowerCase();
  if (lower.includes('code') || lower.includes('program') || lower.includes('tech') || lower.includes('web')) {
    return 'radial-gradient(ellipse 85% 70% at 50% 0%, rgba(37, 99, 235, 0.22) 0%, rgba(79, 70, 229, 0.12) 45%, rgba(6, 182, 212, 0.05) 75%, transparent 100%)';
  }
  if (lower.includes('design') || lower.includes('graphic')) {
    return 'radial-gradient(ellipse 85% 70% at 50% 0%, rgba(217, 70, 239, 0.22) 0%, rgba(236, 72, 153, 0.12) 45%, rgba(168, 85, 247, 0.05) 75%, transparent 100%)';
  }
  if (lower.includes('market')) {
    return 'radial-gradient(ellipse 85% 70% at 50% 0%, rgba(249, 115, 22, 0.22) 0%, rgba(245, 158, 11, 0.12) 45%, rgba(244, 63, 94, 0.05) 75%, transparent 100%)';
  }
  if (lower.includes('video') || lower.includes('anim')) {
    return 'radial-gradient(ellipse 85% 70% at 50% 0%, rgba(139, 92, 246, 0.22) 0%, rgba(168, 85, 247, 0.12) 45%, rgba(192, 38, 211, 0.05) 75%, transparent 100%)';
  }
  if (lower.includes('write') || lower.includes('translat') || lower.includes('content')) {
    return 'radial-gradient(ellipse 85% 70% at 50% 0%, rgba(16, 185, 129, 0.22) 0%, rgba(20, 184, 166, 0.12) 45%, rgba(5, 150, 105, 0.05) 75%, transparent 100%)';
  }
  if (lower.includes('audio') || lower.includes('music')) {
    return 'radial-gradient(ellipse 85% 70% at 50% 0%, rgba(244, 63, 94, 0.22) 0%, rgba(217, 70, 239, 0.12) 45%, rgba(168, 85, 247, 0.05) 75%, transparent 100%)';
  }
  if (lower.includes('business')) {
    return 'radial-gradient(ellipse 85% 70% at 50% 0%, rgba(14, 165, 233, 0.22) 0%, rgba(59, 130, 246, 0.12) 45%, rgba(99, 102, 241, 0.05) 75%, transparent 100%)';
  }
  if (lower.includes('finance') || lower.includes('account')) {
    return 'radial-gradient(ellipse 85% 70% at 50% 0%, rgba(34, 197, 94, 0.22) 0%, rgba(16, 185, 129, 0.12) 45%, rgba(234, 179, 8, 0.05) 75%, transparent 100%)';
  }
  if (lower.includes('ai') || lower.includes('ml')) {
    return 'radial-gradient(ellipse 85% 70% at 50% 0%, rgba(6, 182, 212, 0.24) 0%, rgba(99, 102, 241, 0.14) 45%, rgba(147, 51, 234, 0.06) 75%, transparent 100%)';
  }
  if (lower.includes('data')) {
    return 'radial-gradient(ellipse 85% 70% at 50% 0%, rgba(99, 102, 241, 0.22) 0%, rgba(14, 165, 233, 0.12) 45%, rgba(59, 130, 246, 0.05) 75%, transparent 100%)';
  }
  if (lower.includes('photo')) {
    return 'radial-gradient(ellipse 85% 70% at 50% 0%, rgba(245, 158, 11, 0.22) 0%, rgba(251, 146, 60, 0.12) 45%, rgba(253, 224, 71, 0.05) 75%, transparent 100%)';
  }
  if (lower.includes('consult')) {
    return 'radial-gradient(ellipse 85% 70% at 50% 0%, rgba(59, 130, 246, 0.22) 0%, rgba(20, 184, 166, 0.12) 45%, rgba(6, 182, 212, 0.05) 75%, transparent 100%)';
  }
  if (lower.includes('growth') || lower.includes('personal') || lower.includes('life')) {
    return 'radial-gradient(ellipse 85% 70% at 50% 0%, rgba(168, 85, 247, 0.22) 0%, rgba(244, 114, 182, 0.12) 45%, rgba(251, 191, 36, 0.05) 75%, transparent 100%)';
  }
  if (lower.includes('edu') || lower.includes('tutor') || lower.includes('learn')) {
    return 'radial-gradient(ellipse 85% 70% at 50% 0%, rgba(79, 70, 229, 0.22) 0%, rgba(59, 130, 246, 0.12) 45%, rgba(6, 182, 212, 0.05) 75%, transparent 100%)';
  }
  return 'radial-gradient(ellipse 85% 70% at 50% 0%, rgba(99, 102, 241, 0.18) 0%, rgba(59, 130, 246, 0.10) 45%, transparent 100%)';
}

export default function MarketplaceSearchResultsView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { data: session } = useSession();

  // Query Params
  const queryParam = searchParams.get('q') || '';
  const categoryParam = searchParams.get('category') || '';
  const sortParam = searchParams.get('sort') || 'newest';

  const [searchQuery, setSearchQuery] = useState(queryParam);
  const [activeCategory, setActiveCategory] = useState<string | null>(categoryParam || null);
  const [activeSort, setActiveSort] = useState<string>(sortParam);
  const [isSortOpen, setIsSortOpen] = useState(false);
  const sortRef = useRef<HTMLDivElement>(null);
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

  // Modal State
  const [selectedProjectForDetails, setSelectedProjectForDetails] = useState<any | null>(null);
  const [isProposalModalOpen, setIsProposalModalOpen] = useState(false);
  const [projectToApply, setProjectToApply] = useState<any | null>(null);
  const [bidAmount, setBidAmount] = useState('');
  const [proposalText, setProposalText] = useState('');
  const [proposalDuration, setProposalDuration] = useState('');
  const [milestones, setMilestones] = useState<any[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  // Close sort dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (sortRef.current && !sortRef.current.contains(e.target as Node)) {
        setIsSortOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Synchronize state with URL search parameters
  useEffect(() => {
    setSearchQuery(queryParam);
    setActiveCategory(categoryParam || null);
    setActiveSort(sortParam);
  }, [queryParam, categoryParam, sortParam]);

  // Update URL helper
  const updateUrlParams = (newQ?: string | null, newCat?: string | null, newSort?: string | null) => {
    const params = new URLSearchParams(searchParams.toString());

    if (newQ !== undefined) {
      if (newQ && newQ.trim()) params.set('q', newQ.trim());
      else params.delete('q');
    }

    if (newCat !== undefined) {
      if (newCat) params.set('category', newCat);
      else params.delete('category');
    }

    if (newSort !== undefined) {
      if (newSort && newSort !== 'newest') params.set('sort', newSort);
      else params.delete('sort');
    }

    router.replace(`${pathname}?${params.toString()}`);
  };

  // 1. Fetch Aggregations
  const { data: aggregations, isLoading: loadingAggregations } = useQuery({
    queryKey: ['marketplace-aggregations'],
    queryFn: () => freelanceApi.getMarketplaceAggregations()
  });

  // 2. Fetch Projects Matching Query / Category / Sort
  const { data: projectsData, isLoading: loadingProjects, refetch } = useQuery({
    queryKey: ['marketplace-search-results', activeCategory, activeSort, searchQuery],
    queryFn: () => freelanceApi.getProjects({
      limit: 50,
      sort: activeSort,
      category: activeCategory || undefined,
      q: searchQuery || undefined
    })
  });

  // 2b. Fetch Total Projects Matching Query (Ignoring Category)
  const { data: totalProjectsData } = useQuery({
    queryKey: ['marketplace-total-projects', searchQuery],
    queryFn: () => freelanceApi.getProjects({
      limit: 1,
      q: searchQuery || undefined
    })
  });

  // 3. Saved Projects
  const { data: savedIds } = useQuery({
    queryKey: ['marketplace-saved-projects'],
    queryFn: () => freelanceApi.getSavedProjectIds(),
    enabled: !!session?.user
  });

  const [savedProjects, setSavedProjects] = useState<Set<string>>(new Set());

  useEffect(() => {
    const set = new Set<string>();
    if (Array.isArray(savedIds)) {
      savedIds.forEach((id: any) => set.add(String(id)));
    }
    setSavedProjects(set);
  }, [savedIds]);

  // 4. Freelancer's Submitted Proposals (for disabled "Applied" state)
  const { data: myProposals } = useMyProposals({
    enabled: !!session?.user
  });

  const appliedProjectIds = useMemo(() => {
    const set = new Set<string>();
    if (Array.isArray(myProposals)) {
      myProposals.forEach((p: any) => {
        const pId = p.projectId?._id || p.projectId?.id || p.projectId;
        const status = (p.status || '').toLowerCase();
        if (pId && status !== 'withdrawn' && status !== 'rejected' && status !== 'declined') {
          set.add(String(pId));
        }
      });
    }
    return set;
  }, [myProposals]);

  const toggleSave = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!id) return;
    if (!session?.user) {
      toast.error('Please log in to save projects');
      return router.push('/login');
    }
    const isSaved = savedProjects.has(id);
    setSavedProjects(prev => {
      const next = new Set(prev);
      if (isSaved) next.delete(id);
      else next.add(id);
      return next;
    });

    try {
      if (isSaved) {
        await freelanceApi.unsaveProject(id);
        toast.success('Project removed from saved list');
      } else {
        await freelanceApi.saveProject(id);
        toast.success('Project saved to bookmarks!');
      }
      queryClient.invalidateQueries({ queryKey: ['marketplace-saved-projects'] });
    } catch {
      setSavedProjects(prev => {
        const next = new Set(prev);
        if (isSaved) next.add(id);
        else next.delete(id);
        return next;
      });
      toast.error('Failed to update bookmark');
    }
  };

  const handleApplyClick = (project: any, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!session?.user) {
      toast.error('Please log in to apply for projects');
      return router.push('/login');
    }
    setProjectToApply(project);
    setBidAmount(String(project.budgetMin || ''));
    setProposalDuration(String(project.durationDays || '7'));
    setProposalText('');
    setMilestones([]);
    setIsSubmitted(false);
    setIsProposalModalOpen(true);
  };

  const handleProposalSubmit = async () => {
    if (!projectToApply?._id) return;
    setIsSubmitting(true);
    try {
      await freelanceApi.submitProposal(projectToApply._id, {
        coverLetter: proposalText,
        bidAmount: Number(bidAmount) || 0,
        estimatedDays: Number(proposalDuration) || 0,
        milestones
      });
      setIsSubmitted(true);
      toast.success('Proposal submitted successfully!');
      queryClient.invalidateQueries({ queryKey: ['my-proposals'] });
      setTimeout(() => {
        setIsProposalModalOpen(false);
        setIsSubmitted(false);
      }, 1200);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to submit proposal.');
    } finally {
      setIsSubmitting(false);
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
      count: aggMap.get(name) || 0
    }));
  }, [aggregations?.categories]);

  const sortOptions = [
    { label: 'Newest First', value: 'newest' },
    { label: 'Budget: High to Low', value: 'budget_high' },
    { label: 'Budget: Low to High', value: 'budget_low' },
    { label: 'Shortest Timeline', value: 'timeline_short' }
  ];

  const currentSortLabel = sortOptions.find(o => o.value === activeSort)?.label || 'Newest First';

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateUrlParams(searchQuery, activeCategory, activeSort);
  };

  const handleClearAll = () => {
    setSearchQuery('');
    setActiveCategory(null);
    setActiveSort('newest');
    updateUrlParams('', null, 'newest');
  };

  const hasActiveFilters = !!searchQuery || !!activeCategory || activeSort !== 'newest';

  return (
    <div className="min-h-screen bg-[#FBFCFF] dark:bg-zinc-950 font-plus-jakarta text-slate-800 dark:text-zinc-100 pb-20 relative overflow-hidden">

      {/* ── DYNAMIC U-SHAPED AMBIENT GLOW HEADER GRADIENT ────────────── */}
      <div
        aria-hidden="true"
        className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-[1600px] h-[340px] pointer-events-none transition-all duration-700 ease-out z-0"
        style={{
          background: getCategoryGradient(activeCategory),
          maskImage: 'radial-gradient(ellipse 90% 75% at 50% 0%, black 35%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(ellipse 90% 75% at 50% 0%, black 35%, transparent 100%)'
        }}
      />

      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 pt-20 sm:pt-24 md:pt-28 relative z-10">

        {/* ── CLEAN MINIMAL PAGE HEADER ───────────────────────────────── */}
        <div className="pb-5 border-b border-slate-200/80 dark:border-zinc-800 mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-zinc-50 tracking-tight break-all max-w-3xl">
              {searchQuery
                ? `Results for "${searchQuery}"`
                : activeCategory
                  ? `${activeCategory} Projects`
                  : 'Search Projects'}
            </h1>
            <p className="text-body-sm text-slate-500 dark:text-zinc-400 font-medium mt-1">
              Explore verified client projects and submit competitive bids.
            </p>
          </div>

          {/* Right Controls: Search Bar & Sort Dropdown */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full sm:w-auto">
            {/* Search Input */}
            <form onSubmit={handleSearchSubmit} className="relative min-w-[260px] sm:min-w-[280px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-zinc-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search skills or title..."
                className="w-full h-10 pl-9 pr-8 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-md text-sm font-medium text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500 shadow-2xs"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    updateUrlParams('', activeCategory, activeSort);
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-zinc-300"
                >
                  <X size={14} />
                </button>
              )}
            </form>

            {/* Standard Filter / Sort Dropdown */}
            <div className="relative" ref={sortRef}>
              <button
                type="button"
                onClick={() => setIsSortOpen(!isSortOpen)}
                className="h-10 px-3.5 flex items-center justify-between gap-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-md text-sm font-bold text-slate-900 dark:text-zinc-100 hover:bg-slate-50 dark:hover:bg-zinc-800/80 shadow-2xs cursor-pointer shrink-0 w-full sm:w-auto"
              >
                <div className="flex items-center gap-2">
                  <ArrowUpDown size={15} className="text-slate-500 dark:text-zinc-400" />
                  <span>{currentSortLabel}</span>
                </div>
                <ChevronDown size={14} className={`text-slate-400 transition-transform duration-200 ${isSortOpen ? 'rotate-180' : ''}`} />
              </button>

              {isSortOpen && (
                <div className="absolute right-0 mt-1.5 w-48 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-lg z-50 py-1 font-plus-jakarta animate-fadeIn">
                  {sortOptions.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setActiveSort(opt.value);
                        setIsSortOpen(false);
                        updateUrlParams(searchQuery, activeCategory, opt.value);
                      }}
                      className={`w-full text-left px-3.5 py-2 text-xs font-bold transition-colors flex items-center justify-between ${activeSort === opt.value
                        ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400'
                        : 'text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800'
                        }`}
                    >
                      <span>{opt.label}</span>
                      {activeSort === opt.value && <div className="w-1.5 h-1.5 rounded-full bg-indigo-600" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── HORIZONTAL CATEGORY SCROLL BAR WITH ARROWS ──────────────────────────── */}
        <div className="mb-6 relative group/categories">
          {/* Left Arrow Button */}
          {canScrollLeft && (
            <div className="absolute left-0 top-1/2 -translate-y-1/2 z-20 flex items-center pr-2 bg-gradient-to-r from-[#FBFCFF] via-[#FBFCFF]/90 dark:from-zinc-950 dark:via-zinc-950/90 to-transparent h-full">
              <button
                type="button"
                onClick={() => handleScrollCategory('left')}
                className="w-7 h-7 rounded-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-md flex items-center justify-center text-slate-700 dark:text-zinc-300 hover:text-indigo-600 dark:hover:text-indigo-400 transition-all active:scale-95 cursor-pointer"
                title="Scroll Left"
              >
                <ChevronLeft size={14} />
              </button>
            </div>
          )}

          <div
            ref={categoryScrollRef}
            onScroll={checkCategoryScroll}
            className="flex items-center gap-2 overflow-x-auto pb-1 scroll-smooth [-webkit-overflow-scrolling:touch] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden w-full"
          >
            <button
              type="button"
              onClick={() => {
                setActiveCategory(null);
                updateUrlParams(searchQuery, null, activeSort);
              }}
              className={`h-9 px-3.5 rounded-full text-xs font-bold shrink-0 transition-colors flex items-center gap-1.5 cursor-pointer border ${!activeCategory
                ? 'bg-[#673DE6]/10 dark:bg-[#673DE6]/20 text-[#673DE6] dark:text-[#A78BFA] border-transparent shadow-xs'
                : 'bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800/80 shadow-2xs'
                }`}
            >
              <Layers size={13} />
              <span>All Projects</span>
              <span className={`px-1.5 py-0.2 rounded text-[10px] ${!activeCategory ? 'bg-[#673DE6]/15 text-[#673DE6] dark:text-[#A78BFA]' : 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400'}`}>
                {totalProjectsData?.total !== undefined ? totalProjectsData.total : (projectsData?.total || 0)}
              </span>
            </button>

            {loadingAggregations ? (
              Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-9 w-28 bg-slate-100 dark:bg-zinc-800 rounded-full animate-pulse shrink-0" />
              ))
            ) : (
              categoryCounts.map((cat: any) => {
                const isActive = activeCategory === cat.name;
                return (
                  <button
                    key={cat.name}
                    type="button"
                    onClick={() => {
                      const next = isActive ? null : cat.name;
                      setActiveCategory(next);
                      updateUrlParams(searchQuery, next, activeSort);
                    }}
                    className={`h-9 px-3.5 rounded-full text-xs font-bold shrink-0 transition-colors flex items-center gap-1.5 cursor-pointer border ${isActive
                      ? 'bg-[#673DE6]/10 dark:bg-[#673DE6]/20 text-[#673DE6] dark:text-[#A78BFA] border-transparent shadow-xs'
                      : 'bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800/80 shadow-2xs'
                      }`}
                  >
                    <span className={isActive ? 'text-[#673DE6] dark:text-[#A78BFA]' : 'text-slate-500 dark:text-zinc-400'}>
                      {getCategoryIcon(cat.name)}
                    </span>
                    <span>{cat.name}</span>
                    <span className={`px-1.5 py-0.2 rounded text-[10px] ${isActive ? 'bg-[#673DE6]/15 text-[#673DE6] dark:text-[#A78BFA]' : 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400'}`}>
                      {cat.count}
                    </span>
                  </button>
                );
              })
            )}
          </div>

          {/* Right Arrow Button */}
          {canScrollRight && (
            <div className="absolute right-0 top-1/2 -translate-y-1/2 z-20 flex items-center pl-2 bg-gradient-to-l from-[#FBFCFF] via-[#FBFCFF]/90 dark:from-zinc-950 dark:via-zinc-950/90 to-transparent h-full">
              <button
                type="button"
                onClick={() => handleScrollCategory('right')}
                className="w-7 h-7 rounded-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-md flex items-center justify-center text-slate-700 dark:text-zinc-300 hover:text-indigo-600 dark:hover:text-indigo-400 transition-all active:scale-95 cursor-pointer"
                title="Scroll Right"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          )}
        </div>

        {/* ── ACTIVE FILTERS STRIP ─────────────────────────────────────── */}
        {hasActiveFilters && (
          <div className="flex flex-wrap items-center gap-2 mb-6 pt-1">
            <span className="text-[11px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">Active Filters:</span>
            {searchQuery && (
              <span className="inline-flex items-center gap-1 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-900/40 px-2.5 py-1 rounded-md text-xs font-semibold max-w-full">
                <span className="truncate max-w-[120px] sm:max-w-[300px]">Keyword: &quot;{searchQuery}&quot;</span>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    updateUrlParams('', activeCategory, activeSort);
                  }}
                  className="hover:text-indigo-900 dark:hover:text-indigo-100"
                >
                  <X size={12} />
                </button>
              </span>
            )}

            {activeCategory && (
              <span className="inline-flex items-center gap-1 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-900/40 px-2.5 py-1 rounded-md text-xs font-semibold">
                <span>Category: {activeCategory}</span>
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategory(null);
                    updateUrlParams(searchQuery, null, activeSort);
                  }}
                  className="hover:text-indigo-900 dark:hover:text-indigo-100"
                >
                  <X size={12} />
                </button>
              </span>
            )}

            <button
              type="button"
              onClick={handleClearAll}
              className="text-xs font-bold text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center gap-1 ml-1 cursor-pointer"
            >
              <RotateCcw size={12} />
              <span>Clear All</span>
            </button>
          </div>
        )}

        {/* ── 2-COLUMN PROJECT CARDS GRID ─────────────────────────────── */}
        {loadingProjects ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 pb-16">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-52 rounded-2xl bg-slate-100 dark:bg-zinc-900 animate-pulse border border-slate-200/60 dark:border-zinc-800" />
            ))}
          </div>
        ) : allProjects.length === 0 ? (
          <div className="py-20 flex flex-col items-center justify-center text-center bg-white dark:bg-zinc-950 border border-dashed border-slate-200 dark:border-zinc-800 rounded-2xl px-6 mb-16">
            <div className="w-12 h-12 rounded-xl bg-slate-50 dark:bg-zinc-900 flex items-center justify-center text-slate-400 dark:text-zinc-500 shadow-2xs mb-3 border border-slate-200/80 dark:border-zinc-800">
              <Info size={22} />
            </div>
            <h3 className="text-body-reg font-bold text-slate-900 dark:text-white mb-1">No matching projects found</h3>
            <p className="text-caption font-medium text-slate-400 dark:text-zinc-500 max-w-sm mb-4">
              Try adjusting your search terms or clearing selected category filters.
            </p>
            <button
              type="button"
              onClick={handleClearAll}
              className="h-8 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition-colors shadow-2xs cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 pb-16">
            {allProjects.map((project: any) => {
              const isSaved = savedProjects.has(String(project._id));
              const isApplied = appliedProjectIds.has(String(project._id));
              const client = project.clientId || {};
              const clientName = client.firstName ? `${client.firstName} ${client.lastName || ''}`.trim() : 'Verified Client';
              const clientInitials = `${client.firstName?.[0] || 'C'}${client.lastName?.[0] || ''}`.toUpperCase();
              const clientAvatar = client.avatar ? getAvatarUrl(client.avatar) : null;
              const isPaymentVerified = client.refundAccount || true;

              return (
                <div
                  key={project._id}
                  onClick={() => router.push(`/seller/project/${project._id}`)}
                  className="bg-white dark:bg-zinc-950 border border-slate-200/80 dark:border-zinc-800 hover:border-indigo-300 dark:hover:border-indigo-800/80 rounded-2xl p-5 sm:p-6 transition-all duration-200 shadow-2xs hover:shadow-md flex flex-col justify-between h-full font-plus-jakarta group cursor-pointer"
                >
                  <div>
                    {/* Top Row: Title + Status / Top Match Badge */}
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <h3 className="text-base sm:text-[17px] font-bold text-slate-900 dark:text-zinc-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors line-clamp-2 leading-snug tracking-tight">
                        {project.title}
                      </h3>
                      <div className="shrink-0 flex items-center gap-1.5">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-900/40">
                          Open
                        </span>
                        <button
                          type="button"
                          onClick={(e) => toggleSave(project._id, e)}
                          className={`w-7 h-7 rounded-lg border flex items-center justify-center transition-colors ${isSaved
                            ? 'bg-indigo-50 border-indigo-200 text-indigo-600 dark:bg-indigo-950/40 dark:border-indigo-900/50'
                            : 'bg-white dark:bg-zinc-900 border-slate-200/80 dark:border-zinc-800 text-slate-400 hover:text-indigo-600'
                            }`}
                          title="Save Project"
                        >
                          <Bookmark size={13} className={isSaved ? 'fill-indigo-600' : ''} />
                        </button>
                      </div>
                    </div>

                    {/* Description Snippet */}
                    <p className="text-body-sm text-slate-500 dark:text-zinc-400 line-clamp-2 leading-relaxed font-medium mb-3.5">
                      {project.description?.replace(/<[^>]*>/g, '') || 'No description provided.'}
                    </p>

                    {/* Category & Skills Tags */}
                    <div className="flex flex-wrap items-center gap-1.5 mb-4">
                      {project.category && (
                        <span className="text-[11px] font-semibold text-slate-600 dark:text-zinc-300 bg-slate-50 dark:bg-zinc-900 px-2.5 py-1 rounded-lg border border-slate-200/60 dark:border-zinc-800">
                          {project.category}
                        </span>
                      )}
                      {(project.skillsRequired || []).slice(0, 3).map((skill: string, sIdx: number) => (
                        <span
                          key={sIdx}
                          className="text-[11px] font-semibold text-slate-600 dark:text-zinc-300 bg-slate-50 dark:bg-zinc-900 px-2.5 py-1 rounded-lg border border-slate-200/60 dark:border-zinc-800"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Bottom Row: Budget, Delivery, Client Info + Apply CTA */}
                  <div className="flex items-center justify-between gap-3 pt-3.5 border-t border-slate-100 dark:border-zinc-800/80 mt-auto">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-slate-500 dark:text-zinc-400 font-medium">
                      <span className="text-base font-bold text-slate-900 dark:text-zinc-50">
                        ₹{Number(project.budgetMin || 0).toLocaleString('en-IN')}
                        {project.budgetMax ? ` – ₹${Number(project.budgetMax).toLocaleString('en-IN')}` : ''}
                      </span>
                      {project.durationDays && (
                        <span className="inline-flex items-center gap-1 text-slate-500 dark:text-zinc-400 font-semibold text-[11px]">
                          <Clock size={12} className="text-slate-400" />
                          <span>{project.durationDays}d</span>
                        </span>
                      )}
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                        <span>by</span>
                        <div className="w-4 h-4 rounded-full overflow-hidden bg-slate-100 dark:bg-zinc-800 flex items-center justify-center text-[8px] font-bold shrink-0">
                          {clientAvatar ? (
                            <img src={clientAvatar} alt={clientName} className="w-full h-full object-cover" />
                          ) : (
                            clientInitials
                          )}
                        </div>
                        <span className="font-semibold text-slate-700 dark:text-zinc-300 truncate max-w-[90px] sm:max-w-[120px]">{clientName}</span>
                      </div>
                    </div>

                    {/* Apply / Submitted Action */}
                    <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
                      {isApplied ? (
                        <span className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-900/40 rounded-lg text-xs font-bold">
                          <span>Applied</span>
                          <CheckCircle2 size={12} />
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => handleApplyClick(project, e)}
                          className="h-8 px-4 rounded-lg bg-indigo-50/80 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800/60 font-bold text-xs flex items-center gap-1 transition-all duration-200 hover:bg-gradient-to-r hover:from-blue-600 hover:via-indigo-600 hover:to-purple-600 hover:text-white hover:border-transparent hover:shadow-sm active:scale-95 cursor-pointer"
                        >
                          <span>Apply</span>
                          <ArrowUpRight size={13} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ── Modals ─────────────────────────────────────────────────── */}
        <ProposalModal
          isOpen={isProposalModalOpen}
          onClose={() => setIsProposalModalOpen(false)}
          project={projectToApply}
          isEditProposal={false}
          isSubmitting={isSubmitting}
          isSubmitted={isSubmitted}
          bidAmount={bidAmount}
          setBidAmount={setBidAmount}
          proposalText={proposalText}
          setProposalText={setProposalText}
          proposalDuration={proposalDuration}
          setProposalDuration={setProposalDuration}
          milestones={milestones}
          setMilestones={setMilestones}
          onSubmit={handleProposalSubmit}
        />

        <ProjectDetailsModal
          isOpen={!!selectedProjectForDetails}
          onClose={() => setSelectedProjectForDetails(null)}
          project={selectedProjectForDetails}
          onPropose={(proj) => {
            setSelectedProjectForDetails(null);
            handleApplyClick(proj, { stopPropagation: () => { } } as any);
          }}
        />
      </main>
    </div>
  );
}
