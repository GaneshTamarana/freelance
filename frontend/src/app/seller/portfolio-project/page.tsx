"use client";

import React, { useState } from "react";
import {
    Search, Plus, ArrowLeft, Edit3, Trash2,
    Briefcase, ExternalLink, Loader2, Sparkles, FolderKanban
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { freelanceApi } from "@/lib/freelance-api";
import { useMyProfile } from "@/hooks/freelance/useSellerProfile";
import SellerWorkspaceHeader from "@/app/seller/components/layout/SellerWorkspaceHeader";
import { toast } from "sonner";

export default function PortfolioProjectsListPage() {
    const router = useRouter();
    const queryClient = useQueryClient();
    const [search, setSearch] = useState("");
    const [categoryFilter, setCategoryFilter] = useState("All");
    const [deletingId, setDeletingId] = useState<string | null>(null);

    const { data: profile, isLoading } = useMyProfile();
    const portfolio = profile?.portfolio || [];

    const filteredItems = portfolio.filter((item: any) => {
        const matchesSearch =
            item.title?.toLowerCase().includes(search.toLowerCase()) ||
            item.description?.toLowerCase().includes(search.toLowerCase());
        const matchesCategory = categoryFilter === "All" || item.category === categoryFilter;
        return matchesSearch && matchesCategory;
    });

    const handleDelete = async (e: React.MouseEvent, id: string) => {
        e.stopPropagation();
        if (!confirm("Are you sure you want to delete this project?")) return;
        setDeletingId(id);
        try {
            await freelanceApi.removePortfolioItem(id);
            toast.success("Project removed from portfolio");
            queryClient.invalidateQueries({ queryKey: ["seller-profile", "me"] });
        } catch (err) {
            toast.error("Failed to delete project");
        } finally {
            setDeletingId(null);
        }
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-[#F4F6F9] dark:bg-zinc-950 flex items-center justify-center pt-[80px]">
                <div className="flex flex-col items-center gap-3">
                    <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
                    <p className="text-caption font-semibold text-slate-500 dark:text-zinc-400">Loading portfolio projects...</p>
                </div>
            </div>
        );
    }

    const categories = ["All", ...new Set(portfolio.map((p: any) => p.category).filter(Boolean)) as any];

    return (
        <div className="min-h-screen bg-[#F4F6F9] dark:bg-zinc-950 font-plus-jakarta font-sans pb-20 text-slate-900 dark:text-zinc-100">
            <SellerWorkspaceHeader />

            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 pt-[80px]">

                {/* ── Unboxed Minimal Page Header ── */}
                <div className="pb-5 border-b border-slate-200/80 dark:border-zinc-800 mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2 mb-1.5">
                            <button
                                onClick={() => router.push("/seller/profile")}
                                className="text-body-sm font-semibold text-slate-500 dark:text-zinc-400 hover:text-blue-600 dark:hover:text-blue-400 flex items-center gap-1 transition-colors cursor-pointer"
                            >
                                <ArrowLeft size={14} />
                                <span>Profile</span>
                            </button>
                            <span className="text-slate-300 dark:text-zinc-700">/</span>
                            <span className="text-caption font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 px-2 py-0.5 rounded uppercase tracking-wider">
                                Management
                            </span>
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-zinc-50 tracking-tight">
                            Portfolio Projects
                        </h1>
                        <p className="text-body-sm text-slate-500 dark:text-zinc-400 font-medium mt-1">
                            Showcase your best past work, case studies, and achievements to prospective clients.
                        </p>
                    </div>

                    {/* Action Button */}
                    <div className="flex items-center gap-2.5 w-full sm:w-auto shrink-0">
                        <button
                            onClick={() => router.push("/seller/portfolio-project/add")}
                            className="h-10 px-4 flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-sm font-bold shadow-xs shadow-blue-500/20 cursor-pointer transition-all"
                        >
                            <Plus size={16} />
                            <span>Add New Project</span>
                        </button>
                    </div>
                </div>

                {/* ── Filter Bar ── */}
                <div className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-xl p-3 mb-6 flex flex-col sm:flex-row items-center gap-3 shadow-2xs">
                    <div className="relative flex-1 w-full">
                        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Search portfolio projects..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full h-10 pl-10 pr-4 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg text-xs font-medium focus:outline-none focus:border-blue-500 transition-colors"
                        />
                    </div>

                    {categories.length > 1 && (
                        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
                            {categories.map((cat: string) => (
                                <button
                                    key={cat}
                                    onClick={() => setCategoryFilter(cat)}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 cursor-pointer ${
                                        categoryFilter === cat
                                            ? "bg-blue-600 text-white shadow-2xs"
                                            : "bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 hover:bg-slate-200 dark:hover:bg-zinc-700"
                                    }`}
                                >
                                    {cat}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {/* ── Projects Grid ── */}
                {filteredItems.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                        {filteredItems.map((item: any, idx: number) => {
                            const itemId = item._id || item.id || `${idx}`;
                            const displayImage = item.imageUrl || item.image || item.images?.[0] || "https://images.unsplash.com/photo-1551288049-bebda4e38f71?q=80&w=600&auto=format&fit=crop";

                            return (
                                <div
                                    key={itemId}
                                    onClick={() => router.push(`/seller/portfolio-project/${itemId}`)}
                                    className="group bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 flex flex-col justify-between cursor-pointer"
                                >
                                    <div>
                                        <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100 dark:bg-zinc-800">
                                            <img
                                                src={displayImage}
                                                alt={item.title}
                                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                            />
                                            {item.category && (
                                                <span className="absolute top-3 left-3 bg-slate-900/85 backdrop-blur-md text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded shadow-xs">
                                                    {item.category}
                                                </span>
                                            )}
                                        </div>

                                        <div className="p-4 sm:p-5">
                                            <h3 className="text-body-reg font-bold text-slate-900 dark:text-zinc-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors line-clamp-1">
                                                {item.title}
                                            </h3>
                                            {item.description && (
                                                <p className="text-caption font-medium text-slate-500 dark:text-zinc-400 line-clamp-2 mt-1.5 leading-relaxed">
                                                    {item.description}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="px-4 sm:px-5 py-3 bg-slate-50/60 dark:bg-zinc-800/40 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between">
                                        <span className="text-xs font-bold text-blue-600 dark:text-blue-400 group-hover:underline">
                                            View Details →
                                        </span>
                                        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                                            <button
                                                onClick={() => router.push(`/seller/portfolio-project/${itemId}/edit`)}
                                                className="p-1.5 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-md hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
                                                title="Edit"
                                            >
                                                <Edit3 size={14} />
                                            </button>
                                            <button
                                                onClick={(e) => handleDelete(e, itemId)}
                                                disabled={deletingId === itemId}
                                                className="p-1.5 text-slate-400 hover:text-rose-600 rounded-md hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                                                title="Delete"
                                            >
                                                {deletingId === itemId ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center py-16 px-4 text-center bg-white dark:bg-zinc-900 rounded-2xl border border-dashed border-slate-200 dark:border-zinc-800">
                        <div className="w-12 h-12 rounded-full bg-blue-50 dark:bg-blue-950/50 flex items-center justify-center text-blue-600 dark:text-blue-400 mb-3">
                            <FolderKanban size={24} />
                        </div>
                        <h3 className="text-body-reg font-bold text-slate-800 dark:text-zinc-200">No portfolio projects found</h3>
                        <p className="text-caption font-medium text-slate-500 dark:text-zinc-400 mt-1 max-w-sm">
                            {search ? "No projects match your current search criteria." : "Start building your credibility by adding your past projects and case studies."}
                        </p>
                        <button
                            onClick={() => router.push("/seller/portfolio-project/add")}
                            className="mt-4 h-9.5 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
                        >
                            <Plus size={15} />
                            <span>Add First Project</span>
                        </button>
                    </div>
                )}

            </div>
        </div>
    );
}
