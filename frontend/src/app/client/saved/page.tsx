"use client";

import { useState, useEffect, useRef, Suspense } from "react";
import { useSearchParamState } from "@/hooks/useSearchParamState";
import { motion, AnimatePresence } from "framer-motion";
import { Bookmark, Search, ArrowLeft, SlidersHorizontal, ChevronDown, User, Star } from "lucide-react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { freelanceApi } from "@/lib/freelance-api";
import GigCard from "@/app/_shared/GigCard";
import SellerCard from "@/app/_shared/SellerCard";
import GigCardSkeleton from "@/app/_shared/components/skeletons/GigCardSkeleton";

function SavedGigsPageContent() {
    const router = useRouter();
    const { status } = useSession();
    const hasFetched = useRef(false);

    const [activeTab, setActiveTab] = useState<"gigs" | "sellers">("gigs");
    const [gigs, setGigs] = useState<any[]>([]);
    const [sellers, setSellers] = useState<any[]>([]);
    const [savedSellerIds, setSavedSellerIds] = useState<Set<string>>(new Set());
    const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
    const [loading, setLoading] = useState(false);
    const { value: search, setValue: setSearch, clearValue: clearSearch } = useSearchParamState({ param: "q", debounceMs: 400 });

    const getInitials = (name: string) => {
        if (!name) return "F";
        const parts = name.trim().split(/\s+/);
        if (parts.length >= 2) {
            return (parts[0][0] + parts[1][0]).toUpperCase();
        }
        return parts[0].slice(0, 2).toUpperCase();
    };

    const [selectedCategory, setSelectedCategory] = useState("all");
    const [selectedSort, setSelectedSort] = useState("recent");
    const [isCategoryOpen, setIsCategoryOpen] = useState(false);
    const [isSortOpen, setIsSortOpen] = useState(false);

    const filtersRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (filtersRef.current && !filtersRef.current.contains(event.target as Node)) {
                setIsCategoryOpen(false);
                setIsSortOpen(false);
            }
        }
        function handleGlobalClose() {
            setIsCategoryOpen(false);
            setIsSortOpen(false);
        }
        document.addEventListener("mousedown", handleClickOutside);
        window.addEventListener("close_all_dropdowns", handleGlobalClose);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            window.removeEventListener("close_all_dropdowns", handleGlobalClose);
        };
    }, []);

    const categories = [
        { id: "all", label: "All Categories" },
        { id: "programming-tech", label: "Programming & Tech" },
        { id: "graphics-design", label: "Graphics & Design" },
        { id: "ai-services", label: "AI Services" },
        { id: "writing-translation", label: "Writing & Translation" },
        { id: "digital-marketing", label: "Digital Marketing" },
        { id: "business", label: "Business" },
        { id: "video-animation", label: "Video & Animation" },
        { id: "finance", label: "Finance & Accounting" },
        { id: "consulting", label: "Consulting" },
        { id: "music-audio", label: "Music & Audio" },
        { id: "data-analytics", label: "Data & Analytics" },
        { id: "architecture-3d", label: "Architecture & 3D" }
    ];

    const sortOptions = [
        { id: "recent", label: "Recently Saved" },
        { id: "price-low", label: "Price: Low to High" },
        { id: "price-high", label: "Price: High to Low" },
        { id: "rating-high", label: "Rating: High to Low" },
    ];

    useEffect(() => {
        if (status !== "authenticated" || hasFetched.current) return;
        hasFetched.current = true;
        const load = async () => {
            setLoading(true);
            try {
                const [gigsData, sellersData, sellerIds] = await Promise.all([
                    freelanceApi.getSavedGigs().catch(() => []),
                    freelanceApi.getSavedSellers().catch(() => []),
                    freelanceApi.getSavedSellerIds().catch(() => []),
                ]);
                const rawGigs = Array.isArray(gigsData) ? gigsData : [];
                const mappedGigs = rawGigs.map((g: any, idx: number) => ({
                    ...g,
                    _savedOrder: g.savedAt ? new Date(g.savedAt).getTime() : (g._savedAt ? new Date(g._savedAt).getTime() : (rawGigs.length - idx)),
                }));

                const rawSellers = Array.isArray(sellersData) ? sellersData : [];
                const mappedSellers = rawSellers.map((s: any, idx: number) => ({
                    ...s,
                    _savedOrder: s.savedAt ? new Date(s.savedAt).getTime() : (s._savedAt ? new Date(s._savedAt).getTime() : (rawSellers.length - idx)),
                }));

                setGigs(mappedGigs);
                setSellers(mappedSellers);
                setSavedSellerIds(new Set(Array.isArray(sellerIds) ? sellerIds : []));
            } catch (err) {
                console.error("Failed to fetch saved items", err);
            } finally {
                setLoading(false);
            }
        };
        load();
    }, [status]);

    const toggleSaveSeller = async (e: React.MouseEvent, sellerId: string) => {
        e.stopPropagation();
        const isSaved = savedSellerIds.has(sellerId);
        try {
            if (isSaved) {
                setSavedSellerIds(prev => {
                    const next = new Set(prev);
                    next.delete(sellerId);
                    return next;
                });
                setSellers(prev => prev.filter(s => (s.userId?._id || s.userId || s._id || s.id) !== sellerId));
                await freelanceApi.unsaveSeller(sellerId);
            } else {
                setSavedSellerIds(prev => new Set(prev).add(sellerId));
                await freelanceApi.saveSeller(sellerId);
            }
        } catch (err) {
            console.error("Failed to toggle seller save state", err);
        }
    };

    const filteredGigs = gigs
        .filter(g => {
            const matchSearch =
                !search ||
                g.title?.toLowerCase().includes(search.toLowerCase()) ||
                g.category?.toLowerCase().includes(search.toLowerCase()) ||
                g.tags?.some((t: string) => t.toLowerCase().includes(search.toLowerCase()));

            const categoryStr = typeof g.category === 'string' ? g.category : (g.category?.name || g.category?.slug || '');
            const matchCategory =
                selectedCategory === "all" ||
                (categoryStr && categoryStr.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").includes(selectedCategory));

            return matchSearch && matchCategory;
        })
        .sort((a, b) => {
            if (selectedSort === "price-low") {
                const priceA = a.startingPrice || a.basicPackage?.price || a.price || 0;
                const priceB = b.startingPrice || b.basicPackage?.price || b.price || 0;
                return priceA - priceB;
            }
            if (selectedSort === "price-high") {
                const priceA = a.startingPrice || a.basicPackage?.price || a.price || 0;
                const priceB = b.startingPrice || b.basicPackage?.price || b.price || 0;
                return priceB - priceA;
            }
            if (selectedSort === "rating-high") {
                const ratingA = a.rating ?? a.avgRating ?? 0;
                const ratingB = b.rating ?? b.avgRating ?? 0;
                return ratingB - ratingA;
            }
            // Default: "recent" (Recently Saved) — newest saved item first
            return (b._savedOrder ?? 0) - (a._savedOrder ?? 0);
        });

    const filteredSellers = sellers
        .filter(s => {
            const u = s.userId || {};
            const name = `${u.firstName || ''} ${u.lastName || ''} ${u.name || ''}`.trim();
            const matchSearch =
                !search ||
                name.toLowerCase().includes(search.toLowerCase()) ||
                s.professionalTitle?.toLowerCase().includes(search.toLowerCase()) ||
                s.description?.toLowerCase().includes(search.toLowerCase());

            const categoryStr = typeof s.category === 'string' ? s.category : (s.category?.name || s.category?.slug || '');
            const matchCategory =
                selectedCategory === "all" ||
                (categoryStr && categoryStr.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").includes(selectedCategory));

            return matchSearch && matchCategory;
        })
        .sort((a, b) => {
            if (selectedSort === "price-low") {
                const priceA = a.startingPrice || a.hourlyRate || a.price || 0;
                const priceB = b.startingPrice || b.hourlyRate || b.price || 0;
                return priceA - priceB;
            }
            if (selectedSort === "price-high") {
                const priceA = a.startingPrice || a.hourlyRate || a.price || 0;
                const priceB = b.startingPrice || b.hourlyRate || b.price || 0;
                return priceB - priceA;
            }
            if (selectedSort === "rating-high") {
                const ratingA = a.rating ?? a.avgRating ?? 0;
                const ratingB = b.rating ?? b.avgRating ?? 0;
                return ratingB - ratingA;
            }
            // Default: "recent" (Recently Saved) — newest saved item first
            return (b._savedOrder ?? 0) - (a._savedOrder ?? 0);
        });

    if (status === "loading" || (loading && gigs.length === 0 && sellers.length === 0)) {
        return (
            <div className="w-full font-plus-jakarta">
                <div className="max-w-[1440px] mx-auto px-2 sm:px-6 md:px-8 lg:px-10 pt-6 pb-16">
                    <div className="h-8 w-48 bg-slate-100 dark:bg-zinc-800 rounded-md animate-pulse mb-6" />
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                        {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
                            <GigCardSkeleton key={i} />
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="w-full font-plus-jakarta min-h-screen bg-slate-50/30 dark:bg-zinc-950">
            <div className="max-w-[1440px] mx-auto px-2 sm:px-6 md:px-8 lg:px-10 pt-6 pb-16">

                {/* Page Header (Unboxed with Bottom Divider) */}
                <div className="pb-5 border-b border-slate-200/80 dark:border-zinc-800 mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-zinc-50 tracking-tight">
                            Saved Items
                        </h1>
                        <p className="text-body-sm text-slate-500 dark:text-zinc-400 font-medium mt-1">
                            View and organize your bookmarked services and favorite freelancers
                        </p>
                    </div>
                </div>

                {/* Sub-Header Controls & Filter Bar */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8">
                    {/* Left: Modern Segmented Tabs Switcher */}
                    <div className="inline-flex items-center bg-slate-100 dark:bg-zinc-900 p-1 rounded-xl shrink-0 border border-slate-200/60 dark:border-zinc-800">
                        <button
                            type="button"
                            onClick={() => setActiveTab("gigs")}
                            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center gap-2 ${activeTab === "gigs"
                                ? "bg-white dark:bg-zinc-800 text-brand-primary dark:text-brand-primary-light shadow-2xs border border-transparent"
                                : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200"
                                }`}
                        >
                            <Bookmark size={15} />
                            <span>Saved Gigs</span>
                            <span className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${activeTab === "gigs" ? "bg-brand-primary/10 dark:bg-brand-primary/20 text-brand-primary dark:text-brand-primary-light" : "bg-slate-200/80 dark:bg-zinc-700 text-slate-600 dark:text-zinc-400"
                                }`}>
                                {filteredGigs.length}
                            </span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setActiveTab("sellers")}
                            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center gap-2 ${activeTab === "sellers"
                                ? "bg-white dark:bg-zinc-800 text-brand-primary dark:text-brand-primary-light shadow-2xs border border-transparent"
                                : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200"
                                }`}
                        >
                            <User size={15} />
                            <span>Saved Freelancers</span>
                            <span className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${activeTab === "sellers" ? "bg-brand-primary/10 dark:bg-brand-primary/20 text-brand-primary dark:text-brand-primary-light" : "bg-slate-200/80 dark:bg-zinc-700 text-slate-600 dark:text-zinc-400"
                                }`}>
                                {filteredSellers.length}
                            </span>
                        </button>
                    </div>

                    {/* Right: Search + Category + Sort Dropdown Filters */}
                    <div ref={filtersRef} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
                        {/* Search Input */}
                        <div className="relative flex-1 sm:w-64 min-w-[200px]">
                            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder={activeTab === "gigs" ? "Search saved gigs..." : "Search saved freelancers..."}
                                className="w-full pl-10 pr-4 py-2 h-10 bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-md text-xs sm:text-sm font-medium text-slate-800 dark:text-zinc-100 placeholder-slate-400/80 focus:outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/10 transition-all shadow-2xs"
                            />
                        </div>

                        {/* Category Dropdown */}
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => { setIsCategoryOpen(!isCategoryOpen); setIsSortOpen(false); }}
                                className={`h-10 px-3.5 flex items-center gap-2 rounded-md text-sm font-bold shadow-2xs cursor-pointer shrink-0 transition-all ${selectedCategory !== "all"
                                    ? "bg-brand-primary/10 dark:bg-brand-primary/20 text-brand-primary dark:text-brand-primary-light border-transparent"
                                    : "bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-900 dark:text-zinc-100 hover:bg-slate-50 dark:hover:bg-zinc-800/80"
                                    }`}
                            >
                                <SlidersHorizontal size={15} className={`shrink-0 ${selectedCategory !== "all" ? "text-brand-primary dark:text-brand-primary-light" : "text-slate-500 dark:text-zinc-400"}`} />
                                <span className="truncate max-w-[130px]">{categories.find(c => c.id === selectedCategory)?.label || "Category"}</span>
                                <ChevronDown size={14} className={`transition-transform duration-200 shrink-0 ${selectedCategory !== "all" ? "text-brand-primary dark:text-brand-primary-light" : "text-slate-400"} ${isCategoryOpen ? 'rotate-180' : ''}`} />
                            </button>

                            {isCategoryOpen && (
                                <div className="absolute right-0 mt-1.5 w-56 bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-xl shadow-xl z-50 animate-in fade-in slide-in-from-top-2 overflow-hidden">
                                    <div className="p-1.5 max-h-[300px] overflow-y-auto overscroll-contain flex flex-col gap-0.5 custom-scrollbar" data-lenis-prevent="true">
                                        {categories.map((c) => (
                                            <button
                                                key={c.id}
                                                type="button"
                                                onClick={() => { setSelectedCategory(c.id); setIsCategoryOpen(false); }}
                                                className={`w-full px-3 py-2 rounded-lg text-left text-xs sm:text-sm font-semibold flex items-center justify-between transition-colors cursor-pointer border-0 shrink-0 ${selectedCategory === c.id
                                                    ? 'text-brand-primary dark:text-brand-primary-light bg-brand-primary/10 dark:bg-brand-primary/20 font-bold'
                                                    : 'hover:bg-slate-50 dark:hover:bg-zinc-800/80 text-slate-700 dark:text-zinc-300'
                                                    }`}
                                            >
                                                <span>{c.label}</span>
                                                {selectedCategory === c.id && <span className="text-brand-primary font-bold">✓</span>}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Sort Dropdown */}
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => { setIsSortOpen(!isSortOpen); setIsCategoryOpen(false); }}
                                className={`h-10 px-3.5 flex items-center gap-2 rounded-md text-sm font-bold shadow-2xs cursor-pointer shrink-0 transition-all ${selectedSort !== "recent"
                                    ? "bg-brand-primary/10 dark:bg-brand-primary/20 text-brand-primary dark:text-brand-primary-light border-transparent"
                                    : "bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-900 dark:text-zinc-100 hover:bg-slate-50 dark:hover:bg-zinc-800/80"
                                    }`}
                            >
                                <SlidersHorizontal size={15} className={`shrink-0 ${selectedSort !== "recent" ? "text-brand-primary dark:text-brand-primary-light" : "text-slate-500 dark:text-zinc-400"}`} />
                                <span className="truncate max-w-[130px]">{sortOptions.find(s => s.id === selectedSort)?.label || "Sort"}</span>
                                <ChevronDown size={14} className={`transition-transform duration-200 shrink-0 ${selectedSort !== "recent" ? "text-brand-primary dark:text-brand-primary-light" : "text-slate-400"} ${isSortOpen ? 'rotate-180' : ''}`} />
                            </button>

                            {isSortOpen && (
                                <div className="absolute right-0 mt-1.5 w-52 bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-xl shadow-xl z-50 animate-in fade-in slide-in-from-top-2 overflow-hidden">
                                    <div className="p-1.5 max-h-[300px] overflow-y-auto overscroll-contain flex flex-col gap-0.5 custom-scrollbar" data-lenis-prevent="true">
                                        {sortOptions.map((s) => (
                                            <button
                                                key={s.id}
                                                type="button"
                                                onClick={() => { setSelectedSort(s.id); setIsSortOpen(false); }}
                                                className={`w-full px-3 py-2 rounded-lg text-left text-xs sm:text-sm font-semibold flex items-center justify-between transition-colors cursor-pointer border-0 shrink-0 ${selectedSort === s.id
                                                    ? 'text-brand-primary dark:text-brand-primary-light bg-brand-primary/10 dark:bg-brand-primary/20 font-bold'
                                                    : 'hover:bg-slate-50 dark:hover:bg-zinc-800/80 text-slate-700 dark:text-zinc-300'
                                                    }`}
                                            >
                                                <span>{s.label}</span>
                                                {selectedSort === s.id && <span className="text-brand-primary font-bold">✓</span>}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* ── SAVED GIGS TAB VIEW ── */}
                {activeTab === "gigs" && (
                    <>
                        {gigs.length === 0 && (
                            <div className="flex flex-col items-center justify-center py-20 px-4 bg-white dark:bg-zinc-900 rounded-md border border-slate-200/80 dark:border-zinc-800 shadow-2xs text-center gap-4">
                                <div className="w-16 h-16 rounded-md bg-brand-primary/10 dark:bg-brand-primary/20 border border-brand-primary/20 dark:border-brand-primary/30 flex items-center justify-center">
                                    <Bookmark size={32} className="text-brand-primary dark:text-brand-primary-light" />
                                </div>
                                <div className="text-center">
                                    <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-zinc-100 mb-1">
                                         No saved gigs yet
                                     </h2>
                                     <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 font-medium max-w-sm">
                                         Browse services across the marketplace and click the bookmark icon to save your favorite gigs.
                                     </p>
                                 </div>
                                 <button
                                     onClick={() => router.push("/client/marketplace")}
                                     className="mt-2 px-6 py-2.5 bg-brand-primary hover:bg-brand-primary-hover text-white text-xs sm:text-sm font-bold rounded-md transition-all shadow-xs cursor-pointer"
                                 >
                                     Explore Services
                                 </button>
                            </div>
                        )}

                        {gigs.length > 0 && filteredGigs.length === 0 && (
                            <div className="flex flex-col items-center justify-center py-16 px-4 bg-white dark:bg-zinc-900 rounded-md border border-slate-200/80 dark:border-zinc-800 shadow-2xs text-center gap-3">
                                <Search size={32} className="text-slate-300 dark:text-zinc-600" />
                                <p className="text-sm font-bold text-slate-600 dark:text-zinc-300">
                                    No gigs match your selected search or filters
                                </p>
                                <button
                                     onClick={() => { clearSearch(); setSelectedCategory("all"); setSelectedSort("recent"); }}
                                     className="text-xs font-bold text-brand-primary dark:text-brand-primary-light hover:underline cursor-pointer"
                                >
                                     Reset filters & search
                                 </button>
                            </div>
                        )}

                        <AnimatePresence>
                            {filteredGigs.length > 0 && (
                                <motion.div
                                    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                >
                                    {filteredGigs.map((gig, i) => (
                                        <GigCard
                                            key={gig._id}
                                            gig={gig}
                                            index={i}
                                            isInitiallySaved={true}
                                            onShare={() => { }}
                                        />
                                    ))}
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </>
                )}

                {/* ── SAVED FREELANCERS TAB VIEW ── */}
                {activeTab === "sellers" && (
                    <>
                        {sellers.length === 0 && (
                            <div className="flex flex-col items-center justify-center py-20 px-4 bg-white dark:bg-zinc-900 rounded-md border border-slate-200/80 dark:border-zinc-800 shadow-2xs text-center gap-4">
                                <div className="w-16 h-16 rounded-md bg-brand-primary/10 dark:bg-brand-primary/20 border border-brand-primary/20 dark:border-brand-primary/30 flex items-center justify-center">
                                    <User size={32} className="text-brand-primary dark:text-brand-primary-light" />
                                </div>
                                <div className="text-center">
                                    <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-zinc-100 mb-1">
                                         No saved freelancers yet
                                     </h2>
                                     <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 font-medium max-w-sm">
                                         Explore top-rated freelancers on the marketplace and click the bookmark icon on their cards to save them.
                                     </p>
                                </div>
                                <button
                                     onClick={() => router.push("/client/marketplace")}
                                     className="mt-2 px-6 py-2.5 bg-brand-primary hover:bg-brand-primary-hover text-white text-xs sm:text-sm font-bold rounded-md transition-all shadow-xs cursor-pointer"
                                >
                                     Browse Marketplace
                                 </button>
                            </div>
                        )}

                        {sellers.length > 0 && filteredSellers.length === 0 && (
                            <div className="flex flex-col items-center justify-center py-16 px-4 bg-white dark:bg-zinc-900 rounded-md border border-slate-200/80 dark:border-zinc-800 shadow-2xs text-center gap-3">
                                <Search size={32} className="text-slate-300 dark:text-zinc-600" />
                                <p className="text-sm font-bold text-slate-600 dark:text-zinc-300">
                                    No freelancers match your selected search or filters
                                </p>
                                <button
                                     onClick={() => { clearSearch(); setSelectedCategory("all"); setSelectedSort("recent"); }}
                                     className="text-xs font-bold text-brand-primary dark:text-brand-primary-light hover:underline cursor-pointer"
                                >
                                     Reset filters & search
                                 </button>
                            </div>
                        )}

                        <AnimatePresence>
                            {filteredSellers.length > 0 && (
                                <motion.div
                                    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                >
                                    {filteredSellers.map((seller, i) => {
                                        const u = seller.userId || {};
                                        const sellerId = u._id || u.id || seller._id || seller.id;
                                        const isSaved = savedSellerIds.has(sellerId);

                                        return (
                                            <SellerCard
                                                key={sellerId || i}
                                                seller={seller}
                                                isSaved={isSaved}
                                                onToggleSave={(e) => toggleSaveSeller(e, sellerId)}
                                                index={i}
                                            />
                                        );
                                    })}
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </>
                )}
            </div>
        </div>
    );
}

export default function SavedGigsPage() {
    return (
        <Suspense fallback={null}>
            <SavedGigsPageContent />
        </Suspense>
    );
}
