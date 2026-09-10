"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import apiClient from "@/lib/api-client";
import { Loader2, ExternalLink, GraduationCap } from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";

interface CourseSharePreviewProps {
    courseId: string;
    isMe: boolean;
}

const CourseSharePreview: React.FC<CourseSharePreviewProps> = ({ courseId, isMe }) => {
    const { data: course, isLoading, error } = useQuery({
        queryKey: ["course", courseId],
        queryFn: async () => {
            const response = await apiClient.get(`/courses/${courseId}`);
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

    if (error || !course) {
        return null;
    }

    const instructor = course.instructor;
    const instructorName = [instructor?.firstName, instructor?.lastName].filter(Boolean).join(" ") || instructor?.name || instructor?.username || "Unknown Instructor";
    const imageUrl = course.thumbnail;

    return (
        <Link
            href={`/dashboard/courses/${courseId}`}
            className={cn(
                "flex flex-col overflow-hidden rounded-2xl mb-2 transition-all hover:brightness-95 active:scale-[0.98] border shadow-sm w-full max-w-[min(280px,65vw)]",
                isMe ? "bg-white/10 border-white/20" : "bg-slate-50 border-slate-200"
            )}
        >
            {imageUrl && (
                <div className="relative aspect-video w-full overflow-hidden bg-slate-200">
                    <img
                        src={imageUrl}
                        alt="Course thumbnail"
                        className="w-full h-full object-cover"
                    />
                    <div className="absolute top-2 left-2 px-2 py-1 bg-blue-600 text-white text-[10px] font-bold rounded-lg shadow-lg flex items-center gap-1">
                        <GraduationCap size={10} />
                        Course
                    </div>
                </div>
            )}

            <div className="p-3 flex flex-col gap-1.5">
                <span className={cn(
                    "text-[14px] font-bold truncate",
                    isMe ? "text-white" : "text-slate-800"
                )}>
                    {course.title}
                </span>

                <div className="flex items-center gap-2">
                    <span className={cn(
                        "text-[12px] font-medium opacity-80",
                        isMe ? "text-white" : "text-slate-600"
                    )}>
                        By {instructorName}
                    </span>
                </div>

                <div className={cn(
                    "flex items-center gap-1 mt-1 text-[10px] font-bold uppercase tracking-wider",
                    isMe ? "text-white/50" : "text-blue-500"
                )}>
                    <ExternalLink size={10} />
                    Enroll Now
                </div>
            </div>
        </Link>
    );
};

export default CourseSharePreview;
