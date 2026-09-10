"use client";

import React, { useMemo } from "react";
import { Star, MessageSquare } from "lucide-react";
import { EmptyState } from "@/app/_shared/components/feedback/EmptyState";

interface ClientFeedbackProps {
    analytics?: any;
    sellerProfile?: any;
}

export function ClientFeedback({ analytics, sellerProfile }: ClientFeedbackProps) {
    const rawReviews: any[] = sellerProfile?.reviews || sellerProfile?.ratings || [];
    const avgRating = Number(sellerProfile?.avgRating || sellerProfile?.rating || analytics?.avgRating || 0);
    const totalReviews = rawReviews.length > 0 ? rawReviews.length : (sellerProfile?.totalReviews || sellerProfile?.reviewCount || 0);

    // Calculate rating distribution from real reviews
    const distribution = useMemo(() => {
        const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
        rawReviews.forEach((r: any) => {
            const star = Math.min(5, Math.max(1, Math.round(r.rating || 5))) as 1 | 2 | 3 | 4 | 5;
            counts[star] += 1;
        });
        return counts;
    }, [rawReviews]);

    return (
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-5 md:p-6 shadow-2xs space-y-6">
            <div>
                <h3 className="text-heading-h6 font-extrabold text-slate-900 dark:text-zinc-50 tracking-tight">
                    Client Feedback &amp; Reputation
                </h3>
                <p className="text-caption text-slate-500 dark:text-zinc-400 mt-0.5">
                    Authentic client ratings and written reviews collected across completed contracts.
                </p>
            </div>

            {/* Rating Summary & Distribution */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center p-5 bg-slate-50 dark:bg-zinc-800/40 rounded-xl border border-slate-200/60 dark:border-zinc-800">
                {/* Left: Overall Rating Score */}
                <div className="md:col-span-4 flex flex-col items-center md:items-start text-center md:text-left justify-center md:border-r border-slate-200 dark:border-zinc-700/60 md:pr-6">
                    <span className="text-display-h1 font-black font-mono tabular-nums text-slate-900 dark:text-zinc-50 leading-none">
                        {avgRating > 0 ? avgRating.toFixed(1) : "5.0"}
                    </span>
                    <div className="flex items-center gap-1 my-2">
                        {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                                key={i}
                                size={18}
                                className={
                                    i < Math.round(avgRating || 5)
                                        ? "text-amber-500 fill-amber-500"
                                        : "text-slate-200 dark:text-zinc-700"
                                }
                            />
                        ))}
                    </div>
                    <p className="text-caption font-bold text-slate-500 dark:text-zinc-400">
                        {totalReviews} verified client {totalReviews === 1 ? "review" : "reviews"}
                    </p>
                </div>

                {/* Right: Distribution Bars */}
                <div className="md:col-span-8 space-y-1.5 w-full">
                    {[5, 4, 3, 2, 1].map((stars) => {
                        const count = (distribution as any)[stars] || 0;
                        const pct = totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0;

                        return (
                            <div key={stars} className="flex items-center gap-3 text-xs">
                                <span className="w-8 font-bold font-mono text-slate-700 dark:text-zinc-300 flex items-center gap-1 shrink-0">
                                    <span>{stars}</span>
                                    <Star size={11} className="text-amber-500 fill-amber-500" />
                                </span>
                                <div className="flex-1 h-2 bg-slate-200 dark:bg-zinc-700 rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-amber-500 rounded-full transition-all duration-300"
                                        style={{ width: `${pct}%` }}
                                    />
                                </div>
                                <span className="w-8 text-right font-mono font-bold text-slate-400 dark:text-zinc-500 shrink-0">
                                    {count}
                                </span>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Written Reviews List */}
            {rawReviews.length === 0 ? (
                <EmptyState
                    icon={MessageSquare}
                    title="No written reviews yet"
                    description="When clients submit reviews following milestone or contract completions, their feedback will display here."
                    compact
                />
            ) : (
                <div className="divide-y divide-slate-100 dark:divide-zinc-800/60">
                    {rawReviews.map((review: any, idx: number) => (
                        <div key={review._id || review.id || idx} className="py-4 space-y-1.5">
                            <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-2">
                                    <span className="font-bold text-slate-800 dark:text-zinc-200 text-xs sm:text-sm">
                                        {review.clientName || review.reviewerName || "Client"}
                                    </span>
                                    <div className="flex items-center gap-0.5">
                                        {Array.from({ length: 5 }).map((_, i) => (
                                            <Star
                                                key={i}
                                                size={12}
                                                className={
                                                    i < (review.rating || 5)
                                                        ? "text-amber-500 fill-amber-500"
                                                        : "text-slate-200 dark:text-zinc-700"
                                                }
                                            />
                                        ))}
                                    </div>
                                </div>
                                {review.createdAt && (
                                    <span className="text-[11px] font-mono text-slate-400 dark:text-zinc-500">
                                        {new Date(review.createdAt).toLocaleDateString("en-IN", {
                                            day: "numeric",
                                            month: "short",
                                            year: "numeric",
                                        })}
                                    </span>
                                )}
                            </div>
                            <p className="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">
                                {review.comment || review.feedback || "No written comment provided."}
                            </p>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
