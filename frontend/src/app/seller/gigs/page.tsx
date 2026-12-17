"use client";

import React, { useState, useMemo } from "react";
import {
    Search, Plus, ArrowLeft, MoreHorizontal, MoreVertical, Edit3, Trash2,
    Briefcase, Star, Clock, Eye, Filter, Layers, CheckCircle2,
    IndianRupee, Sparkles, LayoutGrid, List, ArrowUpDown, ChevronRight,
    TrendingUp, ExternalLink, ShieldCheck, AlertCircle, SlidersHorizontal, ChevronDown, X, Check, RotateCcw
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useMyGigs, useDeleteGig } from "@/hooks/freelance/useGigs";
import dynamic from "next/dynamic";
import SellerWorkspaceHeader from "@/app/seller/components/layout/SellerWorkspaceHeader";
import { toast } from "sonner";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { GigCardGridSkeleton } from "@/components/skeletons/variants/GigCardGridSkeleton";

const ConfirmationModal = dynamic(() => import("@/components/ui/ConfirmationModal"), { ssr: false });

export default function GigsManagementPage() {
    const router = useRouter();
    const queryClient = useQueryClient();
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState<"All" | "Active" | "Draft">("All");
    const [sortBy, setSortBy] = useState<"newest" | "price-asc" | "price-desc" | "title">("newest");
    const [isSortOpen, setIsSortOpen] = useState(false);
    const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
    
    React.useEffect(() => {
        const savedViewMode = localStorage.getItem("gigs_view_mode") as "grid" | "list";
        if (savedViewMode) setViewMode(savedViewMode);
    }, []);

    const handleViewModeChange = (mode: "grid" | "list") => {
        setViewMode(mode);
        localStorage.setItem("gigs_view_mode", mode);
    };

    const [deleteModal, setDeleteModal] = useState<{ open: boolean; gigId: string | null; title?: string }>({ open: false, gigId: null });

    const { data: gigsData, isLoading } = useMyGigs();
    const deleteGigMutation = useDeleteGig();

    const gigs = gigsData || [];

    // Calculate Summary Metrics
    const metrics = useMemo(() => {
        const total = gigs.length;
        const active = gigs.filter((g: any) => g.isActive).length;
        const drafts = total - active;
        const prices = gigs.map((g: any) => g.basicPackage?.price || 0).filter((p: number) => p > 0);
        const avgPrice = prices.length > 0 ? Math.round(prices.reduce((a: number, b: number) => a + b, 0) / prices.length) : 0;
        return { total, active, drafts, avgPrice };
    }, [gigs]);

    // Filter and Sort Gigs
    const filteredGigs = useMemo(() => {
        let result = gigs.filter((gig: any) => {
            const query = search.toLowerCase();
            const matchesSearch = gig.title?.toLowerCase().includes(query) ||
                gig.description?.toLowerCase().includes(query) ||
                gig.category?.toLowerCase().includes(query);
            const matchesStatus = statusFilter === "All" || (statusFilter === "Active" ? gig.isActive : !gig.isActive);
            return matchesSearch && matchesStatus;
        });

        return result.sort((a: any, b: any) => {
            if (sortBy === "newest") return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
            if (sortBy === "price-asc") return (a.basicPackage?.price || 0) - (b.basicPackage?.price || 0);
            if (sortBy === "price-desc") return (b.basicPackage?.price || 0) - (a.basicPackage?.price || 0);
            if (sortBy === "title") return (a.title || "").localeCompare(b.title || "");
            return 0;
        });
    }, [gigs, search, statusFilter, sortBy]);

    const handleDelete = async () => {
        if (!deleteModal.gigId) return;
        try {
            await deleteGigMutation.mutateAsync(deleteModal.gigId);
            toast.success("Service deleted successfully");
            setDeleteModal({ open: false, gigId: null });
        } catch (err) {
            toast.error("Failed to delete service");
        }
    };

    if (isLoading) {
        return <GigCardGridSkeleton count={6} />;
    }

    const cardBgColors = [
        "bg-gradient-to-br from-blue-500/10 to-indigo-500/10",
        "bg-gradient-to-br from-purple-500/10 to-pink-500/10",
        "bg-gradient-to-br from-amber-500/10 to-orange-500/10",
        "bg-gradient-to-br from-teal-500/10 to-emerald-500/10",
    ];

    return (
        <div className="min-h-screen bg-[#F8FAFC] dark:bg-zinc-950 font-plus-jakarta text-slate-800 dark:text-zinc-100">
            <ConfirmationModal
                isOpen={deleteModal.open}
                onCancel={() => setDeleteModal({ open: false, gigId: null })}
                onConfirm={handleDelete}
                title="Delete Service Offering?"
                message={`Are you sure you want to permanently delete "${deleteModal.title || 'this service'}"? This action cannot be undone.`}
                confirmLabel="Delete Service"
                type="danger"
                isLoading={deleteGigMutation.isPending}
            />

            <main className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 pt-20 sm:pt-24 pb-24">

                {/* ── Unboxed Page Header with Bottom Divider ── */}
                <div className="pb-4 border-b border-slate-200/80 dark:border-zinc-800 mb-4 sm:mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-zinc-50 tracking-tight">
                            Gig Dashboard
                        </h1>
                        <p className="text-body-sm text-slate-500 dark:text-zinc-400 font-medium mt-1">
                            Create, edit, and optimize your active gigs to attract premium clients.
                        </p>
                    </div>

                    <button
                        onClick={() => router.push("/seller/create-gig")}
                        className="h-10 px-4 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-700 hover:via-indigo-700 hover:to-purple-700 text-white font-bold rounded-md flex items-center justify-center gap-2 shadow-2xs active:scale-95 transition-all cursor-pointer w-full sm:w-auto text-sm shrink-0"
                    >
                        <Plus size={16} strokeWidth={2.5} />
                        <span>Create Gig</span>
                    </button>
                </div>

                {/* ── Quick State Filter Tabs & Control Bar ── */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 pb-3.5 mb-5 border-b border-slate-200/60 dark:border-zinc-800">
                    {/* Left: State Filter Tabs */}
                    <div className="flex items-center gap-2 overflow-x-auto scrollbar-none py-1">
                        {(["All", "Active", "Draft"] as const).map((f) => {
                            const count = f === "All" ? metrics.total : f === "Active" ? metrics.active : metrics.drafts;
                            const isActive = statusFilter === f;
                            return (
                                <button
                                    key={f}
                                    onClick={() => setStatusFilter(f)}
                                    className={`h-10 px-3.5 flex items-center gap-2 rounded-md text-sm font-semibold transition-all cursor-pointer shrink-0 border ${
                                        isActive
                                            ? "bg-[#673DE6]/10 dark:bg-[#673DE6]/20 text-[#673DE6] dark:text-[#A78BFA] font-bold border-transparent"
                                            : "bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800/80 shadow-2xs"
                                    }`}
                                >
                                    <span>{f}</span>
                                    <span className={`text-xs font-semibold tabular-nums ${
                                        isActive
                                            ? "text-[#673DE6] dark:text-[#A78BFA]"
                                            : "text-slate-400 dark:text-zinc-500"
                                    }`}>
                                        {count}
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    {/* Right: Search, Sort & View Mode Controls */}
                    <div className="flex items-center gap-3 shrink-0 self-end sm:self-auto flex-wrap sm:flex-nowrap">
                        {/* Search Input Bar */}
                        <div className="h-10 px-3.5 flex items-center gap-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-md text-sm font-semibold text-slate-900 dark:text-zinc-100 shadow-2xs transition-all w-full sm:w-64">
                            <Search className="w-4 h-4 text-slate-400 shrink-0" />
                            <input
                                type="text"
                                placeholder="Search services..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full bg-transparent text-sm font-semibold text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 font-normal outline-none"
                            />
                            {search && (
                                <button
                                    onClick={() => setSearch("")}
                                    className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer ml-1"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            )}
                        </div>

                        {/* Sort Dropdown */}
                        <div className="relative shrink-0">
                            <button
                                type="button"
                                onClick={() => setIsSortOpen(!isSortOpen)}
                                className="h-10 px-3.5 flex items-center gap-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-md text-sm font-semibold text-slate-900 dark:text-zinc-100 hover:bg-slate-50 dark:hover:bg-zinc-800/80 shadow-2xs cursor-pointer shrink-0"
                            >
                                <ArrowUpDown size={15} className="text-slate-500 shrink-0" />
                                <span>
                                    {sortBy === "newest" ? "Newest" : sortBy === "price-asc" ? "Price: Low to High" : sortBy === "price-desc" ? "Price: High to Low" : "Title: A-Z"}
                                </span>
                                <ChevronDown className={`w-3.5 h-3.5 text-slate-500 transition-transform duration-200 ${isSortOpen ? "rotate-180" : ""}`} />
                            </button>

                            <AnimatePresence>
                                {isSortOpen && (
                                    <>
                                        <motion.div
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            exit={{ opacity: 0 }}
                                            onClick={() => setIsSortOpen(false)}
                                            className="fixed inset-0 z-40"
                                        />
                                        <motion.div
                                            initial={{ opacity: 0, y: 8, scale: 0.95 }}
                                            animate={{ opacity: 1, y: 0, scale: 1 }}
                                            exit={{ opacity: 0, y: 8, scale: 0.95 }}
                                            className="absolute right-0 top-full mt-2 w-52 bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 shadow-2xl rounded-md z-50 overflow-hidden"
                                        >
                                            <div className="p-1.5 flex flex-col gap-0.5">
                                                {[
                                                    { id: "newest", label: "Newest arrivals" },
                                                    { id: "price-asc", label: "Price: Low to High" },
                                                    { id: "price-desc", label: "Price: High to Low" },
                                                    { id: "title", label: "Title: A-Z" },
                                                ].map((opt) => (
                                                    <button
                                                        key={opt.id}
                                                        type="button"
                                                        onClick={() => {
                                                            setSortBy(opt.id as any);
                                                            setIsSortOpen(false);
                                                        }}
                                                        className={`w-full text-left px-4 py-2.5 rounded-md text-sm font-semibold transition-all flex items-center justify-between cursor-pointer ${
                                                            sortBy === opt.id
                                                                ? "text-blue-600 dark:text-blue-400 bg-blue-50/60 dark:bg-blue-900/30"
                                                                : "text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800"
                                                        }`}
                                                    >
                                                        <span>{opt.label}</span>
                                                        {sortBy === opt.id && <Check className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />}
                                                    </button>
                                                ))}
                                            </div>
                                        </motion.div>
                                    </>
                                )}
                            </AnimatePresence>
                        </div>

                        {/* Grid / List View Mode Toggle */}
                        <div className="flex items-center gap-1 bg-slate-100/90 dark:bg-zinc-900/90 p-1 rounded-md border border-slate-200/80 dark:border-zinc-800 shadow-2xs shrink-0">
                            <button
                                type="button"
                                onClick={() => handleViewModeChange("grid")}
                                className={`p-1.5 rounded-[4px] transition-all cursor-pointer ${
                                    viewMode === "grid"
                                        ? "bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 shadow-2xs border border-slate-200/80 dark:border-zinc-700/80"
                                        : "text-slate-400 dark:text-zinc-500 hover:text-slate-700 dark:hover:text-zinc-300"
                                }`}
                                title="Grid view"
                            >
                                <LayoutGrid className="w-4 h-4" />
                            </button>
                            <button
                                type="button"
                                onClick={() => handleViewModeChange("list")}
                                className={`p-1.5 rounded-[4px] transition-all cursor-pointer ${
                                    viewMode === "list"
                                        ? "bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 shadow-2xs border border-slate-200/80 dark:border-zinc-700/80"
                                        : "text-slate-400 dark:text-zinc-500 hover:text-slate-700 dark:hover:text-zinc-300"
                                }`}
                                title="List view"
                            >
                                <List className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                </div>

                {/* ── Services Display Grid / List ── */}
                {filteredGigs.length > 0 ? (
                    <div className={viewMode === "grid" ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6" : "space-y-4"}>
                        {filteredGigs.map((gig: any, i: number) => {
                            const price = gig.basicPackage?.price || 0;
                            const deliveryDays = gig.basicPackage?.deliveryDays || 3;
                            const categoryName = gig.category || gig.subCategory || "Service";

                            if (viewMode === "list") {
                                return (
                                    <div
                                        key={gig._id || i}
                                        className="group bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:shadow-lg transition-all duration-300 shadow-2xs"
                                    >
                                        <div className="flex items-center gap-4 flex-1 min-w-0">
                                            <div className="w-20 h-20 rounded-xl overflow-hidden bg-slate-100 shrink-0 relative border border-slate-200/60">
                                                {gig.images?.[0] ? (
                                                    <img src={gig.images[0]} alt={gig.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center text-slate-400">
                                                        <Briefcase size={28} />
                                                    </div>
                                                )}
                                                <span className={`absolute top-1 left-1 w-2.5 h-2.5 rounded-full ${gig.isActive ? 'bg-emerald-500' : 'bg-slate-400'} border-2 border-white shadow-xs`} />
                                            </div>

                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center gap-2 mb-1">
                                                    <span className="text-[11px] font-bold px-2 py-0.5 bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 rounded-md uppercase tracking-wider">
                                                        {categoryName}
                                                    </span>
                                                    <span className={`text-[11px] font-extrabold px-2 py-0.5 rounded-md ${gig.isActive ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400' : 'bg-slate-100 text-slate-500'}`}>
                                                        {gig.isActive ? 'Active' : 'Draft'}
                                                    </span>
                                                </div>
                                                <h3 className="text-body-sm font-bold text-slate-900 dark:text-zinc-100 truncate group-hover:text-blue-600 transition-colors">
                                                    {gig.title}
                                                </h3>
                                                <div className="flex items-center gap-4 mt-1 text-caption text-slate-500 dark:text-zinc-400 font-medium">
                                                    <span className="flex items-center gap-1"><Clock size={12} /> {deliveryDays} days delivery</span>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between sm:justify-end gap-6 w-full sm:w-auto pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-zinc-800 shrink-0">
                                            <div className="text-right">
                                                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Starting at</span>
                                                <span className="text-lg font-bold text-slate-900 dark:text-zinc-50 font-mono tabular-nums">
                                                    ₹{price.toLocaleString('en-IN')}
                                                </span>
                                            </div>

                                            <div className="flex items-center gap-2">
                                                <button
                                                    onClick={() => router.push(`/seller/edit-gig/${gig._id}`)}
                                                    className="h-9 px-3.5 bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-600 font-bold rounded-xl text-caption transition-all flex items-center gap-1.5 cursor-pointer"
                                                >
                                                    <Edit3 size={13} />
                                                    <span>Edit</span>
                                                </button>

                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <button className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 flex items-center justify-center transition-all cursor-pointer border-0">
                                                            <MoreVertical size={16} />
                                                        </button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end" className="w-44 rounded-xl shadow-xl">
                                                        <DropdownMenuItem onClick={() => router.push(`/service/${gig._id}?from=seller`)} className="cursor-pointer text-body-sm font-medium">
                                                            <Eye className="mr-2 text-slate-400" size={14} /> Preview Page
                                                        </DropdownMenuItem>
                                                        <DropdownMenuSeparator />
                                                        <DropdownMenuItem onClick={() => setDeleteModal({ open: true, gigId: gig._id, title: gig.title })} className="text-rose-600 dark:text-rose-400 cursor-pointer text-body-sm font-medium">
                                                            <Trash2 className="mr-2" size={14} /> Delete Gig
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </div>
                                        </div>
                                    </div>
                                );
                            }

                            return (
                                <div
                                    key={gig._id}
                                    className="group flex flex-col bg-white dark:bg-zinc-900 rounded-2xl overflow-hidden border border-slate-200/80 dark:border-zinc-800 shadow-sm hover:shadow-md transition-all duration-300 relative"
                                >
                                    {/* Image Banner */}
                                    <div className="h-44 sm:h-48 relative overflow-hidden bg-slate-100 dark:bg-zinc-800">
                                        {gig.images && gig.images.length > 0 ? (
                                            <img
                                                src={gig.images[0]}
                                                alt={gig.title}
                                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-slate-400">
                                                <Briefcase size={42} strokeWidth={1.5} />
                                            </div>
                                        )}

                                        {/* Status Pill Badge */}
                                        <div className="absolute top-3 left-3 z-10">
                                            <div className="flex items-center gap-1.5 px-3 py-1 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md rounded-full shadow-2xs border border-slate-200/80 dark:border-zinc-800">
                                                <span className={`w-2 h-2 rounded-full ${gig.isActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
                                                <span className="text-[11px] font-bold text-slate-800 dark:text-zinc-100 uppercase tracking-wider">
                                                    {gig.isActive ? "Active" : "Draft"}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Category Badge Overlay */}
                                        <div className="absolute bottom-3 left-3 z-10">
                                            <span className="px-3 py-1 bg-slate-900/85 dark:bg-zinc-950/85 backdrop-blur-md text-white text-[10.5px] font-bold rounded-full uppercase tracking-wider shadow-2xs border border-white/10">
                                                {categoryName}
                                            </span>
                                        </div>

                                        {/* Dropdown Menu Button */}
                                        <div className="absolute top-3 right-3 opacity-90 group-hover:opacity-100 transition-opacity z-10">
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <button className="w-8.5 h-8.5 rounded-full bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md shadow-md text-slate-700 dark:text-zinc-200 flex items-center justify-center hover:bg-white transition-all cursor-pointer border-0">
                                                        <MoreHorizontal size={18} />
                                                    </button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end" className="w-44 rounded-xl shadow-xl">
                                                    <DropdownMenuItem onClick={() => router.push(`/seller/edit-gig/${gig._id}`)} className="cursor-pointer text-body-sm font-medium">
                                                        <Edit3 className="mr-2 text-slate-400" size={14} /> Edit Service
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem onClick={() => router.push(`/service/${gig._id}?from=seller`)} className="cursor-pointer text-body-sm font-medium">
                                                        <Eye className="mr-2 text-slate-400" size={14} /> Preview Page
                                                    </DropdownMenuItem>
                                                    <DropdownMenuSeparator />
                                                    <DropdownMenuItem onClick={() => setDeleteModal({ open: true, gigId: gig._id, title: gig.title })} className="text-rose-600 dark:text-rose-400 cursor-pointer text-body-sm font-medium">
                                                        <Trash2 className="mr-2" size={14} /> Delete Service
                                                    </DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </div>
                                    </div>

                                    {/* Card Content */}
                                    <div className="p-5 flex flex-col flex-1 justify-between gap-4">
                                        <div>
                                            <h3 className="text-body-reg font-bold text-slate-900 dark:text-zinc-100 line-clamp-2 group-hover:text-blue-600 transition-colors leading-snug">
                                                {gig.title}
                                            </h3>
                                        </div>

                                        <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-zinc-800/80">
                                            {/* Delivery Days & Revisions / Scope Info */}
                                            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-zinc-400">
                                                <span className="flex items-center gap-1.5"><Clock size={13} className="text-slate-400 shrink-0" /> {deliveryDays} Days Delivery</span>
                                                <span className="flex items-center gap-1.5 text-slate-700 dark:text-zinc-300 font-semibold">
                                                    <RotateCcw size={13} className="text-blue-500 shrink-0" />
                                                    {gig.basicPackage?.revisions ? (
                                                        gig.basicPackage.revisions >= 99 || gig.basicPackage.revisions < 0
                                                            ? "Unlimited Revisions"
                                                            : `${gig.basicPackage.revisions} Revisions`
                                                    ) : (
                                                        "Standard Scope"
                                                    )}
                                                </span>
                                            </div>

                                            <div className="flex items-center justify-between">
                                                <span className="text-caption font-bold text-slate-400 uppercase tracking-wider">Starting at</span>
                                                <div className="text-xl font-extrabold text-slate-900 dark:text-zinc-50 font-mono tabular-nums">
                                                    ₹{price.toLocaleString('en-IN')}
                                                </div>
                                            </div>

                                            {/* Action Buttons */}
                                            <div className="grid grid-cols-2 gap-2 pt-1">
                                                <button
                                                    onClick={() => router.push(`/seller/edit-gig/${gig._id}`)}
                                                    className="h-9 px-3 bg-white hover:bg-blue-50/80 dark:bg-zinc-800 dark:hover:bg-blue-950/40 text-slate-700 hover:text-blue-600 dark:text-zinc-200 dark:hover:text-blue-400 font-bold rounded-md text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer border border-slate-200/80 dark:border-zinc-700/80 shadow-2xs"
                                                >
                                                    <Edit3 size={13} />
                                                    <span>Edit</span>
                                                </button>
                                                <button
                                                    onClick={() => router.push(`/service/${gig._id}?from=seller`)}
                                                    className="h-9 px-3 bg-white hover:bg-slate-100 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 font-bold rounded-md text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer border border-slate-200/80 dark:border-zinc-700/80 shadow-2xs"
                                                >
                                                    <Eye size={13} />
                                                    <span>Preview</span>
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    /* Empty State */
                    <div className="py-20 px-6 flex flex-col items-center justify-center text-center border border-dashed border-slate-200 dark:border-zinc-800 rounded-3xl bg-white dark:bg-zinc-900/50 shadow-2xs">
                        <div className="w-16 h-16 rounded-2xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-4">
                            <Layers size={32} />
                        </div>
                        <h3 className="text-lg font-bold text-slate-900 dark:text-zinc-100">
                            {search || statusFilter !== "All" ? "No matching services found" : "No Service Offerings Created Yet"}
                        </h3>
                        <p className="text-body-sm text-slate-500 dark:text-zinc-400 font-medium max-w-md mt-1 mb-6">
                            {search || statusFilter !== "All"
                                ? "Try adjusting your search terms or status filters to find your service offering."
                                : "Start offering your skills to clients worldwide by publishing your first gig on FreelanceHub."}
                        </p>
                        <button
                            onClick={() => router.push("/seller/create-gig")}
                            className="h-11 px-6 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-bold rounded-xl flex items-center justify-center gap-2 shadow-md shadow-blue-500/20 active:scale-95 transition-all cursor-pointer text-body-sm"
                        >
                            <Plus size={18} strokeWidth={2.5} />
                            <span>Create Your First Gig</span>
                        </button>
                    </div>
                )}
            </main>
        </div>
    );
}