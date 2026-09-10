import React from "react";
import { ArrowLeft, ChevronDown, BookOpen } from "lucide-react";

export function LessonSkeleton() {
    return (
        <div className="flex flex-col lg:flex-row min-h-screen bg-white">
            {/* ── Mobile Header ────────────────────────── */}
            <div className="lg:hidden sticky top-0 z-50 bg-white border-b border-slate-100 px-4 py-3 flex items-center gap-3 w-full">
                <div className="p-1.5 rounded-lg text-slate-200">
                    <BookOpen size={18} />
                </div>
                <div className="flex-1 space-y-1.5">
                    <div className="h-2.5 w-24 rounded animate-shimmer" />
                    <div className="h-3 w-40 rounded animate-shimmer" />
                </div>
            </div>

            {/* ── Sidebar Skeleton ─────────────────────── */}
            <div className="hidden lg:flex w-[320px] border-r border-slate-100 flex-col bg-[#f9fafb] shrink-0 h-screen sticky top-0 overflow-hidden">
                {/* Course Header */}
                <div className="px-5 py-5 border-b border-slate-100">
                    <div className="flex items-center gap-1.5 text-slate-300 text-xs font-bold uppercase tracking-widest mb-3 select-none">
                        <ArrowLeft size={14} /> ALL COURSES
                    </div>
                    <div className="h-5 w-4/5 rounded animate-shimmer" />
                </div>

                {/* Sections List */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {[1, 2, 3].map((sectionId) => (
                        <div key={sectionId} className="border border-slate-100 rounded-lg bg-white p-3 space-y-3 shadow-xs">
                            {/* Section Header */}
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2 w-3/4">
                                    <ChevronDown size={14} className="text-slate-300" />
                                    <div className="h-3.5 w-full rounded animate-shimmer" />
                                </div>
                                <div className="h-2.5 w-8 rounded animate-shimmer" />
                            </div>

                            {/* Section Lectures */}
                            {sectionId === 1 && (
                                <div className="pl-6 space-y-2.5 pt-1">
                                    {[1, 2, 3].map((lectureId) => (
                                        <div key={lectureId} className="flex items-center gap-2">
                                            <div className="h-3 w-4/5 rounded animate-shimmer" />
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </div>

            {/* ── Main Content Skeleton ────────────────── */}
            <div className="flex-1 min-w-0">
                <div className="w-full px-8 lg:px-16 py-8 lg:py-12">
                    {/* Top Navigation Bar Skeleton */}
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8 pb-6 border-b border-slate-100">
                        <div className="space-y-3 flex-1">
                            <div className="flex items-center gap-2">
                                <div className="h-4 w-16 rounded animate-shimmer" />
                                <div className="h-3.5 w-24 rounded animate-shimmer" />
                            </div>
                            <div className="h-7 w-2/3 rounded animate-shimmer" />
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                            <div className="h-8 w-24 rounded-lg animate-shimmer" />
                            <div className="h-8 w-20 rounded-lg animate-shimmer" />
                        </div>
                    </div>

                    {/* AI Content Blocks Skeleton */}
                    <div className="space-y-6">
                        {/* Video Player Placeholder */}
                        <div className="aspect-video w-full rounded-xl animate-shimmer border border-slate-100" />

                        {/* Title & Meta Info */}
                        <div className="space-y-2">
                            <div className="h-5 w-1/3 rounded animate-shimmer" />
                            <div className="h-3 w-1/4 rounded animate-shimmer" />
                        </div>

                        {/* Paragraph Blocks */}
                        <div className="space-y-2.5 pt-2">
                            <div className="h-3.5 w-full rounded animate-shimmer" />
                            <div className="h-3.5 w-full rounded animate-shimmer" />
                            <div className="h-3.5 w-4/5 rounded animate-shimmer" />
                        </div>

                        {/* Code Block / Editor Placeholder */}
                        <div className="h-48 w-full rounded-lg animate-shimmer border border-slate-100" />
                    </div>

                    {/* Bottom Action Bar Skeleton */}
                    <div className="mt-16 pt-8 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <div className="h-10 w-32 rounded-lg animate-shimmer" />
                            <div className="h-10 w-28 rounded-lg animate-shimmer" />
                        </div>
                        <div className="h-10 w-44 rounded-lg animate-shimmer" />
                    </div>
                </div>
            </div>
        </div>
    );
}
