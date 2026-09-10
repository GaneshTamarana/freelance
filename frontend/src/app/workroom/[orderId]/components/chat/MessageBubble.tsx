"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FileText, Download, X, CheckCheck, Timer, ChevronLeft, ChevronRight } from "lucide-react";
import { format } from "date-fns";
import { downloadFile } from "@/lib/utils";
import { Message } from "../../types";

interface Props {
    message: Message;
    isSelf: boolean;
    avatar?: string;
    allImages?: { url: string; name: string }[];
}

export default function MessageBubble({ message, isSelf, avatar, allImages }: Props) {
    const [previewIndex, setPreviewIndex] = useState<number | null>(null);
    const isSystem = message.role === 'system';

    const checkIsImage = (file: any): boolean => {
        if (!file) return false;
        const type = (file.type || '').toLowerCase();
        if (type.startsWith('image/')) return true;

        const name = (file.name || file.fileName || '').toLowerCase();
        const url = (file.url || '').toLowerCase();

        if (url.includes('/image/upload/')) return true;
        if (/\.(jpg|jpeg|png|gif|webp|bmp|svg|avif)($|\?)/i.test(name)) return true;
        if (/\.(jpg|jpeg|png|gif|webp|bmp|svg|avif)($|\?)/i.test(url)) return true;

        return false;
    };

    const hasAttachments = message.attachments && message.attachments.length > 0;
    const hasImageAttachment = hasAttachments && message.attachments?.some(file => checkIsImage(file));

    // Gallery images list (uses allImages if provided, or falls back to message image attachments)
    const galleryImages = React.useMemo(() => {
        if (allImages && allImages.length > 0) return allImages;
        const localImgs: { url: string; name: string }[] = [];
        (message.attachments || []).forEach(f => {
            if (checkIsImage(f) && f.url) {
                localImgs.push({ url: f.url, name: f.name || (f as any).fileName || 'image' });
            }
        });
        return localImgs;
    }, [allImages, message.attachments]);

    const openPreviewForUrl = (targetUrl: string) => {
        const idx = galleryImages.findIndex(img => img.url === targetUrl);
        if (idx !== -1) {
            setPreviewIndex(idx);
        } else {
            setPreviewIndex(0);
        }
    };

    // Keyboard Arrow navigation for image lightbox
    useEffect(() => {
        if (previewIndex === null) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "ArrowLeft") {
                setPreviewIndex(prev => (prev !== null && prev > 0 ? prev - 1 : prev));
            } else if (e.key === "ArrowRight") {
                setPreviewIndex(prev => (prev !== null && prev < galleryImages.length - 1 ? prev + 1 : prev));
            } else if (e.key === "Escape") {
                setPreviewIndex(null);
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [previewIndex, galleryImages.length]);

    if (isSystem) {
        return (
            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex justify-center my-3 w-full"
            >
                <div className="bg-slate-100/70 dark:bg-zinc-900 text-slate-500 dark:text-zinc-400 text-caption font-semibold px-3 py-0.5 rounded-full select-none border border-slate-200/60 dark:border-zinc-800 flex items-center justify-center gap-1.5 shadow-2xs">
                    <Timer size={12} className="text-slate-400 shrink-0" />
                    <span>{message.text}</span>
                </div>
            </motion.div>
        );
    }

    const isAutoAttachmentText = (text?: string) => {
        if (!text) return true;
        const cleanText = text.trim();
        return (
            cleanText.includes('Sent attachment:') ||
            cleanText.includes('Shared file:')
        );
    };

    const shouldShowText = message.text && message.text.trim().length > 0 && !(hasImageAttachment && isAutoAttachmentText(message.text));

    const formattedTime = (() => {
        try {
            return message.timestamp ? format(new Date(message.timestamp), 'h:mm a') : '';
        } catch {
            return '';
        }
    })();

    const activeImage = previewIndex !== null ? galleryImages[previewIndex] : null;

    return (
        <>
            <div className={`flex gap-2.5 items-end ${isSelf ? 'flex-row-reverse' : 'flex-row'} w-full group/msg my-1`}>
                {/* Avatar for Counterparty */}
                {!isSelf && (
                    <div className="w-8 h-8 rounded-full overflow-hidden border border-slate-200 dark:border-zinc-800 shadow-2xs self-end mb-0.5 shrink-0 bg-slate-100 dark:bg-zinc-800 flex items-center justify-center text-xs font-bold text-slate-700 dark:text-zinc-300 select-none">
                        {avatar ? (
                            <img src={avatar} alt={message.senderName || "User"} className="w-full h-full object-cover" />
                        ) : (
                            <span>{(message.senderName || 'C').charAt(0).toUpperCase()}</span>
                        )}
                    </div>
                )}

                <div className={`max-w-[80%] min-w-0 group flex flex-col ${isSelf ? 'items-end' : 'items-start'}`}>
                    {/* Sender Name if counterparty */}
                    {!isSelf && message.senderName && (
                        <span className="text-[11px] font-semibold text-slate-400 dark:text-zinc-500 mb-1 ml-1 select-none">
                            {message.senderName}
                        </span>
                    )}

                    {/* Text Message Bubble with Solid Color and Hover-to-Show Timestamp Animation */}
                    {shouldShowText && (
                        <div className={`px-3.5 py-2 text-body-sm leading-relaxed relative group/bubble transition-all max-w-full min-w-0 ${isSelf
                                ? 'bg-[#2563EB] text-white rounded-2xl rounded-br-none shadow-2xs font-medium'
                                : 'bg-slate-100 dark:bg-zinc-900 text-slate-900 dark:text-white rounded-2xl rounded-tl-none border border-slate-200/80 dark:border-zinc-800 shadow-2xs font-medium'
                            }`}>
                            <div className="flex items-baseline min-w-0 max-w-full">
                                <span className="whitespace-pre-wrap break-words [overflow-wrap:anywhere] [word-break:break-word] min-w-0">{message.text}</span>
                                {formattedTime && (
                                    <span className={`text-caption font-mono tabular-nums whitespace-nowrap max-w-0 opacity-0 overflow-hidden group-hover/bubble:max-w-[120px] group-hover/bubble:opacity-100 transition-all duration-300 ease-out select-none flex items-center shrink-0 ml-0 group-hover/bubble:ml-2 ${isSelf ? 'text-white/80' : 'text-slate-400 dark:text-zinc-500'
                                        }`}>
                                        <span>{formattedTime}</span>
                                        {isSelf && <CheckCheck size={12} className="ml-1 text-white/90 shrink-0" strokeWidth={2.2} />}
                                    </span>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Attachments Section */}
                    {hasAttachments && (
                        <div className={`space-y-1.5 ${shouldShowText ? 'mt-1.5' : ''} ${isSelf ? 'flex flex-col items-end' : 'flex flex-col items-start'}`}>
                            {message.attachments?.map((file, idx) => {
                                const isImage = checkIsImage(file);

                                if (isImage) {
                                    return (
                                        <div
                                            key={file.id || idx}
                                            className="relative group/img overflow-hidden rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-2xs max-w-[300px] bg-slate-100/50 dark:bg-zinc-900 cursor-pointer"
                                            onClick={() => openPreviewForUrl(file.url)}
                                        >
                                            <img
                                                src={file.url}
                                                alt={file.name || 'Image attachment'}
                                                className="w-full max-h-[260px] object-cover transition-transform duration-300 group-hover/img:scale-[1.02]"
                                            />
                                        </div>
                                    );
                                }

                                return (
                                    <div
                                        key={file.id || idx}
                                        onClick={() => downloadFile(file.url, file.name)}
                                        className={`rounded-2xl p-3 flex items-center gap-3 transition-all cursor-pointer shadow-2xs ${isSelf
                                                ? 'bg-[#2563EB] text-white'
                                                : 'bg-slate-100 dark:bg-zinc-900 text-slate-900 dark:text-white border border-slate-200/80 dark:border-zinc-800'
                                            }`}
                                    >
                                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${isSelf
                                                ? 'bg-white/20 text-white'
                                                : 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400'
                                            }`}>
                                            <FileText size={16} />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="text-caption font-bold truncate">
                                                {file.name}
                                            </p>
                                            <p className={`text-[10px] font-semibold mt-0.5 ${isSelf ? 'text-white/70' : 'text-slate-400 dark:text-zinc-500'
                                                }`}>
                                                {file.size || 'Document'}
                                            </p>
                                        </div>
                                        <Download size={14} className={`shrink-0 ${isSelf ? 'text-white/80' : 'text-slate-400 group-hover:text-indigo-600'
                                            }`} />
                                    </div>
                                );
                            })}

                            {!shouldShowText && formattedTime && (
                                <div className={`text-caption font-mono tabular-nums px-1 text-[10px] select-none ${isSelf ? 'text-slate-400 dark:text-zinc-500' : 'text-slate-400 dark:text-zinc-500'
                                    }`}>
                                    <span>{formattedTime}</span>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Lightbox Image Preview Modal with Viewport Gallery Navigation Arrows */}
            <AnimatePresence>
                {previewIndex !== null && activeImage && (
                    <div
                        className="fixed inset-0 z-[100] bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4 sm:p-10 select-none"
                        onClick={() => setPreviewIndex(null)}
                    >
                        {/* Outer Prev Image Arrow (Fixed Outside Image) */}
                        {previewIndex > 0 && (
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setPreviewIndex(prev => (prev !== null && prev > 0 ? prev - 1 : 0));
                                }}
                                className="fixed left-3 sm:left-8 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/10 hover:bg-white/25 active:bg-white/35 border border-white/20 text-white flex items-center justify-center shadow-2xl backdrop-blur-md transition-all hover:scale-110 cursor-pointer z-[110]"
                                title="Previous Image (Left Arrow)"
                            >
                                <ChevronLeft size={26} />
                            </button>
                        )}

                        {/* Outer Next Image Arrow (Fixed Outside Image) */}
                        {previewIndex < galleryImages.length - 1 && (
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setPreviewIndex(prev => (prev !== null && prev < galleryImages.length - 1 ? prev + 1 : prev!));
                                }}
                                className="fixed right-3 sm:right-8 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/10 hover:bg-white/25 active:bg-white/35 border border-white/20 text-white flex items-center justify-center shadow-2xl backdrop-blur-md transition-all hover:scale-110 cursor-pointer z-[110]"
                                title="Next Image (Right Arrow)"
                            >
                                <ChevronRight size={26} />
                            </button>
                        )}

                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            transition={{ duration: 0.15 }}
                            className="relative max-w-4xl max-h-[90vh] flex flex-col items-center gap-3 w-full"
                            onClick={(e) => e.stopPropagation()}
                        >
                            {/* Modal Header */}
                            <div className="flex items-center justify-between w-full text-white px-2">
                                <span className="text-xs font-bold truncate max-w-md">
                                    {activeImage.name} ({previewIndex + 1} of {galleryImages.length})
                                </span>
                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={() => downloadFile(activeImage.url, activeImage.name)}
                                        className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                                        title="Download"
                                    >
                                        <Download size={16} />
                                    </button>
                                    <button
                                        onClick={() => setPreviewIndex(null)}
                                        className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                                        title="Close"
                                    >
                                        <X size={16} />
                                    </button>
                                </div>
                            </div>

                            {/* Clean Unobstructed Image Container */}
                            <div className="relative flex items-center justify-center max-w-full max-h-[80vh]">
                                <img
                                    src={activeImage.url}
                                    alt={activeImage.name}
                                    className="max-w-full max-h-[80vh] rounded-2xl object-contain shadow-2xl border border-white/10"
                                />
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </>
    );
}

