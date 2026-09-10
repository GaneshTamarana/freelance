"use client";
import React, { useState } from "react";
import { FileText, Download, Eye, FolderCheck } from "lucide-react";
import { downloadFile, previewFile } from "@/lib/utils";

interface FinalDeliverablesCardProps {
    deliveryUrl?: string;
    deliveryFiles?: { name: string; url: string; size: string; type: string }[];
    deliveryNote?: string;
    completedAt?: string;
}

export default function FinalDeliverablesCard({ deliveryUrl, deliveryFiles }: FinalDeliverablesCardProps) {
    const [isExpanded, setIsExpanded] = useState(false);

    if (!deliveryUrl && (!deliveryFiles || deliveryFiles.length === 0)) return null;

    const isPreviewable = (name: string) => {
        const ext = name.split('.').pop()?.toLowerCase();
        return ['png', 'jpg', 'jpeg', 'gif', 'pdf', 'txt', 'html', 'json'].includes(ext || '');
    };

    const getFileIconColors = (name: string) => {
        const ext = name.split('.').pop()?.toLowerCase();
        if (['png', 'jpg', 'jpeg', 'gif'].includes(ext || '')) {
            return { bg: 'bg-blue-50 text-blue-500', iconColor: '#3B82F6' };
        }
        if (['zip', 'rar', '7z'].includes(ext || '')) {
            return { bg: 'bg-amber-50 text-amber-500', iconColor: '#F59E0B' };
        }
        if (ext === 'pdf') {
            return { bg: 'bg-rose-50 text-rose-500', iconColor: '#EF4444' };
        }
        return { bg: 'bg-slate-50 text-slate-500', iconColor: '#6B7280' };
    };

    const showToggle = deliveryFiles && deliveryFiles.length > 3;
    const displayedFiles = showToggle && !isExpanded ? deliveryFiles.slice(0, 3) : deliveryFiles;

    return (
        <div className="flex flex-col gap-3 p-3.5 bg-white border border-slate-100 rounded-xl shadow-sm">
            {/* Header Section */}
            <div className="flex items-center gap-2.5">
                <div className="w-6 h-6 rounded-md bg-blue-50 text-blue-500 flex items-center justify-center shrink-0">
                    <FolderCheck size={13} />
                </div>
                <div>
                    <h3 className="text-[11px] font-bold text-slate-800 leading-tight">
                        Final Deliverables
                    </h3>
                    <p className="text-[10px] font-medium text-slate-500 mt-0.5">
                        All agreed files have been delivered.
                    </p>
                </div>
            </div>

            {/* Files List Container */}
            <div className="flex flex-col gap-2 mt-1">
                {displayedFiles?.map((file, i) => {
                    const colors = getFileIconColors(file.name);
                    const canPreview = isPreviewable(file.name);

                    return (
                        <div 
                            key={i} 
                            className="p-2.5 hover:bg-slate-50 border border-slate-100 rounded-xl bg-white transition-all flex items-center justify-between gap-3"
                        >
                            {/* File Icon & Name info */}
                            <div className="flex items-center gap-2.5 min-w-0">
                                <div className={`w-8 h-8 rounded-lg ${colors.bg} flex items-center justify-center shrink-0`}>
                                    <FileText size={15} color={colors.iconColor} />
                                </div>
                                <div className="min-w-0">
                                    <h4 className="text-[11px] font-bold text-slate-800 truncate pr-1 select-all" title={file.name}>
                                        {file.name}
                                    </h4>
                                    <span className="text-[9px] font-semibold text-slate-400 mt-0.5 block select-none">
                                        {file.size}
                                    </span>
                                </div>
                            </div>

                            {/* Action Buttons on the right */}
                            <div className="flex items-center gap-1.5 shrink-0">
                                {canPreview ? (
                                    <>
                                        <button
                                            onClick={() => previewFile(file.url, file.name)}
                                            className="h-8 px-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200/60 text-slate-700 text-[10px] font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1"
                                        >
                                            <Eye size={12} className="text-slate-400" />
                                            Preview
                                        </button>
                                        <button
                                            onClick={() => downloadFile(file.url, file.name)}
                                            className="w-8 h-8 flex items-center justify-center bg-slate-50 hover:bg-slate-100 border border-slate-200/60 text-slate-500 rounded-lg transition-all cursor-pointer"
                                        >
                                            <Download size={12} />
                                        </button>
                                    </>
                                ) : (
                                    <button
                                        onClick={() => downloadFile(file.url, file.name)}
                                        className="h-8 px-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200/60 text-slate-700 text-[10px] font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1"
                                    >
                                        <Download size={12} className="text-slate-400" />
                                        Download
                                    </button>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Expand / Collapse Toggle */}
            {showToggle && (
                <div className="flex justify-center pt-1">
                    <button
                        onClick={() => setIsExpanded(!isExpanded)}
                        className="flex items-center gap-1 text-[10.5px] font-bold text-blue-600 hover:text-blue-700 transition-colors py-1 px-2.5 rounded-lg hover:bg-blue-50/50 cursor-pointer"
                    >
                        {isExpanded ? (
                            <>
                                Collapse files
                                <svg className="w-3 h-3 rotate-180 transition-transform ml-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                                </svg>
                            </>
                        ) : (
                            <>
                                View all files ({deliveryFiles?.length})
                                <svg className="w-3 h-3 transition-transform ml-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                                </svg>
                            </>
                        )}
                    </button>
                </div>
            )}
        </div>
    );
}
