"use client";

import React from "react";
import { Skeleton } from "../Skeleton";

/**
 * SettingsPageSkeleton
 * Matches the actual 3-column layout of /seller/settings and /client/settings
 */
export function SettingsPageSkeleton() {
    return (
        <div className="min-h-screen bg-[#F8FAFC] dark:bg-zinc-950 font-sans pb-24">
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 py-8 space-y-6">

                {/* ── Page Header ─────────────────────────────────────────── */}
                <div className="space-y-2">
                    <Skeleton className="h-8 w-40 rounded-lg" />
                    <Skeleton className="h-4 w-72 rounded-md" />
                </div>

                {/* ── 3-Column Settings Layout ────────────────────────────── */}
                <div className="flex flex-col lg:flex-row gap-5 items-start">

                    {/* ── Left Sidebar (Matching SettingsSidebar.tsx) ───────── */}
                    <aside className="w-full lg:w-[260px] shrink-0 font-sans">
                        <div className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-[9px] p-3 shadow-2xs flex flex-col gap-4">
                            {[1, 2, 3, 4].map((sIdx) => (
                                <div key={sIdx} className="flex flex-col gap-2 w-full">
                                    <Skeleton className="h-3 w-20 mx-3 mt-1 mb-1 rounded-[4px]" />
                                    <div className="flex flex-col gap-1 w-full">
                                        {[1, 2, 3].slice(0, sIdx === 1 ? 2 : (sIdx === 4 ? 3 : (sIdx === 3 ? 2 : 3))).map((_, iIdx) => (
                                            <div
                                                key={iIdx}
                                                className={`flex items-center gap-3 px-3 py-2.5 rounded-[9px]`}
                                            >
                                                <Skeleton className="h-4 w-4 rounded-md shrink-0" />
                                                <Skeleton className="h-4 w-28 rounded-[4px]" />
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </aside>

                    {/* ── Middle Main Content Area (Matching AccountTab.tsx) ─── */}
                    <main className="flex-1 min-w-0 w-full space-y-5">
                        <div className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-[9px] p-6 shadow-2xs space-y-6">
                            {/* Card Header */}
                            <div className="space-y-3 border-b border-slate-100 dark:border-zinc-800 pb-5">
                                <Skeleton className="h-6 w-48 rounded-lg" />
                                <Skeleton className="h-4 w-72 rounded-[4px]" />
                            </div>

                            {/* Section: Profile Information */}
                            <div className="space-y-5">
                                <div>
                                    <Skeleton className="h-5 w-36 rounded-lg" />
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="flex flex-col gap-2">
                                        <Skeleton className="h-4 w-20 rounded-[4px]" />
                                        <Skeleton className="w-full h-10 rounded-[9px]" />
                                    </div>
                                    <div className="flex flex-col gap-2">
                                        <Skeleton className="h-4 w-24 rounded-[4px]" />
                                        <Skeleton className="w-full h-10 rounded-[9px]" />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="flex flex-col gap-2">
                                        <div className="flex items-center justify-between mb-1">
                                            <Skeleton className="h-4 w-28 rounded-[4px]" />
                                            <Skeleton className="h-4 w-16 rounded-full" />
                                        </div>
                                        <Skeleton className="w-full h-10 rounded-[9px]" />
                                    </div>
                                    <div className="flex flex-col gap-2">
                                        <div className="flex items-center justify-between mb-1">
                                            <Skeleton className="h-4 w-28 rounded-[4px]" />
                                            <Skeleton className="h-4 w-16 rounded-full" />
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Skeleton className="h-10 w-[95px] rounded-[9px] shrink-0" />
                                            <Skeleton className="h-10 flex-1 rounded-[9px]" />
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="flex flex-col gap-2">
                                        <Skeleton className="h-4 w-20 rounded-[4px]" />
                                        <Skeleton className="w-full h-10 rounded-[9px]" />
                                    </div>
                                </div>
                            </div>

                            {/* Section: Preferences */}
                            <div className="space-y-5 pt-5 border-t border-slate-100 dark:border-zinc-800">
                                <div>
                                    <Skeleton className="h-5 w-28 rounded-lg" />
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="flex flex-col gap-2">
                                        <Skeleton className="h-4 w-20 rounded-[4px]" />
                                        <Skeleton className="w-full h-10 rounded-[9px]" />
                                    </div>
                                    <div className="flex flex-col gap-2">
                                        <Skeleton className="h-4 w-24 rounded-[4px]" />
                                        <Skeleton className="w-full h-10 rounded-[9px]" />
                                    </div>
                                </div>
                            </div>

                            {/* Section: Account Actions */}
                            <div className="space-y-5 pt-5 border-t border-slate-100 dark:border-zinc-800">
                                <div>
                                    <Skeleton className="h-5 w-36 rounded-lg" />
                                </div>

                                <div className="flex flex-wrap items-center gap-3">
                                    <Skeleton className="h-9 w-36 rounded-[9px]" />
                                    <Skeleton className="h-9 w-36 rounded-[9px]" />
                                    <Skeleton className="h-9 w-44 rounded-[9px]" />
                                </div>
                            </div>
                        </div>
                    </main>

                    {/* ── Right Panel (Matching SellerRightPanel.tsx) ───────── */}
                    <aside className="hidden xl:flex flex-col gap-4 lg:w-[260px] shrink-0 w-full">

                        {/* Profile Strength Card */}
                        <div className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-[9px] p-4 shadow-2xs space-y-4">
                            <div className="flex items-center justify-between">
                                <Skeleton className="h-4 w-32 rounded-[4px]" />
                                <Skeleton className="h-4 w-10 rounded-sm" />
                            </div>
                            <Skeleton className="w-full h-2 rounded-full" />
                            <Skeleton className="h-3 w-40 rounded-[4px]" />
                            <Skeleton className="w-full h-8 rounded-[8px]" />
                        </div>

                        {/* Account Status Card */}
                        <div className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-[9px] p-4 shadow-2xs space-y-4">
                            <Skeleton className="h-4 w-32 rounded-[4px]" />
                            <div className="space-y-3">
                                {[1, 2, 3, 4].map((_, idx) => (
                                    <div key={idx} className="flex items-center gap-3">
                                        <Skeleton className="h-3 w-3 rounded-full shrink-0" />
                                        <Skeleton className="h-3 w-32 rounded-[4px]" />
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Quick Actions Card */}
                        <div className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-[9px] p-4 shadow-2xs space-y-3">
                            <Skeleton className="h-3 w-24 rounded-[4px] mb-3" />
                            {[1, 2].map((_, idx) => (
                                <div key={idx} className="flex items-center justify-between p-2.5 rounded-[8px] bg-slate-50 dark:bg-zinc-950 border border-slate-100 dark:border-zinc-800">
                                    <Skeleton className="h-4 w-28 rounded-[4px]" />
                                    <Skeleton className="h-4 w-4 rounded-md" />
                                </div>
                            ))}
                        </div>
                    </aside>

                </div>
            </div>
        </div>
    );
}

