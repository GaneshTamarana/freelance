"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bookmark, BookmarkX, Star, Clock, Briefcase, Search, ArrowLeft, Eye, Send } from "lucide-react";
import { useSession } from "next-auth/react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getAvatarUrl } from "@/lib/utils";
import SellerWorkspaceHeader from "@/app/seller/components/layout/SellerWorkspaceHeader";
import { toast } from "sonner";
import { freelanceApi } from "@/lib/freelance-api";

import { ProjectCardListSkeleton } from "@/components/skeletons/variants/ProjectCardListSkeleton";

export default function SavedProjectsPage() {
    const router = useRouter();
    const { data: session, status } = useSession();
    const queryClient = useQueryClient();

    const [projects, setProjects] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");

    const fetchSavedProjects = async () => {
        setLoading(true);
        try {
            // 1. Fetch from API
            const apiData = await freelanceApi.getSavedProjects().catch(() => []);
            
            // 2. Fetch from LocalStorage
            let localList: any[] = [];
            if (typeof window !== "undefined") {
                const raw = localStorage.getItem("saved_projects");
                if (raw && raw.trim() && raw !== "undefined") {
                    try {
                        localList = JSON.parse(raw);
                        if (!Array.isArray(localList)) localList = [];
                    } catch (e) {}
                }
            }

            // 3. Combine both sources cleanly without duplicates
            const combinedMap = new Map<string, any>();
            (apiData || []).forEach((p: any) => {
                const id = p._id || p.id;
                if (id) combinedMap.set(String(id), p);
            });
            localList.forEach((p: any) => {
                const id = p._id || p.id;
                if (id && !combinedMap.has(String(id))) {
                    combinedMap.set(String(id), p);
                }
            });

            setProjects(Array.from(combinedMap.values()));
        } catch (err) {
            console.error("Failed to load saved projects", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (status === "authenticated" || status === "unauthenticated") {
            fetchSavedProjects();
        }
    }, [status]);

    const handleUnsave = async (projectId: string, e: React.MouseEvent) => {
        e.stopPropagation();
        e.preventDefault();
        try {
            // Optimistically update list
            setProjects(prev => prev.filter(p => String(p._id || p.id) !== String(projectId)));

            // Update localStorage
            if (typeof window !== "undefined") {
                const raw = localStorage.getItem("saved_projects");
                if (raw && raw.trim() && raw !== "undefined") {
                    try {
                        const localList = JSON.parse(raw);
                        if (Array.isArray(localList)) {
                            const updated = localList.filter((p: any) => String(p._id || p.id) !== String(projectId));
                            localStorage.setItem("saved_projects", JSON.stringify(updated));
                        }
                    } catch (err) {}
                }
            }

            // Call API to unsave
            await freelanceApi.unsaveProject(projectId).catch(() => null);
            queryClient.invalidateQueries({ queryKey: ['marketplace-saved-projects'] });
            toast.success("Project removed from saved list");
        } catch (err) {
            console.error("Failed to unsave project", err);
            toast.error("Failed to unsave project");
            fetchSavedProjects(); // Refetch to sync state
        }
    };

    const filtered = projects.filter(p =>
        !search ||
        p.title?.toLowerCase().includes(search.toLowerCase()) ||
        p.description?.toLowerCase().includes(search.toLowerCase()) ||
        p.category?.toLowerCase().includes(search.toLowerCase()) ||
        p.skillsRequired?.some((s: string) => s.toLowerCase().includes(search.toLowerCase()))
    );

    if (loading) {
        return <ProjectCardListSkeleton count={4} />;
    }

    return (
        <div className="min-h-screen bg-slate-50 font-plus-jakarta text-slate-800">
            <SellerWorkspaceHeader />

            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 pt-[84px] pb-12">

                {/* Search & Collection Stats */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                    <div className="flex items-center flex-wrap gap-2">
                        <span className="px-2.5 py-1 bg-indigo-50 border border-indigo-100 rounded-lg text-[9.5px] font-bold text-indigo-600 uppercase tracking-widest">
                            {filtered.length} Saved Projects
                        </span>
                    </div>

                    {/* Localized Search Bar */}
                    <div className="w-full sm:max-w-xs shrink-0">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-3.5 h-3.5" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search saved projects..."
                                className="w-full pl-9 pr-3.5 py-2 h-9.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-850 placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 transition-all shadow-sm"
                            />
                        </div>
                    </div>
                </div>

                {/* Empty State */}
                {projects.length === 0 && (
                    <div className="flex flex-col items-center justify-center py-16 gap-5 bg-white rounded-2xl border border-slate-100 shadow-sm max-w-4xl mx-auto">
                        <div className="w-14 h-14 rounded-2xl bg-indigo-50 flex items-center justify-center">
                            <Bookmark size={28} className="text-indigo-400" />
                        </div>
                        <div className="text-center px-6">
                            <h2 className="text-lg font-bold text-slate-900 mb-1.5">You haven't saved any projects yet</h2>
                            <p className="text-xs text-slate-400 font-semibold max-w-sm mx-auto leading-relaxed">
                                Browse projects and tap the bookmark icon to save them here.
                            </p>
                        </div>
                        <button
                            onClick={() => router.push("/seller/marketplace")}
                            className="px-5 py-2.5 bg-indigo-600 text-white text-[11px] font-bold uppercase tracking-wider rounded-lg hover:bg-indigo-700 transition-colors shadow-md shadow-indigo-500/10 active:scale-95"
                        >
                            Browse Project Marketplace
                        </button>
                    </div>
                )}

                {/* No results from search */}
                {projects.length > 0 && filtered.length === 0 && (
                    <div className="flex flex-col items-center justify-center py-12 gap-3 bg-white rounded-2xl border border-slate-100 max-w-4xl mx-auto">
                        <Search size={28} className="text-gray-300" />
                        <p className="text-xs font-bold text-gray-400">No projects match &quot;{search}&quot;</p>
                        <button onClick={() => setSearch("")} className="text-xs font-bold text-indigo-500 hover:text-indigo-700">
                            Clear search filter
                        </button>
                    </div>
                )}

                {/* Project List */}
                <div className="space-y-4 max-w-5xl mx-auto">
                    <AnimatePresence>
                        {filtered.map((project, i) => {
                            const client = typeof project.clientId === 'object' ? project.clientId : null;
                            const clientName = client ? `${client.firstName || ""} ${client.lastName || ""}`.trim() : "Client";
                            const pId = project._id || project.id;

                            return (
                                <motion.div
                                    key={pId}
                                    layout
                                    initial={{ opacity: 0, y: 15 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -15 }}
                                    transition={{ duration: 0.3, delay: i * 0.05 }}
                                    onClick={() => router.push(`/seller/project/${pId}`)}
                                    className="bg-white rounded-2xl p-5 md:p-6 border border-slate-100 shadow-[0_4px_24px_rgba(0,0,0,0.01)] hover:shadow-[0_24px_48px_rgba(99,102,241,0.06)] hover:border-indigo-100/60 transition-all duration-300 flex flex-col gap-4.5 cursor-pointer relative group"
                                >
                                    {/* Header Row */}
                                    <div className="flex justify-between items-start gap-4">
                                        <div className="flex items-center gap-3">
                                            <div className="size-8.5 rounded-full bg-indigo-50 flex items-center justify-center overflow-hidden border border-indigo-100/30 shrink-0">
                                                {client?.avatar ? (
                                                    <img
                                                        src={getAvatarUrl(client.avatar)}
                                                        alt={clientName}
                                                        className="w-full h-full object-cover"
                                                    />
                                                ) : (
                                                    <span className="text-indigo-600 text-[10px] font-bold">
                                                        {(clientName.charAt(0) || "C").toUpperCase()}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="flex flex-col">
                                                <h3 className="text-sm md:text-[15px] font-bold text-slate-900 leading-tight group-hover:text-indigo-600 transition-colors">
                                                    {project.title}
                                                </h3>
                                                <span className="text-[10px] font-semibold text-slate-400 mt-0.5">
                                                    by {clientName}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Actions: Unsave */}
                                        <button
                                            onClick={(e) => handleUnsave(pId, e)}
                                            className="w-8 h-8 rounded-lg border border-slate-100 bg-white flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 hover:border-red-100 transition-all shadow-sm shrink-0"
                                            title="Unsave Project"
                                        >
                                            <BookmarkX size={14} />
                                        </button>
                                    </div>

                                    {/* Description */}
                                    <p className="text-xs font-semibold text-slate-500 leading-relaxed line-clamp-2">
                                        {project.description?.replace(/<[^>]*>/g, "")}
                                    </p>

                                    {/* Skill tags */}
                                    {project.skillsRequired?.length > 0 && (
                                        <div className="flex flex-wrap gap-1.5">
                                            {project.skillsRequired.map((skill: string) => (
                                                <span key={skill} className="px-2.5 py-1 bg-slate-50 text-slate-400 text-[9px] font-bold uppercase tracking-wider rounded-lg border border-slate-100">
                                                    {skill}
                                                </span>
                                            ))}
                                        </div>
                                    )}

                                    <div className="h-[1px] bg-slate-50" />

                                    {/* Footer stats & CTAs */}
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs font-semibold text-slate-400">
                                        <div className="flex items-center gap-5">
                                            <div className="flex flex-col">
                                                <span className="text-[8.5px] font-bold uppercase tracking-wider text-slate-300">Budget</span>
                                                <span className="text-xs font-bold text-slate-900 mt-0.5">
                                                    ₹{project.budgetMin?.toLocaleString() || 0} - ₹{project.budgetMax?.toLocaleString() || 0}
                                                </span>
                                            </div>
                                            <div className="flex flex-col border-l border-slate-100 pl-5">
                                                <span className="text-[8.5px] font-bold uppercase tracking-wider text-slate-300">Est. Duration</span>
                                                <span className="text-xs font-bold text-slate-900 mt-0.5 flex items-center gap-1">
                                                    <Clock size={11} className="text-indigo-500" />
                                                    {project.durationDays} Days
                                                </span>
                                            </div>
                                            {project.proposalCount > 0 && (
                                                <div className="flex flex-col border-l border-slate-100 pl-5 hidden sm:flex">
                                                    <span className="text-[8.5px] font-bold uppercase tracking-wider text-slate-300">Activity</span>
                                                    <span className="text-xs font-bold text-slate-900 mt-0.5">
                                                        {project.proposalCount} proposals
                                                    </span>
                                                </div>
                                            )}
                                        </div>

                                        <button
                                            onClick={() => router.push(`/seller/project/${pId}`)}
                                            className="h-8.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white text-[9px] font-bold uppercase tracking-[0.15em] rounded-lg flex items-center justify-center gap-1.5 active:scale-95 transition-all shadow shadow-indigo-500/5 group-hover:scale-[1.02]"
                                        >
                                            View & Apply
                                            <Send size={10} className="rotate-[-20deg]" />
                                        </button>
                                    </div>
                                </motion.div>
                            );
                        })}
                    </AnimatePresence>
                </div>

            </div>
        </div>
    );
}
