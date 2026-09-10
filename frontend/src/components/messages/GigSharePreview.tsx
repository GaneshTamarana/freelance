"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import apiClient from "@/lib/api-client";
import { Loader2, ExternalLink, Star, User, DollarSign } from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";

interface GigSharePreviewProps {
    gigId: string;
    isMe: boolean;
}

const GigSharePreview: React.FC<GigSharePreviewProps> = ({ gigId, isMe }) => {
    const { data: gig, isLoading, error } = useQuery({
        queryKey: ["gig", gigId],
        queryFn: async () => {
            const response = await apiClient.get(`/gigs/${gigId}`);
            return response.data;
        },
        staleTime: 5 * 60 * 1000,
    });

    if (isLoading) {
        return (
            <div className={cn(
                "flex items-center justify-center p-4 rounded-2xl mb-2 min-w-[200px]",
                isMe ? "bg-white/10" : "bg-slate-50"
            )}>
                <Loader2 className="animate-spin text-purple-500" size={20} />
            </div>
        );
    }

    if (error || !gig) {
        return null;
    }

    const title = gig.title || "Untitled Gig";
    const author = gig.userId?.name || gig.userId?.firstName || "Freelancer";
    const avatar = gig.userId?.avatar;
    const thumbnail = gig.images?.[0] || gig.thumbnail;
    const rating = gig.rating || 0;
    const reviews = gig.reviewsCount || 0;
    const price = gig.packages?.[0]?.price || gig.startingPrice || 0;

    return (
        <Link
            href={`/service/${gigId}`}
            className={cn(
                "flex flex-col overflow-hidden rounded-2xl mb-2 transition-all hover:brightness-95 active:scale-[0.98] border shadow-sm w-full max-w-[min(280px,65vw)]",
                isMe ? "bg-white/10 border-white/20" : "bg-slate-50 border-slate-200"
            )}
        >
            {/* Image / Thumbnail */}
            <div className="relative aspect-video w-full bg-slate-200 overflow-hidden">
                {thumbnail ? (
                    <img src={thumbnail} alt={title} className="w-full h-full object-cover" />
                ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400">
                        <User size={40} />
                    </div>
                )}
                <div className="absolute top-2 left-2 px-2 py-1 bg-white/90 backdrop-blur-sm rounded-lg shadow-sm">
                    <div className="flex items-center gap-1 text-[10px] font-bold text-slate-800">
                        <Star size={10} className="fill-yellow-400 text-yellow-400" />
                        {rating.toFixed(1)} ({reviews})
                    </div>
                </div>
            </div>

            <div className="p-3 flex flex-col gap-2">
                {/* Author Info */}
                <div className="flex items-center gap-2">
                    <div className="w-5 h-5 rounded-full overflow-hidden bg-white shrink-0 border border-slate-100">
                        {avatar ? (
                            <img src={avatar} alt={author} className="w-full h-full object-cover" />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center bg-purple-50 text-purple-600 text-[10px] font-bold">
                                {author[0]}
                            </div>
                        )}
                    </div>
                    <span className={cn(
                        "text-[11px] font-medium truncate",
                        isMe ? "text-white/70" : "text-slate-500"
                    )}>
                        {author}
                    </span>
                </div>

                <h4 className={cn(
                    "text-[14px] font-bold line-clamp-2 leading-tight",
                    isMe ? "text-white" : "text-slate-900"
                )}>
                    {title}
                </h4>

                <div className="flex items-center justify-between mt-1">
                    <div className={cn(
                        "flex items-center text-[13px] font-bold",
                        isMe ? "text-white" : "text-purple-600"
                    )}>
                        <span className="text-[10px] uppercase mr-0.5 opacity-60">From</span>
                        <DollarSign size={12} className="-mr-0.5" />
                        {price}
                    </div>

                    <div className={cn(
                        "flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider",
                        isMe ? "text-white/50" : "text-slate-400"
                    )}>
                        <ExternalLink size={10} />
                        View
                    </div>
                </div>
            </div>
        </Link>
    );
};

export default GigSharePreview;
