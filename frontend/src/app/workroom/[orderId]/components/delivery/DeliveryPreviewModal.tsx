"use client";

import React, { useState, useEffect } from "react";
import { X, Download, Maximize2, Loader2, AlertCircle } from "lucide-react";
import { downloadFile } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

interface DeliveryPreviewModalProps {
    isOpen: boolean;
    onClose: () => void;
    url: string;
    fileName?: string;
}

export default function DeliveryPreviewModal({ isOpen, onClose, url, fileName }: DeliveryPreviewModalProps) {
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    
    const targetString = `${fileName || ''} ${url || ''}`.toLowerCase();
    const isImage = targetString.includes('/image/upload/') || 
                    url?.startsWith('data:image/') ||
                    /\.(jpg|jpeg|png|webp|gif|svg|bmp|avif)($|\?)/i.test(targetString);
    const isPdf = /\.pdf($|\?)/i.test(targetString);

    // Reset states when URL changes
    useEffect(() => {
        setLoading(true);
        setError(false);
    }, [url]);

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 md:p-12">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="absolute inset-0 bg-[#0A1F44]/90 backdrop-blur-xl"
                    />
                    
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className="relative w-full max-w-6xl h-full bg-white rounded-[40px] shadow-2xl overflow-hidden flex flex-col"
                    >
                        {/* Header */}
                        <div className="px-8 py-6 border-b border-gray-100 flex items-center justify-between bg-white shrink-0">
                            <div className="flex flex-col">
                                <h3 className="text-xl font-black text-[#0A1F44] tracking-tight">{fileName || "Document Preview"}</h3>
                                <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest mt-0.5">Secure Workroom Viewer</p>
                            </div>
                            <div className="flex items-center gap-3">
                                <button 
                                    onClick={() => downloadFile(url, fileName || "Final_Deliverables.zip")}
                                    className="h-11 px-6 bg-gray-100 text-[#0A1F44] rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-gray-200 transition-all flex items-center gap-2 border border-gray-100 cursor-pointer"
                                >
                                    <Download size={14} />
                                    Download
                                </button>
                                <button 
                                    onClick={onClose}
                                    className="w-11 h-11 bg-gray-150 text-gray-400 rounded-2xl flex items-center justify-center hover:text-rose-500 hover:bg-rose-50 transition-all border border-gray-100 cursor-pointer"
                                >
                                    <X size={20} />
                                </button>
                            </div>
                        </div>

                        {/* Content */}
                        <div className="flex-1 overflow-auto bg-gray-50/50 flex items-center justify-center p-8">
                            {isImage ? (
                                <div className="relative w-full h-full flex items-center justify-center">
                                    {loading && (
                                        <div className="absolute inset-0 flex items-center justify-center bg-gray-50/50">
                                            <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
                                        </div>
                                    )}
                                    <img 
                                        src={url} 
                                        alt="Preview" 
                                        onLoad={() => setLoading(false)}
                                        onError={() => { setError(true); setLoading(false); }}
                                        className={`max-w-full max-h-full object-contain rounded-2xl shadow-lg border border-white transition-opacity duration-300 ${loading ? 'opacity-0' : 'opacity-100'}`}
                                    />
                                </div>
                            ) : isPdf ? (
                                <div className="relative w-full h-full rounded-2xl overflow-hidden bg-white border border-gray-100 shadow-sm">
                                    {loading && (
                                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-50/50 gap-4">
                                            <Loader2 className="w-10 h-10 text-indigo-500 animate-spin" />
                                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Loading Document...</span>
                                        </div>
                                    )}
                                    {error ? (
                                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-50 gap-6 p-8 text-center">
                                            <div className="w-16 h-16 rounded-3xl bg-amber-50 text-amber-500 flex items-center justify-center">
                                                <AlertCircle size={32} />
                                            </div>
                                            <div className="space-y-2">
                                                <h4 className="text-lg font-black text-[#0A1F44]">Preview Unavailable</h4>
                                                <p className="text-sm font-medium text-gray-400 max-w-xs">Security restrictions or large file size may prevent previewing this PDF directly.</p>
                                            </div>
                                            <button 
                                                onClick={() => downloadFile(url, fileName || "Final_Deliverables.zip")}
                                                className="h-14 px-10 bg-[#0A1F44] text-white rounded-2xl text-[11px] font-black uppercase tracking-widest hover:bg-black transition-all flex items-center gap-2 cursor-pointer"
                                            >
                                                <Download size={16} />
                                                Download to View
                                            </button>
                                        </div>
                                    ) : (
                                        <iframe 
                                            src={`${url}#toolbar=0`} 
                                            className={`w-full h-full transition-opacity duration-500 ${loading ? 'opacity-0' : 'opacity-100'}`}
                                            title="PDF Preview"
                                            onLoad={() => setLoading(false)}
                                            onError={() => { setError(true); setLoading(false); }}
                                        />
                                    )}
                                </div>
                            ) : (
                                <div className="text-center space-y-4">
                                    <div className="w-20 h-20 rounded-[32px] bg-indigo-50 text-indigo-400 flex items-center justify-center mx-auto">
                                        <Maximize2 size={32} />
                                    </div>
                                    <div className="space-y-2">
                                        <h4 className="text-lg font-black text-[#0A1F44]">Preview Not Available</h4>
                                        <p className="text-sm font-medium text-gray-400 max-w-xs mx-auto">This file type cannot be previewed directly. Please download the file to view its contents.</p>
                                    </div>
                                    <button 
                                        onClick={() => downloadFile(url, fileName || "Final_Deliverables.zip")}
                                        className="inline-flex h-14 px-10 bg-indigo-600 text-white rounded-2xl text-[11px] font-black uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-600/20 items-center gap-2 cursor-pointer"
                                    >
                                        <Download size={16} />
                                        Download Now
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Footer Info */}
                        <div className="px-8 py-4 bg-gray-50 border-t border-gray-100 flex items-center justify-center text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em] shrink-0">
                            FREELANCEHUB SECURE VIEW • END-TO-END ENCRYPTED ASSETS
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
