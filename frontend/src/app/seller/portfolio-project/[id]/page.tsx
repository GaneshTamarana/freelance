"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
    ArrowLeft, Trash2, Loader2, Edit3,
    Eye, Calendar, ExternalLink, Sparkles, Tag, Clock, Layers
} from "lucide-react";
import { useRouter, useParams } from "next/navigation";
import { freelanceApi } from "@/lib/freelance-api";
import { toast } from "sonner";
import SellerWorkspaceHeader from "@/app/seller/components/layout/SellerWorkspaceHeader";

export default function PortfolioProjectDetailPage() {
    const router = useRouter();
    const { id } = useParams();
    const [project, setProject] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isDeleting, setIsDeleting] = useState(false);

    useEffect(() => {
        const fetchProject = async () => {
            try {
                const profile = await freelanceApi.getMyProfile();
                const found = profile.portfolio?.find((p: any) => (p._id || p.id) === id);
                if (!found) {
                    toast.error("Project not found in your portfolio");
                    router.push("/seller/profile");
                    return;
                }
                setProject(found);
            } catch (err) {
                toast.error("Failed to load project details");
                router.push("/seller/profile");
            } finally {
                setIsLoading(false);
            }
        };
        fetchProject();
    }, [id, router]);

    const handleDelete = async () => {
        if (!confirm("Are you sure you want to delete this project from your portfolio?")) return;

        try {
            setIsDeleting(true);
            await freelanceApi.removePortfolioItem(id as string);
            toast.success("Project removed from portfolio");
            router.push("/seller/profile");
        } catch (err) {
            toast.error("Failed to delete project");
            setIsDeleting(false);
        }
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-[#F4F6F9] dark:bg-zinc-950 flex items-center justify-center pt-[80px]">
                <div className="flex flex-col items-center gap-3">
                    <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
                    <p className="text-caption font-semibold text-slate-500 dark:text-zinc-400">Loading project details...</p>
                </div>
            </div>
        );
    }

    if (!project) return null;

    const displayImage = project.imageUrl || project.image || project.images?.[0] || "https://images.unsplash.com/photo-1551288049-bebda4e38f71?q=80&w=1200&auto=format&fit=crop";
    const showcaseGallery = project.images && project.images.length > 1 ? project.images.slice(1) : (project.showcaseImages || []);
    const skillsArr = project.skills || project.tags || [];
    const liveUrl = project.projectUrl || project.link || "";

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
                                <span>Portfolio</span>
                            </button>
                            <span className="text-slate-300 dark:text-zinc-700">/</span>
                            <span className="text-caption font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 px-2 py-0.5 rounded uppercase tracking-wider">
                                {project.category || "Project"}
                            </span>
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-zinc-50 tracking-tight">
                            {project.title}
                        </h1>
                        <p className="text-body-sm text-slate-500 dark:text-zinc-400 font-medium mt-1">
                            {project.clientName ? `Client: ${project.clientName}` : "Portfolio Project Showcase"}
                        </p>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center gap-2.5 w-full sm:w-auto shrink-0">
                        {liveUrl && (
                            <a
                                href={liveUrl.startsWith("http") ? liveUrl : `https://${liveUrl}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="h-10 px-4 flex items-center gap-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-md text-sm font-bold text-slate-900 dark:text-zinc-100 hover:bg-slate-50 dark:hover:bg-zinc-800/80 shadow-2xs cursor-pointer transition-all"
                            >
                                <ExternalLink size={14} className="text-slate-500 dark:text-zinc-400" />
                                <span>Live Project</span>
                            </a>
                        )}
                        <button
                            onClick={() => router.push(`/seller/portfolio-project/${id}/edit`)}
                            className="h-10 px-4 flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-sm font-bold shadow-xs shadow-blue-500/20 cursor-pointer transition-all"
                        >
                            <Edit3 size={14} />
                            <span>Edit Project</span>
                        </button>
                        <button
                            onClick={handleDelete}
                            disabled={isDeleting}
                            className="h-10 px-3.5 flex items-center justify-center bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/40 border border-rose-200/60 dark:border-rose-900/60 rounded-md text-sm font-bold shadow-2xs cursor-pointer transition-all"
                            title="Delete Project"
                        >
                            {isDeleting ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
                        </button>
                    </div>
                </div>

                {/* ── Main Layout Grid ── */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

                    {/* Main Content (8 Cols) */}
                    <div className="lg:col-span-8 space-y-6">

                        {/* Hero Image Card */}
                        <div className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-2xs">
                            <div className="relative aspect-[16/9] w-full bg-slate-100 dark:bg-zinc-800">
                                <img
                                    src={displayImage}
                                    alt={project.title}
                                    className="w-full h-full object-cover"
                                />
                            </div>
                        </div>

                        {/* Project Description */}
                        <div className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl p-6 sm:p-7 shadow-2xs">
                            <h2 className="text-heading-h5 font-bold text-slate-900 dark:text-zinc-100 mb-3 tracking-tight">
                                Project Overview
                            </h2>
                            <p className="text-body-reg text-slate-600 dark:text-zinc-300 leading-relaxed whitespace-pre-line break-all">
                                {project.description || "No description provided for this portfolio project."}
                            </p>
                        </div>

                        {/* Showcase Gallery */}
                        {showcaseGallery.length > 0 && (
                            <div className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl p-6 sm:p-7 shadow-2xs">
                                <h3 className="text-heading-h6 font-bold text-slate-900 dark:text-zinc-100 mb-4 tracking-tight">
                                    Project Gallery ({showcaseGallery.length})
                                </h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {showcaseGallery.map((imgUrl: string, idx: number) => (
                                        <div key={idx} className="relative aspect-[16/10] rounded-xl overflow-hidden border border-slate-200 dark:border-zinc-800 bg-slate-100 dark:bg-zinc-800">
                                            <img
                                                src={imgUrl}
                                                alt={`Gallery ${idx + 1}`}
                                                className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                                            />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                    </div>

                    {/* Sidebar Metadata (4 Cols) */}
                    <div className="lg:col-span-4 space-y-6">

                        {/* Project Details Card */}
                        <div className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl p-5 sm:p-6 shadow-2xs">
                            <h3 className="text-body-reg font-bold text-slate-900 dark:text-zinc-100 mb-4">
                                Project Details
                            </h3>

                            <div className="space-y-4">
                                <div>
                                    <span className="text-caption font-semibold text-slate-400 dark:text-zinc-500 uppercase tracking-wider block">
                                        Category
                                    </span>
                                    <span className="text-body-sm font-bold text-slate-900 dark:text-zinc-100 mt-0.5 block">
                                        {project.category || "General"}
                                    </span>
                                </div>

                                {project.clientName && (
                                    <div className="pt-3 border-t border-slate-100 dark:border-zinc-800">
                                        <span className="text-caption font-semibold text-slate-400 dark:text-zinc-500 uppercase tracking-wider block">
                                            Client / Industry
                                        </span>
                                        <span className="text-body-sm font-bold text-slate-900 dark:text-zinc-100 mt-0.5 block">
                                            {project.clientName}
                                        </span>
                                    </div>
                                )}

                                {project.metrics && project.metrics.length > 0 && (
                                    <div className="pt-3 border-t border-slate-100 dark:border-zinc-800 space-y-2">
                                        {project.metrics.map((m: any, i: number) => (
                                            <div key={i} className="flex justify-between items-center text-body-sm">
                                                <span className="text-slate-500 dark:text-zinc-400 font-medium">{m.label}</span>
                                                <span className="font-bold text-slate-900 dark:text-zinc-100 font-mono">{m.value}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Skills & Technologies Card */}
                        {skillsArr.length > 0 && (
                            <div className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl p-5 sm:p-6 shadow-2xs">
                                <h3 className="text-body-reg font-bold text-slate-900 dark:text-zinc-100 mb-3">
                                    Skills & Technologies
                                </h3>
                                <div className="flex flex-wrap gap-2">
                                    {skillsArr.map((skill: string, idx: number) => (
                                        <span
                                            key={idx}
                                            className="px-2.5 py-1 rounded-md bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 text-caption font-bold"
                                        >
                                            {skill}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Project Actions Box */}
                        <div className="bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/40 rounded-2xl p-5 shadow-2xs">
                            <div className="flex items-center gap-2 mb-2 text-blue-600 dark:text-blue-400">
                                <Sparkles size={16} />
                                <h4 className="text-body-sm font-bold">Public Showcase</h4>
                            </div>
                            <p className="text-caption font-medium text-slate-600 dark:text-zinc-400 leading-relaxed mb-4">
                                This project is visible to clients on your public seller profile and service pages.
                            </p>
                            <button
                                onClick={() => router.push("/seller/profile")}
                                className="w-full h-9 flex items-center justify-center gap-1.5 bg-white dark:bg-zinc-900 border border-blue-200 dark:border-blue-800/60 rounded-md text-xs font-bold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                            >
                                <span>View on Profile</span>
                            </button>
                        </div>

                    </div>
                </div>

            </div>
        </div>
    );
}
