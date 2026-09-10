"use client";

import React, { useRef } from "react";
import { UploadCloud, X, FileText, CheckCircle2, Paperclip } from "lucide-react";

interface Props {
    files: File[];
    onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    onRemoveFile: (index: number) => void;
}

export default function FileUploadBox({ files, onFileChange, onRemoveFile }: Props) {
    const inputRef = useRef<HTMLInputElement>(null);

    const formatFileSize = (bytes: number) => {
        if (bytes === 0) return "0 Bytes";
        const k = 1024;
        const sizes = ["Bytes", "KB", "MB", "GB"];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
    };

    return (
        <div className="space-y-3">
            <div 
                onClick={() => inputRef.current?.click()}
                className="border-2 border-dashed border-slate-200 dark:border-zinc-700 hover:border-indigo-500 dark:hover:border-indigo-400 rounded-2xl p-5 sm:p-6 bg-slate-50/50 dark:bg-zinc-900/50 hover:bg-indigo-50/30 dark:hover:bg-indigo-950/20 transition-all cursor-pointer group flex flex-col items-center justify-center gap-2 text-center"
            >
                <input 
                    type="file" 
                    ref={inputRef}
                    onChange={onFileChange}
                    multiple
                    className="hidden"
                />
                <div className="w-11 h-11 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center group-hover:scale-105 group-hover:bg-indigo-100 dark:group-hover:bg-indigo-900/60 transition-all shadow-2xs">
                    <UploadCloud size={22} />
                </div>
                <div>
                    <p className="text-sm font-bold text-slate-800 dark:text-zinc-100 tracking-tight">
                        Click to upload deliverables <span className="font-normal text-slate-500 dark:text-zinc-400">or drag & drop</span>
                    </p>
                    <p className="text-xs text-slate-400 dark:text-zinc-500 mt-0.5">
                        ZIP, RAR, PDF, Images, Code archives (up to 500MB)
                    </p>
                </div>
            </div>

            {files.length > 0 && (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1 custom-scrollbar">
                    {files.map((file, i) => (
                        <div 
                            key={i} 
                            className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-xl p-3 flex items-center justify-between gap-3 shadow-2xs hover:border-slate-300 dark:hover:border-zinc-700 transition-colors"
                        >
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                                    <FileText size={16} />
                                </div>
                                <div className="flex flex-col min-w-0">
                                    <span 
                                        className="text-xs font-bold text-slate-800 dark:text-zinc-100 truncate"
                                        title={file.name}
                                    >
                                        {file.name}
                                    </span>
                                    <span className="text-[11px] font-medium text-slate-400 dark:text-zinc-500">
                                        {formatFileSize(file.size)}
                                    </span>
                                </div>
                            </div>
                            <button 
                                type="button"
                                onClick={(e) => { 
                                    e.stopPropagation(); 
                                    onRemoveFile(i); 
                                }}
                                className="w-7 h-7 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-all flex items-center justify-center shrink-0 cursor-pointer"
                                title="Remove file"
                            >
                                <X size={15} />
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
