"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, ExternalLink, ArrowRight } from "lucide-react";
import { freelanceApi } from "@/lib/freelance-api";
import apiClient from "@/lib/api-client";
import { SellerProfile } from "@/types/freelance";
import MarketplaceHeader from "@/app/_shared/MarketplaceHeader";

export default function PublicPortfolioProjectDetailPage() {
    const params = useParams();
    const router = useRouter();
    const sellerId = params.id as string;
    const projectId = params.projectId as string;

    const [project, setProject] = useState<any>(null);
    const [seller, setSeller] = useState<SellerProfile | null>(null);
    const [userData, setUserData] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                let profile = await freelanceApi.getSellerProfile(sellerId);
                let fetchedUser: any = null;

                const userRes = await apiClient.get(`/users/${sellerId}`).then(res => res.data).catch(() => null);
                if (userRes) {
                    fetchedUser = userRes;
                    const resolvedId = userRes._id || userRes.id;
                    if (!profile && resolvedId) {
                        profile = await freelanceApi.getSellerProfile(resolvedId);
                    }
                }

                setSeller(profile);
                setUserData(fetchedUser);

                const foundProject = profile?.portfolio?.find((p: any) => String(p._id || p.id) === String(projectId));
                if (foundProject) {
                    setProject(foundProject);
                }
            } catch (err) {
                console.error("Error fetching project:", err);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [sellerId, projectId]);

    if (loading) {
        return (
            <div className="min-h-screen bg-[#F4F6F9] dark:bg-zinc-950 flex items-center justify-center font-plus-jakarta">
                <div className="flex flex-col items-center gap-3">
                    <div className="w-10 h-10 border-3 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                    <p className="text-caption font-semibold text-slate-500 dark:text-zinc-400">Loading project details...</p>
                </div>
            </div>
        );
    }

    if (!project) {
        return (
            <div className="min-h-screen bg-[#F4F6F9] dark:bg-zinc-950 flex flex-col items-center justify-center gap-4 text-center px-4 font-plus-jakarta">
                <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-zinc-800 flex items-center justify-center text-slate-400 text-2xl font-bold">?</div>
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-zinc-100 tracking-tight">Project Not Found</h1>
                <p className="text-body-sm text-slate-500 dark:text-zinc-400 max-w-md">
                    This portfolio project may have been updated or removed by the seller.
                </p>
                <button
                    onClick={() => router.back()}
                    className="mt-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-sm font-bold shadow-xs cursor-pointer"
                >
                    Go Back
                </button>
            </div>
        );
    }

    const sellerName = userData?.name || (typeof seller?.userId === 'object' && seller?.userId?.name) || seller?.professionalTitle || "Freelance Expert";
    const sellerAvatar = userData?.avatar || (typeof seller?.userId === 'object' && (seller?.userId?.avatar || (seller?.userId as any)?.image)) || seller?.avatar;
    const sellerTitle = seller?.professionalTitle || "Professional Freelancer";

    const displayImage = project.imageUrl || project.image || project.images?.[0] || "https://images.unsplash.com/photo-1551288049-bebda4e38f71?q=80&w=1200&auto=format&fit=crop";
    const showcaseGallery = project.images && project.images.length > 1 ? project.images.slice(1) : (project.showcaseImages || []);
    const skillsArr = project.skills || project.tags || [];
    const liveUrl = project.projectUrl || project.link || "";

    return (
        <div className="min-h-screen bg-[#F4F6F9] dark:bg-zinc-950 font-plus-jakarta font-sans pb-20 text-slate-900 dark:text-zinc-100">
            <MarketplaceHeader />

            <main className="max-w-[1280px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 pt-[84px]">

                {/* ── Minimal Unboxed Header ── */}
                <div className="pb-5 border-b border-slate-200/80 dark:border-zinc-800 mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2 mb-1.5">
                            <button
                                onClick={() => router.back()}
                                className="text-body-sm font-semibold text-slate-500 dark:text-zinc-400 hover:text-blue-600 dark:hover:text-blue-400 flex items-center gap-1 transition-colors cursor-pointer"
                            >
                                <ArrowLeft size={14} />
                                <span>Back</span>
                            </button>
                            <span className="text-slate-300 dark:text-zinc-700">/</span>
                            <Link
                                href={`/profile/seller/${sellerId}`}
                                className="text-body-sm font-semibold text-slate-600 dark:text-zinc-300 hover:text-blue-600 dark:hover:text-blue-400"
                            >
                                {sellerName}
                            </Link>
                            <span className="text-slate-300 dark:text-zinc-700">/</span>
                            <span className="text-caption font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 px-2 py-0.5 rounded uppercase tracking-wider">
                                {project.category || "Case Study"}
                            </span>
                        </div>

                        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 dark:text-zinc-50 tracking-tight">
                            {project.title}
                        </h1>
                        {project.clientName && (
                            <p className="text-body-sm text-slate-500 dark:text-zinc-400 font-medium mt-1">
                                Client / Industry: <span className="font-semibold text-slate-700 dark:text-zinc-300">{project.clientName}</span>
                            </p>
                        )}
                    </div>

                    {/* Top Action Buttons */}
                    <div className="flex items-center gap-2.5 w-full sm:w-auto shrink-0">
                        {liveUrl && (
                            <a
                                href={liveUrl.startsWith("http") ? liveUrl : `https://${liveUrl}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="h-10 px-4 flex items-center gap-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-md text-sm font-bold text-slate-900 dark:text-zinc-100 hover:bg-slate-50 dark:hover:bg-zinc-800/80 shadow-2xs cursor-pointer transition-all"
                            >
                                <ExternalLink size={14} className="text-slate-500 dark:text-zinc-400" />
                                <span>Live Preview</span>
                            </a>
                        )}
                        <Link
                            href={`/profile/seller/${sellerId}`}
                            className="h-10 px-4 flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-sm font-bold shadow-xs shadow-blue-500/20 transition-all"
                        >
                            <span>View Full Profile</span>
                            <ArrowRight size={14} />
                        </Link>
                    </div>
                </div>

                {/* ── Main Layout Grid ── */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">

                    {/* Left Column (8 cols) */}
                    <div className="lg:col-span-8 space-y-6">

                        {/* Project Hero Image */}
                        <div className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-2xs">
                            <div className="relative aspect-[16/10] w-full bg-slate-100 dark:bg-zinc-800">
                                <img
                                    src={displayImage}
                                    alt={project.title}
                                    className="w-full h-full object-cover"
                                />
                            </div>
                        </div>

                        {/* Project Overview */}
                        <div className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl p-6 sm:p-7 shadow-2xs">
                            <h2 className="text-heading-h5 font-bold text-slate-900 dark:text-zinc-100 mb-3 tracking-tight">
                                Project Overview
                            </h2>
                            <p className="text-body-reg text-slate-600 dark:text-zinc-300 leading-relaxed whitespace-pre-line">
                                {project.description || "No detailed description provided for this portfolio piece."}
                            </p>
                        </div>

                        {/* Additional Gallery */}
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
                                                alt={`Showcase ${idx + 1}`}
                                                className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                                            />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                    </div>

                    {/* Right Sidebar (4 cols) */}
                    <div className="lg:col-span-4 space-y-6">

                        {/* Seller Card */}
                        <div className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl p-5 sm:p-6 shadow-2xs">
                            <h3 className="text-caption font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider mb-4">
                                Created By
                            </h3>

                            <div className="flex items-center gap-3.5 mb-4">
                                {sellerAvatar ? (
                                    <img src={sellerAvatar} alt={sellerName} className="w-13 h-13 rounded-full object-cover border border-slate-200 dark:border-zinc-700" />
                                ) : (
                                    <div className="w-13 h-13 rounded-full bg-blue-600 text-white flex items-center justify-center text-lg font-bold">
                                        {sellerName[0]?.toUpperCase() || "E"}
                                    </div>
                                )}
                                <div className="min-w-0">
                                    <h4 className="text-body-reg font-bold text-slate-900 dark:text-zinc-100 truncate">
                                        {sellerName}
                                    </h4>
                                    <p className="text-caption text-slate-500 dark:text-zinc-400 line-clamp-1">
                                        {sellerTitle}
                                    </p>
                                </div>
                            </div>

                            <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-zinc-800">
                                <Link
                                    href={`/profile/seller/${sellerId}`}
                                    className="w-full h-10 flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-sm font-bold shadow-xs transition-colors"
                                >
                                    <span>View Seller Profile & Gigs</span>
                                    <ArrowRight size={14} />
                                </Link>
                            </div>
                        </div>

                        {/* Project Metadata */}
                        <div className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl p-5 sm:p-6 shadow-2xs space-y-4">
                            <div>
                                <span className="text-caption font-semibold text-slate-400 dark:text-zinc-500 uppercase tracking-wider block">
                                    Category
                                </span>
                                <span className="text-body-sm font-bold text-slate-900 dark:text-zinc-100 mt-0.5 block">
                                    {project.category || "Development"}
                                </span>
                            </div>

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

                            {skillsArr.length > 0 && (
                                <div className="pt-3 border-t border-slate-100 dark:border-zinc-800">
                                    <span className="text-caption font-semibold text-slate-400 dark:text-zinc-500 uppercase tracking-wider block mb-2">
                                        Skills & Technologies
                                    </span>
                                    <div className="flex flex-wrap gap-1.5">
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
                        </div>

                    </div>
                </div>

            </main>
        </div>
    );
}
