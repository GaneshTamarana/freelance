"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import apiClient from "@/lib/api-client";
import { Loader2, ExternalLink, Briefcase, MapPin, Building2 } from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";

interface JobSharePreviewProps {
    jobId: string;
    isMe: boolean;
}

const JobSharePreview: React.FC<JobSharePreviewProps> = ({ jobId, isMe }) => {
    const { data: job, isLoading, error } = useQuery({
        queryKey: ["job", jobId],
        queryFn: async () => {
            const response = await apiClient.get(`/jobs/${jobId}`);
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

    if (error || !job) {
        return null;
    }

    const companyName = job.company || "Unknown Company";
    const jobTitle = job.title || "Unknown Position";
    const location = job.location || "Remote";
    const logo = job.companyLogo;

    return (
        <Link
            href={`/dashboard/jobs/${jobId}`}
            className={cn(
                "flex flex-col overflow-hidden rounded-2xl mb-2 transition-all hover:brightness-95 active:scale-[0.98] border shadow-sm w-full max-w-[min(280px,65vw)]",
                isMe ? "bg-white/10 border-white/20" : "bg-slate-50 border-slate-200"
            )}
        >
            <div className="p-4 flex flex-col gap-3">
                <div className="flex items-start gap-3">
                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-white shrink-0 border border-slate-100 flex items-center justify-center">
                        {logo ? (
                            <img src={logo} alt={companyName} className="w-full h-full object-contain" />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center bg-blue-50 text-blue-600">
                                <Building2 size={24} />
                            </div>
                        )}
                    </div>
                    <div className="flex flex-col flex-1 min-w-0">
                        <h4 className={cn(
                            "text-[15px] font-bold truncate",
                            isMe ? "text-white" : "text-slate-900"
                        )}>
                            {jobTitle}
                        </h4>
                        <span className={cn(
                            "text-[13px] truncate",
                            isMe ? "text-white/70" : "text-blue-600 font-medium"
                        )}>
                            {companyName}
                        </span>
                    </div>
                </div>

                <div className="flex flex-wrap gap-2">
                    <div className={cn(
                        "flex items-center gap-1 text-[12px] px-2 py-0.5 rounded-full",
                        isMe ? "bg-white/10 text-white/80" : "bg-slate-100 text-slate-600"
                    )}>
                        <MapPin size={12} />
                        {location}
                    </div>
                    {job.type && (
                        <div className={cn(
                            "flex items-center gap-1 text-[12px] px-2 py-0.5 rounded-full",
                            isMe ? "bg-white/10 text-white/80" : "bg-slate-100 text-slate-600"
                        )}>
                            <Briefcase size={12} />
                            {job.type}
                        </div>
                    )}
                </div>

                {job.salaryMin && (
                    <div className={cn(
                        "text-[13px] font-semibold",
                        isMe ? "text-white/90" : "text-slate-700"
                    )}>
                        ₹{job.salaryMin.toLocaleString()} - ₹{job.salaryMax?.toLocaleString()} / year
                    </div>
                )}

                <div className={cn(
                    "flex items-center gap-1 mt-1 text-[10px] font-bold uppercase tracking-wider",
                    isMe ? "text-white/50" : "text-blue-500"
                )}>
                    <ExternalLink size={10} />
                    View Job Details
                </div>
            </div>
        </Link>
    );
};

export default JobSharePreview;
