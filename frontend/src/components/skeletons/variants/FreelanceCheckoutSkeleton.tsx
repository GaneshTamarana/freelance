"use client";

import React from "react";
import { Skeleton } from "../Skeleton";
import { Check } from "lucide-react";

export function FreelanceCheckoutSkeleton() {
    return (
        <div className="w-full">
            {/* PROGRESS BAR */}
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 pt-10 pb-2 text-start">
                <div className="flex items-center gap-3 max-w-2xl">
                    {[1, 2, 3].map((_, i) => (
                        <React.Fragment key={i}>
                            <div className="flex items-center gap-1.5 sm:gap-2">
                                <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-slate-200 dark:bg-zinc-800 animate-pulse" />
                                <Skeleton className="h-3 w-16 hidden sm:block" />
                            </div>
                            {i < 2 && <div className="flex-1 h-px bg-slate-200 dark:bg-zinc-800" />}
                        </React.Fragment>
                    ))}
                </div>
            </div>

            {/* PAGE HEADER */}
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 pb-6 sm:pb-8 pt-5">
                <div>
                    <Skeleton className="h-8 sm:h-10 w-64 mb-2.5" />
                    <Skeleton className="h-4 w-96" />
                </div>
            </div>

            {/* MAIN GRID */}
            <main className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 pb-6 sm:pb-8 grid lg:grid-cols-[1fr_380px] gap-6 sm:gap-8 items-start">
                {/* LEFT COL */}
                <div className="space-y-4 sm:space-y-6">
                    <div className="bg-white dark:bg-zinc-900 rounded-md border border-slate-200/80 dark:border-zinc-800 shadow-sm overflow-hidden flex flex-col divide-y divide-slate-200/80 dark:divide-zinc-800 min-h-[600px]">
                        <div className="p-4 sm:p-6">
                            <div className="flex items-start justify-between gap-3 sm:gap-5 mb-5 sm:mb-6">
                                <div className="flex items-start gap-3 sm:gap-5">
                                    <Skeleton className="w-14 h-14 sm:w-18 sm:h-18 rounded-md shrink-0" />
                                    <div className="space-y-2">
                                        <Skeleton className="h-4 w-24" />
                                        <Skeleton className="h-3 w-32" />
                                    </div>
                                </div>
                                <div className="text-right shrink-0 flex flex-col items-end">
                                    <Skeleton className="h-8 w-20 mb-1" />
                                    <Skeleton className="h-3 w-16" />
                                </div>
                            </div>

                            <div className="pt-6 border-t border-slate-200/80 dark:border-zinc-800">
                                <Skeleton className="h-3 w-32 mb-4" />
                                <div className="flex items-start justify-between gap-4 mb-4">
                                    <div className="space-y-2">
                                        <Skeleton className="h-5 w-48" />
                                        <Skeleton className="h-3 w-64" />
                                    </div>
                                    <div className="flex gap-2">
                                        <Skeleton className="h-8 w-24 rounded-md" />
                                        <Skeleton className="h-8 w-24 rounded-md" />
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2 gap-x-4">
                                    {[1, 2, 3, 4].map((i) => (
                                        <div key={i} className="flex items-center gap-2">
                                            <Skeleton className="w-4 h-4 rounded-md shrink-0" />
                                            <Skeleton className="h-3.5 flex-1 max-w-[200px]" />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* How the Gig Request Flow Works */}
                        <div>
                            <div className="px-6 py-4 border-b border-slate-200/80 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-800/30">
                                <Skeleton className="h-5 w-48" />
                            </div>
                            <div className="divide-y divide-slate-200/80 dark:divide-zinc-800">
                                {[1, 2, 3, 4].map((i) => (
                                    <div key={i} className="flex items-start gap-4 px-6 py-5">
                                        <Skeleton className="w-10 h-10 rounded-md shrink-0" />
                                        <div className="space-y-2 flex-1">
                                            <Skeleton className="h-4 w-40" />
                                            <Skeleton className="h-3 w-full max-w-sm" />
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <div className="p-4 sm:p-6 bg-slate-50/50 dark:bg-zinc-800/30">
                                <Skeleton className="w-full h-12 rounded-md" />
                            </div>
                        </div>
                    </div>
                </div>

                {/* RIGHT COL */}
                <div className="bg-white dark:bg-zinc-900 rounded-md border border-slate-200/80 dark:border-zinc-800 shadow-sm p-5 sm:p-6 sticky top-24 min-h-[600px]">
                    <Skeleton className="h-6 w-32 mb-6" />

                    <div className="space-y-4 mb-6">
                        <div className="flex justify-between items-center">
                            <Skeleton className="h-4 w-24" />
                            <Skeleton className="h-4 w-16" />
                        </div>
                        <div className="flex justify-between items-center">
                            <Skeleton className="h-4 w-28" />
                            <Skeleton className="h-4 w-12" />
                        </div>
                    </div>

                    <div className="pt-4 border-t border-slate-200/80 dark:border-zinc-800 mb-6">
                        <div className="flex justify-between items-center">
                            <Skeleton className="h-5 w-20" />
                            <Skeleton className="h-6 w-24" />
                        </div>
                    </div>

                    <Skeleton className="h-12 w-full rounded-md mb-2" />
                    <Skeleton className="h-12 w-full rounded-md mb-2" />
                    <Skeleton className="h-12 w-full rounded-md mb-2" />
                    <Skeleton className="h-12 w-full rounded-md" />
                </div>
            </main>
        </div>
    );
}
