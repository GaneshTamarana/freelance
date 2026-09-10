"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import apiClient from "@/lib/api-client";
import { Loader2, ExternalLink, User } from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";

interface PostSharePreviewProps {
    postId: string;
    isMe: boolean;
}

const PostSharePreview: React.FC<PostSharePreviewProps> = ({ postId, isMe }) => {
    const { data: post, isLoading, error } = useQuery({
        queryKey: ["post", postId],
        queryFn: async () => {
            const response = await apiClient.get(`/posts/${postId}`);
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
                <Loader2 className="animate-spin text-blue-500" size={20} />
            </div>
        );
    }

    if (error || !post) {
        return null;
    }

    const author = post.authorId;
    const authorName = [author?.firstName, author?.lastName].filter(Boolean).join(" ") || author?.name || author?.username || "Unknown User";
    const media = post.media?.[0];
    const imageUrl = media?.type === 'image' ? media.url : (media?.thumbnail || post.pdfThumbnails?.[0]);

    const stripHtml = (html: string) => {
        return html?.replace(/<[^>]*>?/gm, '') || "";
    };

    return (
        <Link
            href={`/?post=${postId}`}
            className={cn(
                "flex flex-col overflow-hidden rounded-2xl mb-2 transition-all hover:brightness-95 active:scale-[0.98] border shadow-sm",
                isMe ? "bg-white/10 border-white/20" : "bg-slate-50 border-slate-200"
            )}
            style={{ width: "100%", maxWidth: "min(100%, 400px)", overflow: "hidden", boxSizing: "border-box" }}
        >
            {imageUrl && (
                <div className="relative aspect-video w-full overflow-hidden bg-slate-200">
                    <img
                        src={imageUrl}
                        alt="Post media"
                        className="w-full h-full object-cover"
                        style={{ width: "100%", maxWidth: "100%", height: "auto", display: "block" }}
                    />
                    {media?.type === 'video' && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                            <div className="w-8 h-8 rounded-full bg-white/30 backdrop-blur-md flex items-center justify-center text-white">
                                <div className="w-0 h-0 border-t-[6px] border-t-transparent border-l-[10px] border-l-white border-b-[6px] border-b-transparent ml-1" />
                            </div>
                        </div>
                    )}
                </div>
            )}

            <div className="p-3 flex flex-col gap-1.5">
                <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full overflow-hidden bg-slate-200 shrink-0 border border-white/20">
                        {author?.avatar ? (
                            <img src={author.avatar} alt={authorName} className="w-full h-full object-cover" />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center bg-blue-100 text-blue-600 text-[10px] font-bold">
                                {authorName[0]}
                            </div>
                        )}
                    </div>
                    <span className={cn(
                        "text-[12px] font-bold truncate",
                        isMe ? "text-white/90" : "text-slate-700"
                    )}>
                        {authorName}
                    </span>
                </div>

                {post.caption && (
                    <p className={cn(
                        "text-[13px] line-clamp-2 leading-relaxed",
                        isMe ? "text-white/80" : "text-slate-600"
                    )}>
                        {stripHtml(post.caption)}
                    </p>
                )}

                <div className={cn(
                    "flex items-center gap-1 mt-1 text-[10px] font-bold uppercase tracking-wider",
                    isMe ? "text-white/50" : "text-blue-500"
                )}>
                    <ExternalLink size={10} />
                    View Post
                </div>
            </div>
        </Link>
    );
};

export default PostSharePreview;
