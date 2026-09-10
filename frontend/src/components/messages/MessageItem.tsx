"use client";

import React, { memo, useRef, useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useSession } from "next-auth/react";
import { cn } from "@/lib/utils";
import { Clock, ArrowDownToLine, FileText, Download, ExternalLink, Play, Pause, Loader2, Star, CheckCircle, Check, CheckCheck, Timer, Pin, Forward, Lock, X, ChevronLeft, ChevronRight, Mic, Video, PhoneOff, Pencil, MoreVertical, ChevronDown } from "lucide-react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { mediaUrlBuilder } from "@/lib/mediaUrlBuilder";
import { toast } from "sonner";
import { downloadFile } from "@/lib/upload-utils";
import MeetingInviteCard from "@/components/messages/MeetingInviteCard";
import VoiceMessageBubble from "./VoiceMessageBubble";
import { useChat } from "@/hooks/chat/useChat";
import MessageActionMenu, { PinDurationModal } from "./MessageActionMenu";
import { useChatSocket } from "@/context/ChatSocketContext";
import apiClient from "@/lib/api-client";
import dynamic from 'next/dynamic';
import EmojiSelector from "@/components/Common/EmojiSelector";
import { Phone, PhoneMissed } from "lucide-react";

const PDFViewerModal = dynamic(() => import('./PDFViewerModal'), { ssr: false });
import PostSharePreview from "./PostSharePreview";
import CourseSharePreview from "./CourseSharePreview";
import JobSharePreview from "./JobSharePreview";
import GigSharePreview from "./GigSharePreview";

const formatTime = (seconds: number) => {
    if (isNaN(seconds)) return "0:00";
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
};

const WAVEFORM_HEIGHTS = [
    40, 60, 100, 50, 80, 40, 30, 70, 90, 40,
    50, 80, 100, 60, 40, 70, 90, 50, 30, 80,
    60, 40, 70, 100, 50, 80, 40, 60, 90, 50
];

const AudioPlayer = ({ url, isMe }: { url: string; isMe: boolean }) => {
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [duration, setDuration] = useState(0);
    const [currentTime, setCurrentTime] = useState(0);

    useEffect(() => {
        const audio = audioRef.current;
        if (!audio) return;

        const updateTime = () => setCurrentTime(audio.currentTime);
        const updateDuration = () => setDuration(audio.duration);
        const onEnded = () => setIsPlaying(false);

        audio.addEventListener('timeupdate', updateTime);
        audio.addEventListener('loadedmetadata', updateDuration);
        audio.addEventListener('ended', onEnded);

        return () => {
            audio.removeEventListener('timeupdate', updateTime);
            audio.removeEventListener('loadedmetadata', updateDuration);
            audio.removeEventListener('ended', onEnded);
        };
    }, []);

    const togglePlay = () => {
        if (!audioRef.current) return;
        if (isPlaying) {
            audioRef.current.pause();
        } else {
            audioRef.current.play()?.catch((err: any) => {
                console.log("Audio playback interrupted:", err);
            });
        }
        setIsPlaying(!isPlaying);
    };

    return (
        <div className="flex flex-col gap-2 p-1.5 md:p-3 bg-white dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-700/50 shadow-sm w-full max-w-[280px] md:max-w-xs transition-all hover:shadow-md">
            <div className="flex items-center gap-2 md:gap-3">
                <button
                    onClick={togglePlay}
                    className="w-10 h-10 md:w-12 md:h-12 rounded-full bg-blue-600 flex items-center justify-center text-white cursor-pointer hover:bg-blue-700 transition-colors shrink-0 shadow-lg shadow-blue-500/20"
                >
                    {isPlaying ? <Pause size={18} className="md:w-5 md:h-5" fill="currentColor" /> : <Play size={18} className="md:ml-1 md:w-5 md:h-5" fill="currentColor" />}
                </button>
                <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[11px] md:text-[12px] font-bold text-slate-500 uppercase tracking-wider">Voice Message</span>
                        <span className="text-[11px] md:text-[12px] font-medium text-slate-400 tabular-nums">{formatTime(duration)}</span>
                    </div>
                    <div className="flex items-end gap-[1.5px] md:gap-[2px] h-6 md:h-8 px-0.5">
                        {WAVEFORM_HEIGHTS.map((height, i) => {
                            const isPlayed = (i / WAVEFORM_HEIGHTS.length) <= (currentTime / (duration || 1));
                            return (
                                <motion.div
                                    key={i}
                                    className={cn("flex-1 rounded-full", isPlayed ? "bg-blue-500" : "bg-slate-200 dark:bg-slate-700")}
                                    animate={{
                                        height: isPlaying ? [`${height}%`, `${height * 0.4}%`, `${height}%`] : `${height}%`
                                    }}
                                    transition={{
                                        repeat: Infinity,
                                        duration: 0.6 + (i % 5) * 0.1,
                                        ease: "easeInOut"
                                    }}
                                    style={{ height: `${height}%` }}
                                />
                            );
                        })}
                    </div>
                </div>
            </div>
            <audio ref={audioRef} src={url} />
        </div>
    );
};

const StoryReplyPreview = ({ message, onViewStory }: { message: any; onViewStory?: (group: any) => void }) => {
    return null;
};

const MediaTile = ({ item, isMe, idx, total, onSelect, onPdfOpen, isReply = false }: any) => {
    const isObject = typeof item === 'object' && item !== null;
    const url = isObject ? item.url : item;
    const fileName = (isObject ? item.fileName : null) || (url?.split('/').pop()?.split('?')[0]) || 'File';
    
    const urlMediaType = mediaUrlBuilder.getMediaType(url, fileName);
    
    // Prioritize the explicitly provided item.type if available and valid
    let mediaType = urlMediaType;
    if (isObject && item.type && ['image', 'video', 'audio'].includes(item.type)) {
        mediaType = item.type;
    }

    const isImage = mediaType === 'image';
    const isVideo = mediaType === 'video';
    const isPdf = mediaType === 'pdf' || (isObject && item.type === 'file' && urlMediaType === 'pdf');

    const fileExt = fileName.includes('.') ? (fileName.split('.').pop()?.toUpperCase() || 'FILE') : 'FILE';

    if (isImage || isVideo) {
        let thumbUrl = url;
        const isCloudinaryVideo = isVideo && url.includes('cloudinary.com') && url.includes('/video/');
        
        if (isCloudinaryVideo) {
            thumbUrl = url.replace(/\.[^/.]+$/, ".jpg");
        }

        const commonClassNames = cn(
            "transition-transform duration-500 group-hover/tile:scale-105",
            (total === 1 && !isReply) ? "max-h-[min(350px,50vh)] w-auto min-w-[120px] object-contain" : "w-full h-full object-cover"
        );

        return (
            <div
                className={cn(
                    "relative overflow-hidden cursor-zoom-in group/tile h-full",
                    (isVideo && !isCloudinaryVideo) ? "bg-black" : "",
                    (isVideo) ? "bg-black" : "",
                    (total === 1 && !isReply) ? "w-auto max-w-full flex justify-center bg-black/5 dark:bg-white/5 rounded-lg" : "w-full"
                )}
                onClick={() => onSelect?.(idx)}
            >
                {isVideo && !isCloudinaryVideo ? (
                    <div className="relative w-full h-full bg-black/10 flex items-center justify-center">
                        <video
                            src={`${url}#t=0.001`}
                            className={commonClassNames}
                            controls={total === 1}
                            preload="metadata"
                            autoPlay={false}
                            muted={true}
                            playsInline
                            onLoadedData={(e) => {
                                window.dispatchEvent(new CustomEvent('chat:media-loaded', { detail: { isMe } }));
                                if (total > 1) {
                                    (e.target as HTMLVideoElement).currentTime = 0;
                                }
                            }}
                        />
                    </div>
                ) : (
                    <img
                        src={mediaUrlBuilder.getOptimizedImageUrl(isCloudinaryVideo ? thumbUrl : url, (total === 1 && !isReply) ? 800 : (isReply ? 100 : 400))}
                        alt="Media"
                        className={commonClassNames}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        onLoad={() => {
                            window.dispatchEvent(new CustomEvent('chat:media-loaded', { detail: { isMe } }));
                        }}
                    />
                )}
                {!isReply && <div className="absolute inset-0 bg-black/0 group-hover/tile:bg-black/10 transition-colors duration-300 pointer-events-none" />}
                {isVideo && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
                        <div className={cn("rounded-full bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center text-white shadow-xl", isReply ? "w-6 h-6" : "w-10 h-10")}>
                            <Play size={isReply ? 12 : 20} fill="currentColor" className="ml-0.5" />
                        </div>
                    </div>
                )}
            </div>
        );
    }

    return (
        <div
            onClick={() => {
                if (isReply) return;
                if (isPdf) onPdfOpen({ url: mediaUrlBuilder.getPDFPreviewUrl(url), fileName, downloadUrl: url });
                else window.open(url, '_blank');
            }}
            className={cn(
                "flex flex-col items-center justify-center h-full gap-2 transition-colors text-center shrink-0",
                isReply ? "p-1 min-h-0 aspect-square" : "p-3 min-h-[100px]",
                isMe ? "bg-white/10 hover:bg-white/20 text-white" : "bg-slate-50 hover:bg-slate-100 text-slate-700"
            )}
        >
            <div className={cn(
                "rounded-xl flex items-center justify-center shadow-sm shrink-0",
                isReply ? "w-6 h-6" : "w-10 h-10",
                isMe ? "bg-white/20" : "bg-blue-50 text-blue-600"
            )}>
                {isPdf ? <FileText size={isReply ? 14 : 20} /> : <Download size={isReply ? 14 : 20} />}
            </div>
            {!isReply && (
                <div className="flex flex-col min-w-0 px-2 w-full">
                    <span className="text-[11px] font-bold truncate block">{decodeURIComponent(fileName)}</span>
                    <span className="text-[9px] opacity-60 uppercase font-black">{fileExt}</span>
                </div>
            )}
        </div>
    );
};

const MediaMosaic = ({ attachments, isMe, onSelect, onPdfOpen, isReply = false, radiusClasses }: any) => {
    const total = attachments.length;
    if (total === 1 && !isReply) {
        return (
            <div className={cn("w-fit max-w-[min(260px,72vw)] overflow-hidden", radiusClasses || "rounded-xl")}>
                <MediaTile item={attachments[0]} isMe={isMe} idx={0} total={1} onSelect={onSelect} onPdfOpen={onPdfOpen} />
            </div>
        );
    }

    const displayItems = attachments.slice(0, 4);
    const extraCount = total - 4;

    const gridClasses = cn(
        "grid gap-[2px] w-full overflow-hidden",
        isReply ? "rounded-[6px] max-h-[80px]" : (radiusClasses || "rounded-xl max-w-[min(220px,60vw)]"),
        total === 2 ? "grid-cols-2 aspect-video" :
            total === 3 ? "grid-cols-2 grid-rows-2 aspect-square" :
                "grid-cols-2 aspect-square"
    );

    return (
        <div className={gridClasses}>
            {displayItems.map((item: any, idx: number) => {
                const isLarge = total === 3 && idx === 0;
                const isFourth = idx === 3;
                const hasMore = total > 4 && isFourth;

                return (
                    <div
                        key={idx}
                        className={cn(
                            "relative overflow-hidden h-full w-full",
                            isLarge && "row-span-2 col-span-1"
                        )}
                    >
                        <MediaTile
                            item={item}
                            isMe={isMe}
                            idx={idx}
                            total={total}
                            onSelect={onSelect}
                            onPdfOpen={onPdfOpen}
                            isReply={isReply}
                        />
                        {hasMore && (
                            <div
                                className="absolute inset-0 bg-black/60 shadow-inner flex items-center justify-center text-white cursor-pointer z-10"
                                onClick={(e) => { e.stopPropagation(); onSelect?.(3); }}
                            >
                                <span className={cn("font-black", isReply ? "text-[10px]" : "text-xl")}>+{extraCount + 1}</span>
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
};

const ReplyPreview = ({ replyTo, isMe, chatType }: { replyTo: any; isMe: boolean; chatType?: string }) => {
    if (!replyTo) return null;

    // Jump functionality
    const handleJump = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        const element = document.getElementById(`msg-${replyTo._id}`);
        if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'center' });
            element.classList.add('ring-4', 'ring-[#2563EB]/50', 'ring-offset-2');
            setTimeout(() => {
                element.classList.remove('ring-4', 'ring-[#2563EB]/50', 'ring-offset-2');
            }, 1000);
        } else {
            toast.error("Original message not found locally");
        }
    };

    const senderData = replyTo.senderId;
    const sender = typeof senderData === 'object' && senderData
        ? ([senderData.firstName, senderData.lastName].filter(Boolean).join(' ') || senderData.name || 'User')
        : 'User';

    const attachments = replyTo.attachments || [];
    const hasMedia = attachments.length > 0;
    const isVoice = replyTo.type === 'voice' || replyTo.type === 'VOICE';

    return (
        <div
            onClick={handleJump}
            className={cn(
                "mb-1.5 rounded-[8px] flex items-stretch gap-3 cursor-pointer overflow-hidden transition-all hover:brightness-95 active:scale-[0.98]",
                isMe
                    ? "bg-black/15 border-l-[4px] border-white/40"
                    : "bg-black/5 border-l-[4px] border-[#2563EB]",
            )}
        >
            <div className="flex-1 flex flex-col justify-center min-w-0 py-2 pl-4.5 pr-2">
                {chatType !== 'direct' && (
                    <span className={cn("text-[12px] font-bold truncate mb-0.5", isMe ? "text-white/90" : "text-[#2563EB]")}>
                        {sender}
                    </span>
                )}
                <div className={cn("text-[13px] truncate flex items-center gap-1.5", isMe ? "text-white/80" : "text-slate-600/90")}>
                    {isVoice && (
                        <div className="flex items-center gap-1">
                            <Mic size={14} className="opacity-80" />
                            <span>Voice message • {formatTime(replyTo.duration || 0)}</span>
                        </div>
                    )}
                    {!isVoice && replyTo.content && <span className="truncate">{replyTo.content}</span>}
                    {!isVoice && !replyTo.content && hasMedia && (
                        <span className="truncate flex items-center gap-1.5 opacity-80">
                            {mediaUrlBuilder.getMediaType(attachments[0]?.url || attachments[0]) === 'image' ? (
                                <><span>📸</span><span>Image</span></>
                            ) : (
                                <><span>📎</span><span>Attachment</span></>
                            )}
                            {attachments.length > 1 && <span className="text-[11px] font-bold opacity-70">+{attachments.length - 1}</span>}
                        </span>
                    )}
                </div>
            </div>

            {hasMedia && !isVoice && (
                <div className="shrink-0 w-[60px] max-h-[60px] bg-black/5 flex items-center justify-center">
                    {attachments.length === 1 ? (
                        <MediaTile item={attachments[0]} isMe={isMe} total={1} idx={0} isReply={true} />
                    ) : (
                        <div className="w-full h-full scale-[0.8] origin-center">
                            <MediaMosaic attachments={attachments} isMe={isMe} isReply={true} />
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

const MinimalLightboxVideo = ({ src, setIsImageLoading }: { src: string, setIsImageLoading: (loading: boolean) => void }) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [progress, setProgress] = useState(0);
    const [duration, setDuration] = useState(0);
    const [currentTime, setCurrentTime] = useState(0);
    const [isPlaying, setIsPlaying] = useState(true);

    const togglePlay = (e?: React.MouseEvent) => {
        if (e) e.stopPropagation();
        if (videoRef.current) {
            if (videoRef.current.paused) {
                videoRef.current.play();
                setIsPlaying(true);
            } else {
                videoRef.current.pause();
                setIsPlaying(false);
            }
        }
    };

    return (
        <div className="relative flex flex-col w-auto h-auto max-w-[95vw] items-center justify-center cursor-pointer" onClick={togglePlay}>
            <motion.video
                ref={videoRef}
                key={src}
                initial={{ opacity: 0, scale: 0.95, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
                src={src}
                autoPlay
                playsInline
                loop
                onLoadedData={() => setIsImageLoading(false)}
                onError={() => {
                    setIsImageLoading(false);
                    // toast imported elsewhere, but failing silently is fine for minimal player
                }}
                onTimeUpdate={(e) => {
                    const vid = e.currentTarget;
                    setCurrentTime(vid.currentTime);
                    if (vid.duration) setProgress((vid.currentTime / vid.duration) * 100);
                }}
                onLoadedMetadata={(e) => {
                    setDuration(e.currentTarget.duration);
                }}
                className="w-auto h-[70vh] md:h-[85vh] max-w-[95vw] object-contain bg-black rounded-2xl shadow-[0_0_80px_rgba(0,0,0,0.5)] transition-opacity duration-300"
            />
            
            {/* Minimal Progress Bar Overlay */}
            <div 
                className="absolute bottom-4 left-1/2 -translate-x-1/2 w-[90%] md:w-[80%] max-w-md flex items-center gap-3 bg-black/60 backdrop-blur-md rounded-full px-4 py-2 z-50 transition-opacity duration-300" 
                onClick={e => e.stopPropagation()}
            >
                <span className="text-white/90 text-[11px] font-bold font-mono tracking-tighter">
                    {formatTime(currentTime)}
                </span>
                <div 
                    className="flex-1 h-1.5 bg-white/20 rounded-full cursor-pointer relative overflow-hidden group"
                    onClick={(e) => {
                        e.stopPropagation();
                        if (videoRef.current && duration > 0) {
                            const rect = e.currentTarget.getBoundingClientRect();
                            const clickX = e.clientX - rect.left;
                            const newTime = Math.max(0, Math.min(duration, (clickX / rect.width) * duration));
                            videoRef.current.currentTime = newTime;
                            setCurrentTime(newTime);
                        }
                    }}
                >
                    <div className="absolute top-0 left-0 h-full bg-white rounded-full group-hover:bg-[#1EA1FF] transition-colors" style={{ width: `${progress}%` }} />
                </div>
                <span className="text-white/60 text-[11px] font-bold font-mono tracking-tighter">
                    {formatTime(duration)}
                </span>
            </div>
            
            {/* Play/Pause indicator overlay */}
            <AnimatePresence>
                {!isPlaying && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        className="absolute inset-0 flex items-center justify-center pointer-events-none z-40"
                    >
                        <div className="w-16 h-16 bg-black/50 backdrop-blur-md rounded-full flex items-center justify-center border border-white/20">
                            <Play size={32} className="text-white ml-1" fill="white" />
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

const MessageItem = memo(({
    message,
    isWidget = false,
    onViewStory,
    selectionMode = false,
    isSelected = false,
    onToggleSelect,
    isAnnouncement = false,
    onReply,
    groupPosition = 'single',
    isLastOfGroup = true,
    onDoodleExpand,
    onEnableSelectionMode,
    onAskMetaAI,
    onForwardDirectly,
}: {
    message: any;
    isWidget?: boolean;
    onViewStory?: (group: any) => void;
    selectionMode?: boolean;
    isSelected?: boolean;
    onToggleSelect?: () => void;
    isAnnouncement?: boolean;
    onReply?: (message: any) => void;
    groupPosition?: 'single' | 'first' | 'middle' | 'last';
    isLastOfGroup?: boolean;
    onDoodleExpand?: (data: { canvasId: string; messageId: string; scrollOffset?: number }) => void;
    onEnableSelectionMode?: () => void;
    onAskMetaAI?: (message: any) => void;
    onForwardDirectly?: (messageId: string) => void;
}) => {
    const { data: session } = useSession();
    const currentUserId = (session?.user as any)?.id || (session?.user as any)?._id;
    const { singleChat, reactToMessage, removeReaction, pinMessage, unpinMessage, starMessages, unstarMessages } = useChat();
    const { socket } = useChatSocket();
    const [showActions, setShowActions] = useState(false);
    const [openDirection, setOpenDirection] = useState<'above' | 'below'>('below');
    const [menuStyle, setMenuStyle] = useState<React.CSSProperties>({});
    const [menuPos, setMenuPos] = useState<{ x: number; y: number } | null>(null);
    const bubbleRef = useRef<HTMLDivElement>(null);
    const [showPinModal, setShowPinModal] = useState(false);
    const [selectedPinDuration, setSelectedPinDuration] = useState<'24h' | '7d' | '30d'>('7d');

    // senderId can be: populated object { _id, name, avatar }, a plain string ID, or 'me' (optimistic)
    const senderObj = typeof message.senderId === "object" ? message.senderId : null;
    const senderId = senderObj
        ? (senderObj._id || senderObj.id)?.toString?.()
        : message.senderId?.toString?.();

    const isMe = senderId === "me" || senderId === currentUserId;
    const isShareType = ['post_share', 'course_share', 'job_share', 'gig_share', 'story_share', 'call_log', 'meeting_invite'].includes(message.type);

    // Check if it's a group chat to decide whether to show avatars/names
    const chatType = (singleChat?.chat as any)?.type;
    const isGroupChat = (singleChat?.chat as any)?.isGroup || chatType === "group" || chatType === "community_group";

    const [activePdf, setActivePdf] = useState<{ url: string; fileName: string; downloadUrl: string } | null>(null);
    const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
    const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
    const [isImageLoading, setIsImageLoading] = useState(true);

    useEffect(() => {
        if (lightboxUrl) {
            document.body.style.setProperty('overflow', 'hidden', 'important');
            document.documentElement.style.setProperty('overflow', 'hidden', 'important');
        } else {
            document.body.style.removeProperty('overflow');
            document.documentElement.style.removeProperty('overflow');
        }
        return () => {
            document.body.style.removeProperty('overflow');
            document.documentElement.style.removeProperty('overflow');
        };
    }, [lightboxUrl]);

    const isSending = message.status === "sending";
    const [showEmojiSelector, setShowEmojiSelector] = useState(false);
    const quickReactionTriggerRef = useRef<HTMLButtonElement>(null);

    // Global listener to ensure only one menu is open at a time
    useEffect(() => {
        const handleCloseAll = (e: Event) => {
            const detail = (e as CustomEvent).detail;
            if (detail?.exceptMessageId !== message._id) {
                setShowActions(false);
            }
        };
        window.addEventListener('close-all-menus', handleCloseAll);
        return () => window.removeEventListener('close-all-menus', handleCloseAll);
    }, [message._id]);

    // Escape key listener to close menu
    useEffect(() => {
        if (!showActions) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setShowActions(false);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [showActions]);

    // Long press handler for mobile
    const longPressTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const isLongPressActiveRef = useRef(false);

    const handleOpenMenu = (
        target: { x: number; y: number } | HTMLDivElement | null,
        clickEvent?: React.MouseEvent
    ) => {
        const viewportHeight = window.innerHeight;
        const viewportWidth = window.innerWidth;
        const menuWidth = 280;
        const menuHeight = 340; // max estimated height of reactions + menu
        
        let style: React.CSSProperties = {
            right: 'auto',
        };
        
        if (target && 'x' in target && 'y' in target) {
            // Coordinate-based positioning (e.g. right click / context menu / long press)
            const x = target.x;
            const y = target.y;
            
            let leftPos = x;
            if (leftPos + menuWidth > viewportWidth) {
                leftPos = viewportWidth - menuWidth - 10;
            }
            leftPos = Math.max(10, leftPos);
            
            style.left = `${leftPos}px`;
            
            const spaceBelow = viewportHeight - y;
            const spaceAbove = y;
            
            if (spaceBelow >= menuHeight || spaceBelow >= spaceAbove) {
                style.top = `${y + 10}px`;
                style.bottom = 'auto';
                style.transformOrigin = isMe ? 'top right' : 'top left';
                setOpenDirection('below');
            } else {
                style.bottom = `${viewportHeight - y + 10}px`;
                style.top = 'auto';
                style.transformOrigin = isMe ? 'bottom right' : 'bottom left';
                setOpenDirection('above');
            }
        } else {
            // Element-based positioning (e.g. chevron button click)
            const bubble = target as HTMLDivElement | null;
            let bRect: DOMRect;
            if (bubble) {
                bRect = bubble.getBoundingClientRect();
            } else if (clickEvent) {
                bRect = (clickEvent.currentTarget as HTMLElement).getBoundingClientRect();
            } else {
                return;
            }
            
            // Calculate X coordinate
            let leftPos = isMe ? (bRect.right - menuWidth) : bRect.left;
            leftPos = Math.max(10, Math.min(viewportWidth - menuWidth - 10, leftPos));
            style.left = `${leftPos}px`;
            
            // Calculate Y coordinate & open direction
            const spaceAbove = bRect.top;
            const spaceBelow = viewportHeight - bRect.bottom;
            
            if (spaceBelow >= menuHeight || spaceBelow >= spaceAbove) {
                // Open below the bubble
                let topPos = bRect.bottom + 5;
                if (topPos + menuHeight > viewportHeight) {
                    topPos = Math.max(10, viewportHeight - menuHeight - 10);
                }
                style.top = `${topPos}px`;
                style.bottom = 'auto';
                style.transformOrigin = isMe ? 'top right' : 'top left';
                setOpenDirection('below');
            } else {
                // Open above the bubble
                let bottomPos = viewportHeight - bRect.top + 5;
                const topEdge = viewportHeight - bottomPos - menuHeight;
                if (topEdge < 10) {
                    style.top = `10px`;
                    style.bottom = 'auto';
                } else {
                    style.bottom = `${bottomPos}px`;
                    style.top = 'auto';
                }
                style.transformOrigin = isMe ? 'bottom right' : 'bottom left';
                setOpenDirection('above');
            }
        }
        
        setMenuStyle(style);
        setMenuPos({
            x: parseFloat(style.left as string),
            y: style.top ? parseFloat(style.top as string) : (viewportHeight - parseFloat(style.bottom as string))
        });
        window.dispatchEvent(new CustomEvent('close-all-menus', { detail: { exceptMessageId: message._id } }));
        setShowActions(true);
    };

    const handleTouchStart = (e: React.TouchEvent) => {
        if (selectionMode || isAnnouncement || isDoodle) return;
        isLongPressActiveRef.current = false;
        const touch = e.touches[0];
        const touchX = touch.clientX;
        const touchY = touch.clientY;
        longPressTimeoutRef.current = setTimeout(() => {
            isLongPressActiveRef.current = true;
            if (navigator.vibrate) navigator.vibrate(40);

            handleOpenMenu({ x: touchX, y: touchY });
        }, 500);
    };

    const handleTouchEnd = (e: React.TouchEvent) => {
        if (longPressTimeoutRef.current) {
            clearTimeout(longPressTimeoutRef.current);
        }
        if (isLongPressActiveRef.current) {
            e.preventDefault();
        }
    };

    const handleTouchMove = () => {
        if (longPressTimeoutRef.current) {
            clearTimeout(longPressTimeoutRef.current);
        }
    };

    const handleEmojiClick = (emojiData: any) => {
        handleReact(emojiData.emoji);
        setShowEmojiSelector(false);
    };

    // Resolve avatar / name for "other" side
    const senderName = senderObj
        ? [senderObj.firstName, senderObj.lastName].filter(Boolean).join(" ") || senderObj.name || "User"
        : "User";
    const senderAvatar = senderObj ? senderObj.avatar : null;
    const isStarred = message.isStarred || (message.starredBy?.includes(currentUserId) ?? false);
    const reactions = message.reactions || [];
    const groupedReactions = reactions.reduce((acc: any, curr: any) => {
        acc[curr.emoji] = (acc[curr.emoji] || 0) + 1;
        return acc;
    }, {});

    const userReactions = reactions.filter((r: any) => {
        if (!r?.userId) return false;
        const rUid = typeof r.userId === 'object' && r.userId !== null
            ? (r.userId._id || r.userId.id || r.userId.toString())
            : r.userId;
        return rUid?.toString() === currentUserId?.toString();
    }).map((r: any) => r.emoji);

    const pinnedMessages = singleChat?.chat?.pinnedMessages || [];
    const isPinned = pinnedMessages.some((p: any) => {
        const pId = typeof p === 'object' ? p._id?.toString() : p?.toString();
        return pId === message._id?.toString();
    });
    const isForwarded = message.isForwarded;

    // Resolve replyTo: if it's a string (optimistic ID), look it up in current chat messages
    const replyToRaw = message.replyTo;
    
    // We import getMessageFromCache at the top, but we'll just require it inline if we didn't
    let resolvedReplyTo = replyToRaw;
    if (replyToRaw && typeof replyToRaw === 'string') {
        const chatId = message.conversationId?._id || message.conversationId;
        if (chatId) {
            try {
                // Try to get the decrypted message from the chat cache
                const { getMessageFromCache } = require('@/hooks/chat/useChatMessages');
                resolvedReplyTo = getMessageFromCache(chatId.toString(), replyToRaw) || null;
            } catch (e) {
                // Fallback
                resolvedReplyTo = singleChat?.messages?.find((m: any) => m._id === replyToRaw) ?? null;
            }
        } else {
            resolvedReplyTo = singleChat?.messages?.find((m: any) => m._id === replyToRaw) ?? null;
        }
    }

    const isSystem = message.type === "system";

    const handleReact = (emoji: string) => {
        const conversationId = message.conversationId?.toString() || singleChat?.chat?._id?.toString();
        if (!conversationId || !currentUserId) return;

        if (userReactions.includes(emoji)) {
            removeReaction(conversationId, message._id, emoji, currentUserId);
        } else {
            reactToMessage(conversationId, message._id, emoji, currentUserId);
        }
    };


    const handlePin = () => {
        if (!singleChat?.chat?._id) return;
        if (isPinned) {
            unpinMessage(singleChat.chat._id, message._id);
        } else {
            // Show WhatsApp-style duration picker before pinning
            setShowPinModal(true);
        }
    };

    const handleConfirmPin = () => {
        if (!singleChat?.chat?._id) return;
        pinMessage(singleChat.chat._id, message._id);
        setShowPinModal(false);
    };

    const handleDelete = () => {
        toast.loading("Deleting message...", { id: `delete-${message._id}` });
        
        // Use the robust bulk delete API which guarantees UI and DB deletion
        import("@/hooks/chat/useChat").then(({ useChat }) => {
            const { deleteMessages } = useChat.getState();
            deleteMessages([message._id]).finally(() => {
                toast.dismiss(`delete-${message._id}`);
            });
        });
    };

    const getRadiusClasses = () => {
        if (isAnnouncement) {
            return "rounded-[18px] md:rounded-[20px]";
        }

        if (isMe) {
            // Outgoing messages (right-aligned)
            switch (groupPosition) {
                case 'first':
                    return "rounded-tl-[18px] rounded-tr-[18px] rounded-bl-[18px] rounded-br-[4px] md:rounded-tl-[20px] md:rounded-tr-[20px] md:rounded-bl-[20px] md:rounded-br-[4px]";
                case 'middle':
                    return "rounded-tl-[18px] rounded-tr-[4px] rounded-bl-[18px] rounded-br-[4px] md:rounded-tl-[20px] md:rounded-tr-[4px] md:rounded-bl-[20px] md:rounded-br-[4px]";
                case 'last':
                    return "rounded-tl-[18px] rounded-tr-[4px] rounded-bl-[18px] rounded-br-[18px] md:rounded-tl-[20px] md:rounded-tr-[4px] md:rounded-bl-[20px] md:rounded-br-[20px]";
                case 'single':
                default:
                    return "rounded-[18px] md:rounded-[20px]";
            }
        } else {
            // Incoming messages (left-aligned)
            switch (groupPosition) {
                case 'first':
                    return "rounded-tl-[18px] rounded-tr-[18px] rounded-bl-[4px] rounded-br-[18px] md:rounded-tl-[20px] md:rounded-tr-[20px] md:rounded-bl-[4px] md:rounded-br-[20px]";
                case 'middle':
                    return "rounded-tl-[4px] rounded-tr-[18px] rounded-bl-[4px] rounded-br-[18px] md:rounded-tl-[4px] md:rounded-tr-[20px] md:rounded-bl-[4px] md:rounded-br-[20px]";
                case 'last':
                    return "rounded-tl-[4px] rounded-tr-[18px] rounded-bl-[18px] rounded-br-[18px] md:rounded-tl-[4px] md:rounded-tr-[20px] md:rounded-bl-[20px] md:rounded-br-[20px]";
                case 'single':
                default:
                    return "rounded-[18px] md:rounded-[20px]";
            }
        }
    };

    const radiusClasses = getRadiusClasses();

    const isOnlyMedia = !message.content && (message.attachments && message.attachments.length > 0);
    const isImageOnly = message.type === 'image' || message.type === 'doodle' || ((message.type === 'text' || message.type === 'file') && isOnlyMedia);
    const hasOuterBackground = !['meeting_invite', 'voice', 'VOICE', 'doodle', 'post_share', 'course_share', 'job_share', 'gig_share', 'story_share', 'call_log'].includes(message.type) && !isImageOnly;

    if (isSystem) {
        return (
            <div className="flex justify-center my-3 w-full">
                <div className="bg-slate-100 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 text-[12.5px] font-medium px-4 py-1.5 rounded-[12px] tracking-wide max-w-[85%] text-center border border-slate-200/50 dark:border-slate-700/50 shadow-sm flex items-center justify-center gap-1.5">
                    <Timer size={14} className="text-slate-400 shrink-0" />
                    <span>
                        <span className="font-bold text-slate-700 dark:text-slate-300">{isMe ? "You" : senderName}</span> {message.content}
                    </span>
                </div>
            </div>
        );
    }

    const isDoodle = message.type === 'doodle';
    return (
        <>
            <motion.div
                layout="position"
                id={`msg-${message._id}`}
                className={cn(
                    "flex w-full relative no-scrollbar",
                    isDoodle
                        ? (isMe ? "justify-end mt-3 gap-3" : "justify-start mt-3 gap-3")
                        : (isAnnouncement ? "justify-center mt-4 gap-3" : (isMe ? "justify-end gap-3" : "justify-start gap-3")),
                    !isDoodle && (
                        groupPosition === 'single' || groupPosition === 'first'
                            ? "mt-3"          // full gap before first/solo message
                            : "mt-0.5"        // 2px micro-gap between grouped bubbles
                    ),
                    selectionMode && "cursor-pointer",
                    isPinned && "bg-blue-50/30 dark:bg-blue-500/5 py-1"
                )}
                onClick={selectionMode ? onToggleSelect : undefined}
            >
                {/* Selection Checkbox */}
                <AnimatePresence>
                    {selectionMode && (
                        <motion.div
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -10 }}
                            className="flex items-center"
                        >
                            <div className={cn(
                                "w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all",
                                isSelected ? "bg-[#1E62FF] border-[#1E62FF]" : "border-slate-300 dark:border-slate-700"
                            )}>
                                {isSelected && <Check size={14} className="text-white" strokeWidth={3} />}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Avatar on the left for others */}
                {!isMe && !isAnnouncement && (
                    <div className="flex flex-col justify-end w-8 md:w-9 shrink-0">
                        {(groupPosition === 'last' || groupPosition === 'single') && (
                            <div className="w-8 h-8 md:w-9 md:h-9 rounded-full overflow-hidden border border-slate-200 dark:border-slate-700 shadow-sm">
                                {senderAvatar ? (
                                    <img
                                        src={senderAvatar}
                                        alt=""
                                        className="w-full h-full object-cover"
                                        referrerPolicy="no-referrer"
                                    />
                                ) : (
                                    <div className="w-full h-full bg-linear-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900 flex items-center justify-center text-slate-500 dark:text-slate-400 text-xs font-bold uppercase">
                                        {senderName.charAt(0)}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}

                <div className={cn(
                    "flex flex-col min-w-0",
                    isDoodle
                        ? (isMe ? "items-end w-full max-w-[320px] sm:max-w-[400px]" : "items-start w-full max-w-[320px] sm:max-w-[400px]")
                        : (isAnnouncement
                            ? "max-w-2xl px-4 items-center"
                            : (isMe
                                ? (isShareType ? "items-end w-full max-w-[320px] sm:max-w-[400px]" : "items-end w-auto max-w-[78%] md:max-w-[68%]")
                                : (isShareType ? "items-start w-full max-w-[320px] sm:max-w-[400px]" : "items-start w-auto max-w-[78%] md:max-w-[68%]")))
                )}>
                    {/* Header (Group chats only) */}
                    {!isMe && !isAnnouncement && isGroupChat && !isDoodle && (groupPosition === 'single' || groupPosition === 'first') && (
                        <div className={cn("flex items-center gap-1.5 mb-1 ml-1")}>
                            <span className="text-[12px] md:text-[13px] font-bold text-slate-500 dark:text-slate-400">{senderName}</span>
                        </div>
                    )}

                    <div className={cn(
                        "flex flex-col max-w-full",
                        isMe ? "items-end" : "items-start"
                    )}>
                        <div className="relative w-fit max-w-full overflow-visible group">
                        {/* Message Body Container */}
                        <div
                            ref={bubbleRef}
                            id={`msg-bubble-${message._id}`}
                            className={cn(
                                "relative flex flex-col min-w-[60px] max-w-full group/bubble transition-all duration-200 no-scrollbar overflow-hidden",
                                !isDoodle && hasOuterBackground && (
                                    isMe
                                        ? "bg-[#0066ff] text-white"
                                        : "bg-white dark:bg-slate-800/80 text-slate-800 dark:text-slate-100 border border-slate-200/50 dark:border-slate-700/30"
                                ),
                                !isDoodle && hasOuterBackground && radiusClasses,
                                !isDoodle && hasOuterBackground && "shadow-sm",
                                isDoodle && "w-full bg-transparent border-none shadow-none p-0"
                            )}
                            onTouchStart={handleTouchStart}
                            onTouchEnd={handleTouchEnd}
                            onTouchMove={handleTouchMove}
                            onContextMenu={(e) => {
                                if (selectionMode) return;
                                e.preventDefault();
                                
                                // Use actual mouse coordinates like WhatsApp
                                const x = e.clientX;
                                const y = e.clientY;
                                
                                handleOpenMenu({ x, y });
                            }}
                        >
                            {/* Forwarded / Pinned Labels */}
                            {(isForwarded || isPinned) && (
                                <div className={cn(
                                    "flex flex-col gap-0.5 px-3 md:px-4 pt-2 mb-1 opacity-70",
                                    isMe ? "items-end" : "items-start"
                                )}>
                                    {isForwarded && (
                                        <div className="flex items-center gap-1.5">
                                            <Forward size={11} className="md:w-3 md:h-3" />
                                            <span className="text-[10px] md:text-[11px] font-medium italic">Forwarded</span>
                                        </div>
                                    )}
                                    {isPinned && (
                                        <div className="flex items-center gap-1.5">
                                            <Pin size={11} className="md:w-3 md:h-3" />
                                            <span className="text-[10px] md:text-[11px] font-medium italic">Pinned message</span>
                                        </div>
                                    )}
                                </div>
                            )}
                            {/* Meeting Invite Card */}
                            {message.type === 'meeting_invite' && (() => {
                                try {
                                    const meetingData = typeof message.content === 'string'
                                        ? JSON.parse(message.content)
                                        : message.content;
                                    return (
                                        <MeetingInviteCard
                                            meetingData={meetingData}
                                            isMine={isMe}
                                        />
                                    );
                                } catch {
                                    return null;
                                }
                            })()}

                            {/* Voice Message */}
                            {(message.type === 'voice' || message.type === 'VOICE') && (
                                <VoiceMessageBubble
                                    messageId={message._id}
                                    audioUrl={message.audioUrl}
                                    duration={message.duration}
                                    createdAt={new Date(message.createdAt)}
                                    isMine={isMe}
                                    waveform={(message as any).waveform}
                                    senderAvatar={senderAvatar}
                                    status={message.status}
                                    className={radiusClasses}
                                />
                            )}



                            {/* Call Log Message */}
                            {message.type === 'call_log' && (
                                <div className={cn(
                                    "flex flex-col gap-2 p-2.5 w-[180px] max-w-full font-outfit rounded-2xl border transition-all",
                                    isMe
                                        ? "bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700/50 text-slate-800 dark:text-slate-100"
                                        : "bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700/50"
                                )}>
                                    <div className="flex items-center gap-2.5">
                                        <div className={cn(
                                            "w-8 h-8 rounded-full flex items-center justify-center shrink-0 shadow-xs",
                                            message.callStatus === 'completed'
                                                ? "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                                : "bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400"
                                        )}>
                                            {message.callType === 'video' ? (
                                                <Video size={14} />
                                            ) : (
                                                <Phone size={14} />
                                            )}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <h4 className="text-xs font-bold tracking-tight uppercase text-slate-900 dark:text-white">
                                                {message.callType === 'video' ? 'Video Call' : 'Voice Call'}
                                            </h4>
                                            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-0.5 flex items-center gap-1">
                                                {message.callStatus === 'completed' ? (
                                                    <span>
                                                        Completed • {formatTime(message.duration || 0)}
                                                    </span>
                                                ) : message.callStatus === 'declined' ? (
                                                    <span>Declined</span>
                                                ) : (
                                                    <span>Missed</span>
                                                )}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Doodle Message */}
                            {message.type === 'doodle' && message.doodleUrl && (
                                <div className="w-full relative select-none pointer-events-none">
                                    <img
                                        src={message.doodleUrl}
                                        alt="Doodle"
                                        className={cn("w-full h-auto object-contain", radiusClasses)}
                                        style={{
                                            aspectRatio: `${message.canvasWidth || 1} / ${message.canvasHeight || 1}`,
                                        }}
                                        onLoad={() => {
                                            window.dispatchEvent(new CustomEvent('chat:media-loaded', { detail: { isMe } }));
                                        }}
                                    />
                                </div>
                            )}

                            {/* Standard Message Bubble (Text + Media Mosaic) */}
                            {(message.content || (message.attachments && message.attachments.length > 0) || message.type === 'file') && message.type !== 'meeting_invite' && message.type !== 'VOICE' && message.type !== 'voice' && message.type !== 'doodle' && message.type !== 'call_log' && (
                                <div
                                    className={cn(
                                        "relative whitespace-pre-wrap wrap-break-word overflow-hidden no-scrollbar",
                                        isMe && !isImageOnly
                                            ? "bg-[#0066ff] text-white"
                                            : "",
                                        !isMe && !isImageOnly
                                            ? "bg-white dark:bg-slate-800/20 text-slate-800 dark:text-slate-100"
                                            : "",
                                        radiusClasses,
                                        isSending && "opacity-60",
                                        isSelected && (isMe ? "ring-4 ring-blue-500/30" : "bg-blue-50 border-blue-200"),
                                        "min-w-[60px]",
                                        // Remove padding/background if only image, otherwise apply standard content padding
                                        isImageOnly
                                            ? "p-0 bg-transparent shadow-none border-none"
                                            : (isShareType
                                                ? "w-full max-w-[320px] sm:max-w-[400px] p-1.5"
                                                : cn(
                                                    "px-3 md:px-4",
                                                    isWidget ? "py-0.5 md:py-1" : "py-0"
                                                )),
                                        // Reduce padding if other media
                                        (!message.content && message.attachments?.length > 0 && !isImageOnly && !isShareType) && "p-1 md:p-1"
                                    )}
                                    style={{ lineHeight: "1.5" }}
                                >
                                    {/* WhatsApp-style Dropdown Button */}
                                    {!isAnnouncement && !selectionMode && (
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleOpenMenu(bubbleRef.current, e);
                                            }}
                                            className={cn(
                                                "absolute top-0 right-0 z-10 w-8 h-8 rounded-bl-xl flex items-start justify-end p-1.5",
                                                "opacity-0 group-hover:opacity-100 transition-opacity duration-200 cursor-pointer",
                                                isMe
                                                    ? "bg-gradient-to-bl from-[#2563EB] via-[#2563EB]/90 to-transparent text-white/90"
                                                    : "bg-gradient-to-bl from-white via-white/90 dark:from-slate-800 dark:via-slate-800/90 to-transparent text-slate-500 dark:text-slate-400"
                                            )}
                                        >
                                            <ChevronDown size={18} />
                                        </button>
                                    )}

                                    {/* Reply Preview inside bubble */}
                                    {resolvedReplyTo && (
                                        <div className="px-2.5 pt-2.5 pb-0">
                                            <ReplyPreview replyTo={resolvedReplyTo} isMe={isMe} chatType={singleChat?.chat?.type} />
                                        </div>
                                    )}

                                    {isAnnouncement && (
                                        <div className="flex items-center gap-2 mb-1.5 p-3 pb-0">
                                            <div className={cn("w-9 h-9 rounded-full overflow-hidden shrink-0 flex items-center justify-center font-bold text-sm", isMe ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600")}>
                                                {senderAvatar ? (
                                                    <img src={senderAvatar} alt={senderName || "?"} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                                ) : (
                                                    <span>
                                                        {senderName?.charAt(0)?.toUpperCase()}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="flex flex-col text-left justify-center">
                                                <span className={cn("text-[14px] font-semibold leading-tight", isMe ? "text-white/95" : "text-[#2563EB]")}>{isMe ? "You" : senderName}</span>
                                                <span className={cn("text-[11.5px] leading-tight mt-0.5", isMe ? "text-white/70" : "text-slate-500")}>Community admin</span>
                                            </div>
                                        </div>
                                    )}

                                    {message.type === 'story_reply' && (
                                        <div className="p-2 pb-0">
                                            <StoryReplyPreview message={message} onViewStory={onViewStory} />
                                        </div>
                                    )}

                                    {message.type === 'post_share' && message.postId && (
                                        <div className="p-0 min-w-0 overflow-hidden">
                                            <PostSharePreview
                                                postId={typeof message.postId === 'object' ? message.postId._id : message.postId}
                                                isMe={isMe}
                                            />
                                        </div>
                                    )}

                                    {message.type === 'course_share' && message.courseId && (
                                        <div className="p-0 min-w-0 overflow-hidden">
                                            <CourseSharePreview
                                                courseId={typeof message.courseId === 'object' ? message.courseId._id : message.courseId}
                                                isMe={isMe}
                                            />
                                        </div>
                                    )}

                                    {message.type === 'job_share' && message.jobId && (
                                        <div className="p-0 min-w-0 overflow-hidden">
                                            <JobSharePreview
                                                jobId={typeof message.jobId === 'object' ? message.jobId._id : message.jobId}
                                                isMe={isMe}
                                            />
                                        </div>
                                    )}

                                    {message.type === 'gig_share' && message.gigId && (
                                        <div className="p-0 min-w-0 overflow-hidden">
                                            <GigSharePreview
                                                gigId={typeof message.gigId === 'object' ? message.gigId._id : message.gigId}
                                                isMe={isMe}
                                            />
                                        </div>
                                    )}

                                    {message.content && message.type !== 'post_share' && message.type !== 'course_share' && message.type !== 'job_share' && message.type !== 'gig_share' && (
                                        <div className={cn(
                                            "relative break-words [overflow-wrap:anywhere]",
                                            isWidget ? "px-1 py-1 text-[11.5px] md:text-[12px]" : "px-1.5 py-1.5 text-[13px] md:px-2 md:text-[13.5px]",
                                            isAnnouncement && "text-left leading-relaxed"
                                        )}>
                                            {message.content.includes("📅 Meeting started! Join here: http") ? (
                                                <div className={cn("flex flex-col py-1", isWidget ? "min-w-[140px] gap-1.5" : "min-w-[180px] gap-3")}>
                                                    <span className={cn("font-semibold tracking-[0.01em]", isWidget ? "text-[12px]" : "")}>📅 Meeting started!</span>
                                                    <Link
                                                        href={"http" + message.content.split("http")[1]}
                                                        className={cn(
                                                            "inline-flex items-center justify-center font-bold transition-all shadow-sm w-full",
                                                            isWidget ? "gap-1.5 px-3 py-1.5 text-[11.5px] rounded-lg" : "gap-2 px-5 py-2.5 text-[14px] rounded-xl",
                                                            isMe ? "bg-white text-blue-600 hover:bg-white/90 active:scale-95" : "bg-blue-600 text-white hover:bg-blue-700 shadow-blue-500/30 active:scale-95"
                                                        )}
                                                    >
                                                        <Video size={isWidget ? 13 : 16} />
                                                        Join Now
                                                    </Link>
                                                </div>
                                            ) : (
                                                <span className="break-words font-normal tracking-[0.01em]">
                                                    {message.content}
                                                </span>
                                            )}
                                            {isStarred && (
                                                <Star className={cn("absolute bottom-2 right-2", isMe ? "text-white/60" : "text-amber-400")} size={12} fill="currentColor" />
                                            )}
                                        </div>
                                    )}

                                    {message.attachments && message.attachments.length > 0 && (
                                        <div className={cn(message.content ? "p-1 pt-0" : "p-0")}>
                                            <MediaMosaic
                                                attachments={message.attachments}
                                                isMe={isMe}
                                                onSelect={(idx: number) => {
                                                    const url = typeof message.attachments[idx] === 'object' ? message.attachments[idx].url : message.attachments[idx];
                                                    setIsImageLoading(true);
                                                    setLightboxUrl(url);
                                                    setLightboxIndex(idx);
                                                }}
                                                onPdfOpen={setActivePdf}
                                                radiusClasses={message.content ? "rounded-xl" : radiusClasses}
                                            />
                                        </div>
                                    )}
                                </div>
                            )}



                        </div>

                        {/* ── Side Emoji + More-Actions Buttons (OUTSIDE the overflow-hidden bubble) ── */}
                        {!isAnnouncement && !selectionMode && !isDoodle && (
                            <>
                                {/* 😊 Emoji trigger — positioned to the LEFT of sent bubbles, RIGHT of received */}
                                <button
                                    ref={quickReactionTriggerRef}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleOpenMenu(bubbleRef.current, e);
                                    }}
                                    className={cn(
                                        "absolute top-1/2 -translate-y-1/2 z-40",
                                        "hidden md:flex items-center justify-center",
                                        "w-8 h-8 rounded-full bg-white dark:bg-slate-800",
                                        "border border-slate-200/70 dark:border-slate-700/60 shadow-md",
                                        "opacity-0 group-hover:opacity-100 transition-all duration-200 cursor-pointer hover:scale-110",
                                        isMe ? "-left-10" : "-right-10"
                                    )}
                                    title="React to message"
                                >
                                    <span className="text-[17px] leading-none">😊</span>
                                </button>

                                {/* (MoreVertical external button removed in favor of internal WhatsApp-style ChevronDown button) */}
                            </>
                        )}

                        {/* Fixed Context Menu via Portal */}
                        {typeof document !== 'undefined' && createPortal(
                            <AnimatePresence>
                                {showActions && (
                                    <motion.div
                                        initial={{ opacity: 0, scale: 0.93 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.93 }}
                                        transition={{ duration: 0.12, ease: 'easeOut' }}
                                        className="fixed z-[9999] select-none"
                                        style={menuStyle}
                                    >
                                        {/* Backdrop: click outside and scroll closes */}
                                        <div
                                            className="fixed inset-0 z-[-1] cursor-default bg-transparent"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setShowActions(false);
                                            }}
                                            onWheel={(e) => {
                                                setShowActions(false);
                                            }}
                                            onTouchMove={(e) => {
                                                setShowActions(false);
                                            }}
                                        />
                                    <MessageActionMenu
                                        onReply={() => { onReply?.(message); setShowActions(false); }}
                                        onCopy={() => {
                                            navigator.clipboard.writeText(message.content || '');
                                            toast.success('Copied to clipboard');
                                            setShowActions(false);
                                        }}
                                        onForward={() => {
                                            if (onForwardDirectly) {
                                                onForwardDirectly(message._id);
                                            } else {
                                                if (onEnableSelectionMode) {
                                                    onEnableSelectionMode();
                                                    onToggleSelect?.();
                                                }
                                                toast.info('Select messages to forward');
                                            }
                                            setShowActions(false);
                                        }}
                                        onPin={() => {
                                            handlePin();
                                            if (!isPinned) setShowActions(false);
                                        }}
                                        isPinned={isPinned}
                                        onStar={() => {
                                            if (isStarred) {
                                                unstarMessages([message._id]);
                                                toast.success('Message unstarred');
                                            } else {
                                                starMessages([message._id]);
                                                toast.success('Message starred');
                                            }
                                            setShowActions(false);
                                        }}
                                        isStarred={isStarred}
                                        onSelectMode={() => {
                                            if (onEnableSelectionMode) {
                                                onEnableSelectionMode();
                                                onToggleSelect?.();
                                            }
                                            setShowActions(false);
                                        }}
                                        onDelete={() => { handleDelete(); setShowActions(false); }}
                                        onClose={() => setShowActions(false)}
                                        onReact={handleReact}
                                        userReactions={userReactions}
                                        onShowEmojiPicker={() => {
                                            setShowEmojiSelector(true);
                                            setShowActions(false);
                                        }}
                                    />
                                </motion.div>
                            )}
                            </AnimatePresence>,
                            document.body
                        )}

                        </div>

                        {/* Pin Duration Modal — rendered OUTSIDE AnimatePresence so it shows immediately */}
                        <PinDurationModal
                            open={showPinModal}
                            onClose={() => setShowPinModal(false)}
                            selectedDuration={selectedPinDuration}
                            onSelectDuration={(d) => setSelectedPinDuration(d)}
                            onConfirm={handleConfirmPin}
                        />

                        {/* Reactions Pill overlapping bubble */}
                        <AnimatePresence initial={false}>
                            {Object.keys(groupedReactions).length > 0 && (
                                <motion.div
                                    initial={{ height: 0, opacity: 0, marginTop: 0 }}
                                    animate={{ height: "auto", opacity: 1, marginTop: -9 }}
                                    exit={{ height: 0, opacity: 0, marginTop: 0 }}
                                    transition={{ duration: 0.2, ease: "easeInOut" }}
                                    className={cn(
                                        "z-20 select-none",
                                        isMe ? "mr-3" : "ml-3"
                                    )}
                                >
                                    <div className="flex flex-wrap items-center gap-1 bg-white dark:bg-slate-800 border border-slate-200/50 dark:border-slate-700/50 shadow-md rounded-full px-2.5 py-1 text-[12.5px] active:scale-95 transition-all cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700">
                                        {Object.entries(groupedReactions).map(([emoji, count]) => (
                                            <button
                                                key={emoji}
                                                onClick={(e) => { e.stopPropagation(); handleReact(emoji); }}
                                                className="flex items-center gap-0.5 cursor-pointer"
                                            >
                                                <span>{emoji}</span>
                                                {count as number > 1 && (
                                                    <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                                                        {count as number}
                                                    </span>
                                                )}
                                            </button>
                                        ))}
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    {/* Time + status */}
                    {(groupPosition === 'single' || groupPosition === 'last' || isAnnouncement) && (
                        <div className={cn(
                            "flex items-center gap-1 mt-1.5 text-[11px] text-slate-400 font-medium tracking-wide",
                            isMe ? "self-end mr-1" : "self-start ml-1"
                        )}>
                            {/* Status (Me only) */}
                            {!isSending && isMe && (
                                <div className="flex items-center gap-1">
                                    {message.isEncrypted && (
                                        <Lock size={10} className="text-emerald-500/70" />
                                    )}
                                    <AnimatePresence mode="wait">
                                        <motion.div
                                            key={(() => {
                                                const participants = singleChat?.chat?.participants || [];
                                                const otherParticipants = participants.filter((p: any) =>
                                                    (p.userId?._id?.toString() ?? p.userId?.toString()) !== currentUserId?.toString()
                                                );
                                                const isReadByAll = message && otherParticipants.length > 0 && otherParticipants.every((p: any) => {
                                                    const pId = p.userId?._id?.toString() ?? p.userId?.toString();
                                                    return message.readBy?.some((r: any) =>
                                                        (r.userId?._id?.toString() ?? r.userId?.toString()) === pId
                                                    );
                                                });
                                                
                                                const isBlocked = message && otherParticipants.length > 0 && otherParticipants.some((p: any) => {
                                                    const pId = p.userId?._id?.toString() ?? p.userId?.toString();
                                                    return message.deletedFor?.some((id: any) => id?.toString() === pId);
                                                });

                                                if (isBlocked) return "blocked";
                                                return isReadByAll ? "read" : "sent";
                                            })()}
                                            initial={{ opacity: 0, scale: 0.8 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            exit={{ opacity: 0, scale: 0.8 }}
                                            transition={{ duration: 0.2 }}
                                        >
                                            {(() => {
                                                const participants = singleChat?.chat?.participants || [];
                                                const otherParticipants = participants.filter((p: any) =>
                                                    (p.userId?._id?.toString() ?? p.userId?.toString()) !== currentUserId?.toString()
                                                );
                                                const isReadByAll = message && otherParticipants.length > 0 && otherParticipants.every((p: any) => {
                                                    const pId = p.userId?._id?.toString() ?? p.userId?.toString();
                                                    return message.readBy?.some((r: any) =>
                                                        (r.userId?._id?.toString() ?? r.userId?.toString()) === pId
                                                    );
                                                });
                                                
                                                const isBlocked = message && otherParticipants.length > 0 && otherParticipants.some((p: any) => {
                                                    const pId = p.userId?._id?.toString() ?? p.userId?.toString();
                                                    return message.deletedFor?.some((id: any) => id?.toString() === pId);
                                                });

                                                if (isBlocked) {
                                                    return <Check size={14} className="text-slate-400" />;
                                                }

                                                return isReadByAll ? (
                                                    <CheckCheck size={14} className="text-blue-500" />
                                                ) : (
                                                    <CheckCheck size={14} className="text-slate-400" />
                                                );
                                            })()}
                                        </motion.div>
                                    </AnimatePresence>
                                </div>
                            )}
                            <span>
                                {new Date(message.createdAt).toLocaleTimeString([], {
                                    hour: "numeric",
                                    minute: "2-digit",
                                })}
                            </span>
                            {isSending && isMe && (
                                <Clock size={10} className="text-amber-400 shrink-0 ml-1" />
                            )}
                        </div>
                    )}
                </div>
            </motion.div>

            {/* PDF Viewer Modal */}
            {activePdf && (
                <PDFViewerModal
                    url={activePdf.url}
                    fileName={activePdf.fileName}
                    downloadUrl={activePdf.downloadUrl}
                    onClose={() => setActivePdf(null)}
                />
            )}

            {/* Image & Media Lightbox */}
            {lightboxUrl && typeof document !== 'undefined' && createPortal(
                <AnimatePresence>
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className={cn(
                            "fixed inset-0 z-[9999] bg-black/95 backdrop-blur-md flex items-center justify-center select-none",
                            isWidget ? "cursor-default" : "cursor-zoom-out"
                        )}
                        onClick={() => { setLightboxUrl(null); setLightboxIndex(null); }}
                        tabIndex={-1}
                        onKeyDown={(e) => {
                            if (e.key === 'Escape') { setLightboxUrl(null); setLightboxIndex(null); }
                            if (e.key === 'ArrowRight' && lightboxIndex !== null && lightboxIndex < message.attachments.length - 1) {
                                const nextIdx = lightboxIndex + 1;
                                setLightboxIndex(nextIdx);
                                setLightboxUrl(message.attachments[nextIdx]);
                                setIsImageLoading(true);
                            }
                            if (e.key === 'ArrowLeft' && lightboxIndex !== null && lightboxIndex > 0) {
                                const prevIdx = lightboxIndex - 1;
                                setLightboxIndex(prevIdx);
                                setLightboxUrl(message.attachments[prevIdx]);
                                setIsImageLoading(true);
                            }
                        }}
                    >
                        {/* Gallery Controls (Arrows) */}
                        {message.attachments.length > 1 && lightboxIndex !== null && (
                            <>
                                {lightboxIndex > 0 && (
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            const prevIdx = lightboxIndex - 1;
                                            setLightboxIndex(prevIdx);
                                            setLightboxUrl(message.attachments[prevIdx]);
                                            setIsImageLoading(true);
                                        }}
                                        className="fixed left-6 top-1/2 -translate-y-1/2 p-4 bg-white/10 hover:bg-white/20 text-white rounded-full transition-all backdrop-blur-xl border border-white/10 cursor-pointer z-[10000] hidden sm:flex shadow-2xl hover:scale-110 active:scale-90"
                                    >
                                        <ChevronLeft size={32} strokeWidth={2.5} />
                                    </button>
                                )}
                                {lightboxIndex < message.attachments.length - 1 && (
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            const nextIdx = lightboxIndex + 1;
                                            setLightboxIndex(nextIdx);
                                            setLightboxUrl(message.attachments[nextIdx]);
                                            setIsImageLoading(true);
                                        }}
                                        className="fixed right-6 top-1/2 -translate-y-1/2 p-4 bg-white/10 hover:bg-white/20 text-white rounded-full transition-all backdrop-blur-xl border border-white/10 cursor-pointer z-[10000] hidden sm:flex shadow-2xl hover:scale-110 active:scale-90"
                                    >
                                        <ChevronRight size={32} strokeWidth={2.5} />
                                    </button>
                                )}
                            </>
                        )}

                        <div className="relative max-w-[95vw] max-h-[95vh] flex flex-col items-center" onClick={e => e.stopPropagation()}>
                            {/* Loading Spinner */}
                            {isImageLoading && (
                                <div className="absolute inset-0 flex items-center justify-center z-10">
                                    <Loader2 size={48} strokeWidth={2.5} className="animate-spin text-[#1EA1FF]" />
                                </div>
                            )}

                            {mediaUrlBuilder.getMediaType(lightboxUrl) === 'video' ? (
                                <MinimalLightboxVideo src={lightboxUrl} setIsImageLoading={setIsImageLoading} />
                            ) : (
                                <motion.img
                                    key={lightboxUrl}
                                    initial={{ opacity: 0, scale: 0.95, y: 10 }}
                                    animate={{ opacity: 1, scale: 1, y: 0 }}
                                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                                    src={lightboxUrl}
                                    alt="Full size preview"
                                    className={cn(
                                        "max-w-full max-h-[85vh] object-contain rounded-2xl shadow-[0_0_80px_rgba(0,0,0,0.5)] transition-opacity duration-300",
                                        isImageLoading ? "opacity-0" : "opacity-100"
                                    )}
                                    referrerPolicy="no-referrer"
                                    onLoad={() => setIsImageLoading(false)}
                                    onError={(e: any) => {
                                        setIsImageLoading(false);
                                        const img = e.currentTarget;
                                        const proxyUrl = `/api/download?url=${encodeURIComponent(lightboxUrl)}`;
                                        if (img.src !== proxyUrl && !img.src.includes('/api/download')) {
                                            img.src = proxyUrl;
                                        } else {
                                            toast.error("Failed to load image");
                                        }
                                    }}
                                />
                            )}

                            {/* Info & Bottom Actions */}
                            {mediaUrlBuilder.getMediaType(lightboxUrl) !== 'video' && (
                                <div className="flex items-center justify-between w-full mt-6 px-2">
                                    <div className="flex flex-col">
                                        <span className="text-white font-black text-[15px] tracking-tight">
                                            {message.attachments.length > 1 && lightboxIndex !== null
                                                ? `Item ${lightboxIndex + 1} of ${message.attachments.length}`
                                                : (lightboxUrl?.split('/').pop()?.split('?')[0] || 'Image Preview')}
                                        </span>
                                        <span className="text-white/50 text-[12px] font-bold">
                                            {new Date(message.createdAt).toLocaleDateString()} at {new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                downloadFile(lightboxUrl, lightboxUrl.split('/').pop()?.split('?')[0] || 'attachment.jpg');
                                            }}
                                            className="flex items-center gap-2 px-6 py-3 bg-white text-black hover:bg-[#1EA1FF] hover:text-white rounded-full font-black text-[13px] transition-all cursor-pointer shadow-xl active:scale-95 group/dl"
                                        >
                                            <Download size={18} strokeWidth={2.5} className="group-hover:translate-y-0.5 transition-transform" />
                                            <span>Download</span>
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Top Right Close */}
                        <button
                            onClick={() => { setLightboxUrl(null); setLightboxIndex(null); }}
                            className="fixed top-6 right-6 p-4 bg-white/10 hover:bg-[#F43F5E] text-white rounded-full transition-all backdrop-blur-md border border-white/20 cursor-pointer shadow-2xl hover:scale-110 active:scale-95 group"
                        >
                            <X size={24} strokeWidth={2.5} className="group-hover:rotate-90 transition-transform duration-300" />
                        </button>
                    </motion.div>
                </AnimatePresence>,
                document.body
            )}

            {/* Emoji Selector Popover for reactions */}
            <EmojiSelector
                isOpen={showEmojiSelector}
                onClose={() => setShowEmojiSelector(false)}
                onEmojiClick={handleEmojiClick}
                triggerRef={bubbleRef as any}
            />
        </>
    );
});

export default MessageItem;
