import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FileText, X, File, FileVideo, PlayCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

export const UploadPreviewPanel = ({ pendingFiles, activeFileId, setActiveFileId, removeFile }: any) => {
    if (pendingFiles.length === 0) return null;

    const activeFile = pendingFiles.find((f: any) => f.id === activeFileId) || pendingFiles[0];

    const isUploading = pendingFiles.some((f: any) => f.status === 'uploading' || f.status === 'success');
    const isImage = activeFile.file.type.startsWith('image/');
    const isVideo = activeFile.file.type.startsWith('video/');

    const formatBytes = (bytes: number) => {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    return (
        <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="flex flex-col w-full bg-[#f0f2f5] dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 shadow-sm z-10"
        >
            <div className="flex items-center justify-between p-3 border-b border-slate-200/50 dark:border-slate-800/50">
                <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    {pendingFiles.length > 1 ? `Upload ${pendingFiles.length} files` : 'Upload file'}
                </span>
                {!isUploading && (
                    <button onClick={() => removeFile(activeFile.id)} className="p-1 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-full text-slate-500 transition-colors cursor-pointer">
                        <X size={18} />
                    </button>
                )}
            </div>

            <div className="flex flex-col items-center justify-center p-6 min-h-[250px] max-h-[400px] overflow-hidden relative">
                <AnimatePresence mode="wait">
                    <motion.div 
                        key={activeFile.id}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 1.05 }}
                        className="relative w-full h-full flex items-center justify-center"
                    >
                        {isImage ? (
                            <img src={activeFile.previewUrl} className="max-w-full max-h-[350px] object-contain rounded-lg shadow-sm" alt="Preview" />
                        ) : isVideo ? (
                            <div className="relative flex flex-col items-center justify-center gap-4 bg-slate-800 p-8 rounded-xl max-w-full w-full h-[250px]">
                                <PlayCircle size={64} className="text-white/80" />
                                <span className="text-white font-medium max-w-[200px] truncate">{activeFile.file.name}</span>
                                <span className="text-white/60 text-sm font-medium">{formatBytes(activeFile.file.size)}</span>
                            </div>
                        ) : (
                            <div className="flex flex-col items-center gap-6 bg-white dark:bg-slate-800/80 p-8 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200 dark:border-slate-700/50 w-full max-w-[400px]">
                                <div className="relative w-24 h-24 bg-blue-50 dark:bg-slate-700 rounded-[20px] flex items-center justify-center shadow-inner">
                                    <FileText size={48} className="text-blue-500 dark:text-blue-400" strokeWidth={1.5} />
                                    <div className="absolute -bottom-3 px-3 py-1 bg-blue-600 rounded-lg text-white text-xs font-bold shadow-md uppercase tracking-wider">
                                        {activeFile.file.name.split('.').pop() || 'FILE'}
                                    </div>
                                </div>
                                <div className="flex flex-col items-center gap-1.5 text-center mt-2 w-full">
                                    <span className="text-lg font-bold text-slate-800 dark:text-slate-200 w-full truncate px-4">{activeFile.file.name}</span>
                                    <span className="text-sm text-slate-500 dark:text-slate-400 font-medium">{formatBytes(activeFile.file.size)} • Document</span>
                                </div>
                            </div>
                        )}
                    </motion.div>
                </AnimatePresence>

                {activeFile.status === 'uploading' && (
                    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-[80%] max-w-[300px] bg-white/95 dark:bg-slate-800/95 backdrop-blur-sm p-4 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700">
                        <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-semibold text-slate-700 dark:text-slate-300 truncate pr-2">Uploading {activeFile.file.name}</span>
                            <span className="text-xs font-bold text-blue-600 dark:text-blue-400">{activeFile.progress}%</span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                            <div 
                                className="h-full bg-blue-500 transition-all duration-300 ease-out rounded-full"
                                style={{ width: `${activeFile.progress}%` }}
                            />
                        </div>
                        <div className="flex justify-between items-center mt-2 text-[11px] text-slate-500">
                            <span>{formatBytes((activeFile.progress / 100) * activeFile.file.size)} / {formatBytes(activeFile.file.size)}</span>
                            <span>{activeFile.progress === 100 ? 'Processing...' : 'Uploading...'}</span>
                        </div>
                    </div>
                )}
            </div>
            
            {pendingFiles.length > 1 && (
                <div className="flex gap-2 p-3 overflow-x-auto border-t border-slate-200/50 dark:border-slate-800/50 bg-white/50 dark:bg-slate-900/50">
                    {pendingFiles.map((file: any) => (
                        <button 
                            key={file.id}
                            onClick={() => setActiveFileId(file.id)}
                            className={cn(
                                "relative w-14 h-14 rounded-lg overflow-hidden shrink-0 border-2 transition-all cursor-pointer p-0.5",
                                activeFileId === file.id ? "border-blue-500 shadow-md" : "border-transparent opacity-60 hover:opacity-100"
                            )}
                        >
                            {file.file.type.startsWith('image/') || file.file.type.startsWith('video/') ? (
                                <div className="relative w-full h-full">
                                    <img src={file.previewUrl} className="w-full h-full object-cover rounded-md" />
                                    {file.file.type.startsWith('video/') && (
                                        <div className="absolute inset-0 bg-black/20 flex items-center justify-center rounded-md">
                                            <PlayCircle size={16} className="text-white" />
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div className="w-full h-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center rounded-md">
                                    <File size={24} className="text-slate-500" />
                                </div>
                            )}
                            {file.status === 'uploading' && (
                                <div className="absolute inset-0 bg-black/60 flex items-center justify-center rounded-md">
                                    <span className="text-[10px] font-bold text-white">{file.progress}%</span>
                                </div>
                            )}
                            {file.status === 'success' && (
                                <div className="absolute inset-0 bg-black/60 flex items-center justify-center rounded-md">
                                    <span className="text-[10px] font-bold text-green-400">Done</span>
                                </div>
                            )}
                        </button>
                    ))}
                </div>
            )}
        </motion.div>
    );
};
