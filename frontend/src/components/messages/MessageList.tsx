"use client";

import React, { useRef, useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import { createPortal } from "react-dom";
import MessageItem from "./MessageItem";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { useChat } from "@/hooks/chat/useChat";
import { Loader2, Lock, MessageSquare, Mic, Phone, Video, Image, FileText, MapPin, Timer } from "lucide-react";
import TypingIndicator from "./TypingIndicator";

const formatMessageDate = (dateString: any) => {
    if (!dateString) return "";
    const messageDate = new Date(dateString);
    if (isNaN(messageDate.getTime())) return "";

    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (messageDate.toDateString() === today.toDateString()) {
        return "Today";
    } else if (messageDate.toDateString() === yesterday.toDateString()) {
        return "Yesterday";
    } else {
        return messageDate.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
    }
};

const EncryptionModal = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
    const modalContent = (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-99999 flex items-center justify-center p-4">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm"
                    />
                    <motion.div
                        initial={{ scale: 0.9, opacity: 0, y: 20 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.9, opacity: 0, y: 20 }}
                        className="relative w-full max-w-[420px] bg-white dark:bg-slate-900 rounded-[32px] overflow-hidden shadow-2xl p-8 flex flex-col items-center text-center font-outfit"
                    >
                        <div className="relative mb-8 h-24 w-full flex justify-center items-center scale-110">
                            <div className="relative">
                                <div className="absolute top-1/2 left-1/2 -translate-x-14 -translate-y-1/2 w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center -rotate-12 border-2 border-white dark:border-slate-900 shadow-sm transition-transform hover:scale-110">
                                    <div className="w-8 h-8 rounded-full border-4 border-slate-300 dark:border-slate-600 flex items-center justify-center opacity-70">
                                        <div className="w-1.5 h-1.5 bg-slate-300 dark:bg-slate-600 rounded-full" />
                                    </div>
                                </div>
                                <div className="relative z-10 w-20 h-24 bg-blue-50 dark:bg-blue-950/40 rounded-[24px_24px_40px_40px] border-4 border-blue-400/80 flex flex-col items-center pt-3 shadow-lg">
                                    <div className="w-10 h-10 rounded-full border-4 border-blue-500/80 -mt-8 flex items-center justify-center mb-4">
                                        <div className="w-2 h-2 rounded-full ring-2 ring-blue-500" />
                                    </div>
                                    <Lock size={36} className="text-blue-600 dark:text-blue-400" strokeWidth={2.5} />
                                </div>
                                <div className="absolute top-1/2 left-1/2 translate-x-1 translate-y-[-10px] w-14 h-14 bg-blue-500 rounded-full border-4 border-white dark:border-slate-900 shadow-lg flex items-center justify-center rotate-12 transition-transform hover:-rotate-12">
                                    <Timer size={24} className="text-white" />
                                </div>
                            </div>
                        </div>
                        <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-4">
                            Your chats and calls are private
                        </h2>
                        <p className="text-[14px] text-slate-500 dark:text-slate-400 leading-relaxed mb-8 px-2 tracking-tight">
                            End-to-end encryption keeps your personal messages and calls between you and the people you choose. No one outside of the chat, not even FreelanceHub, can read, listen to, or share them. This includes your:
                        </p>
                        <div className="w-full space-y-4 mb-10 text-left px-2">
                            {[
                                { icon: <div className="flex gap-1.5 items-center"><MessageSquare size={16} /><Mic size={16} /></div>, label: "Text and voice messages" },
                                { icon: <div className="flex gap-1.5 items-center"><Phone size={16} /><Video size={16} /></div>, label: "Audio and video calls" },
                                { icon: <div className="flex gap-1.5 items-center"><Image size={16} /><FileText size={16} /></div>, label: "Photos, videos and documents" },
                                { icon: <MapPin size={16} />, label: "Location sharing" },
                            ].map((item, idx) => (
                                <div key={idx} className="flex items-center gap-4 group cursor-default">
                                    <div className="shrink-0 text-slate-500 dark:text-slate-400 transition-colors group-hover:text-blue-500">
                                        {item.icon}
                                    </div>
                                    <span className="text-[14.5px] font-medium text-slate-700 dark:text-slate-300">
                                        {item.label}
                                    </span>
                                </div>
                            ))}
                        </div>
                        <div className="flex items-center justify-center w-full mt-auto">
                            <button
                                onClick={onClose}
                                className="bg-blue-600 hover:bg-blue-700 transition-all text-white font-bold px-12 py-2.5 rounded-full text-[14.5px] shadow-lg shadow-blue-500/20 active:scale-95"
                            >
                                OK
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );

    return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : null;
};

const DoodleReplaySVG = ({ 
    message, 
    containerRef,
    hiddenDoodles,
    setDoodleMenuData,
}: { 
    message: any; 
    containerRef: React.RefObject<HTMLDivElement | null>;
    hiddenDoodles?: Set<string>;
    setDoodleMenuData?: (data: { message: any; x: number; y: number } | null) => void;
}) => {
    const [containerWidth, setContainerWidth] = useState(0);
    const lastTapRef = useRef<number>(0);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const updateWidth = () => {
            setContainerWidth(container.clientWidth);
        };

        updateWidth();

        const observer = new ResizeObserver(updateWidth);
        observer.observe(container);
        window.addEventListener("resize", updateWidth);

        return () => {
            observer.disconnect();
            window.removeEventListener("resize", updateWidth);
        };
    }, [containerRef]);

    if (hiddenDoodles?.has(message._id)) return null;

    const strokes = message.strokes;
    if (!Array.isArray(strokes) || strokes.length === 0) return null;

    // The canvas dimensions at draw-time
    const storedWidth = message.canvasWidth || containerWidth || 1;
    const storedHeight = message.canvasHeight || 1;
    // The scroll position at draw-time (how far the user had scrolled)
    const scrollOffset = message.doodleScrollOffset || 0;

    // Scale strokes from the recorded canvas size to the current container width.
    // Height scale matches width scale to keep proportions (strokes were drawn
    // over the full scrollHeight at a 1:1 pixel ratio, so we only need to
    // account for horizontal resize).
    const displayWidth = containerWidth || storedWidth;
    const scaleX = displayWidth / storedWidth;
    const scaleY = scaleX; // maintain aspect ratio for stroke positions

    const svgHeight = storedHeight * scaleY;

    const handlePointerDown = (e: React.PointerEvent) => {
        const now = Date.now();
        if (now - lastTapRef.current < 300) {
            e.preventDefault();
            e.stopPropagation();
            setDoodleMenuData?.({ message, x: e.clientX, y: e.clientY });
        }
        lastTapRef.current = now;
    };

    const handleContextMenu = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setDoodleMenuData?.({ message, x: e.clientX, y: e.clientY });
    };

    return (
        <svg
            className="absolute pointer-events-none select-none"
            style={{
                left: 0,
                top: 0,
                width: '100%',
                height: '100%',
                mixBlendMode: 'multiply',
                opacity: 0.95,
                zIndex: 2,
                background: 'transparent',
            }}
            viewBox={`0 0 ${storedWidth} ${storedHeight}`}
            preserveAspectRatio="none"
        >
            {(() => {
                console.info("Rendering DoodleReplaySVG:", {
                    messageId: message._id,
                    storedWidth,
                    storedHeight,
                    displayWidth,
                    svgHeight,
                    scaleX,
                    scaleY,
                    strokesCount: strokes.length
                });
                return null;
            })()}
            {strokes.map((stroke: any, idx: number) => {
                if (!stroke.points || stroke.points.length === 0) return null;

                const points = stroke.points;
                let pathData = "";

                if (points.length === 1) {
                    const p = points[0];
                    pathData = `M ${p.x} ${p.y} L ${p.x + 0.1} ${p.y}`;
                } else if (points.length === 2) {
                    pathData = `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y}`;
                } else {
                    pathData = `M ${points[0].x} ${points[0].y}`;
                    let i;
                    for (i = 1; i < points.length - 2; i++) {
                        const xc = (points[i].x + points[i + 1].x) / 2;
                        const yc = (points[i].y + points[i + 1].y) / 2;
                        pathData += ` Q ${points[i].x} ${points[i].y}, ${xc} ${yc}`;
                    }
                    if (points[i]) {
                        pathData += ` Q ${points[i].x} ${points[i].y}, ${points[i + 1].x} ${points[i + 1].y}`;
                    }
                }

                const strokeColor = stroke.tool === "eraser" ? "#FFFFFF" : (stroke.color || "#000000");
                // stroke width in viewBox units — SVG scales it via preserveAspectRatio
                const strokeWidth = stroke.brushSize || stroke.width || 4;

                return (
                    <path
                        key={idx}
                        d={pathData}
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth={strokeWidth}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        style={{
                            pointerEvents: stroke.tool === "eraser" ? "none" : "stroke",
                            cursor: "pointer",
                        }}
                        onPointerDown={handlePointerDown}
                        onContextMenu={handleContextMenu}
                    />
                );
            })}
        </svg>
    );
};

export interface MessageListProps {
    messages: any[];
    isWidget?: boolean;
    onViewStory?: (group: any) => void;
    selectionMode?: boolean;
    selectedMessages?: Set<string>;
    onToggleSelect?: (id: string) => void;
    chatCreatedAt?: string;
    isAnnouncement?: boolean;
    onReply?: (message: any) => void;
    // Infinite scroll props
    hasMore?: boolean;
    isFetchingOlder?: boolean;
    onFetchOlder?: () => void;
    scrollContainerRef?: React.RefObject<HTMLDivElement | null>;
    isE2EE?: boolean;
    onDoodleExpand?: (data: { canvasId: string; messageId: string; scrollOffset?: number }) => void;
    hiddenDoodles?: Set<string>;
    setDoodleMenuData?: (data: { message: any; x: number; y: number } | null) => void;
    currentUserId?: string;
    onEnableSelectionMode?: () => void;
    onAskMetaAI?: (message: any) => void;
    onForwardDirectly?: (messageId: string) => void;
}

export default function MessageList({
    messages = [],
    isWidget = false,
    onViewStory,
    selectionMode = false,
    selectedMessages = new Set(),
    onToggleSelect,
    chatCreatedAt,
    isAnnouncement = false,
    onReply,
    hasMore = false,
    isFetchingOlder = false,
    onFetchOlder,
    scrollContainerRef,
    isE2EE = false,
    onDoodleExpand,
    hiddenDoodles = new Set(),
    setDoodleMenuData,
    currentUserId: propCurrentUserId,
    onEnableSelectionMode,
    onAskMetaAI,
    onForwardDirectly,
}: MessageListProps) {
    const { data: session } = useSession();
    const currentUserId = propCurrentUserId || (session?.user as any)?.id || (session?.user as any)?._id;
    const [showEncryptionModal, setShowEncryptionModal] = useState(false);
    const bottomRef = useRef<HTMLDivElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const isFirstRender = useRef(true);
    const topSentinelRef = useRef<HTMLDivElement>(null);
    // Track previous scroll height for position stabilization
    const prevScrollHeightRef = useRef<number>(0);

    const { singleChat } = useChat();
    const filteredMessages = (messages || []).filter(msg => !!msg);

    const scrollToBottom = useCallback((behavior: "auto" | "smooth" = "smooth") => {
        const container = scrollContainerRef?.current;
        if (!container) return;

        // Use requestAnimationFrame to ensure the DOM has updated
        requestAnimationFrame(() => {
            container.scrollTo({
                top: container.scrollHeight,
                behavior
            });
        });
    }, [scrollContainerRef]);

    // ── Scroll-to-bottom on initial load or new own message ────────────────
    useEffect(() => {
        if (isFirstRender.current) {
            scrollToBottom("auto");
            isFirstRender.current = false;
        } else {
            const lastMessage = messages[messages.length - 1];
            if (!lastMessage) return;

            const senderId = typeof lastMessage.senderId === 'object'
                ? (lastMessage.senderId._id || lastMessage.senderId.id)
                : lastMessage.senderId;

            const isMe = senderId === "me" || senderId === currentUserId;
            const isDoodle = lastMessage.type === 'doodle' || 
                             !!lastMessage.doodleUrl || 
                             (Array.isArray(lastMessage.attachments) && lastMessage.attachments.some((att: any) => {
                                 const attUrl = typeof att === 'object' ? att.url : att;
                                 const attName = typeof att === 'object' ? att.fileName : '';
                                 return (typeof attUrl === 'string' && attUrl.toLowerCase().includes('doodle')) || 
                                        (typeof attName === 'string' && attName.toLowerCase().includes('doodle'));
                             }));

            const container = scrollContainerRef?.current;
            if (container) {
                const distanceFromBottom = container.scrollHeight - container.scrollTop - container.clientHeight;

                // CRITICAL: Only auto-scroll if message count changed (New Message) 
                // OR we're already very close to the bottom.
                // This prevents 'jumping' when giving a reaction to an old message.
                if (distanceFromBottom < 150 || isMe) {
                    scrollToBottom("smooth");
                }
            }
        }
    }, [messages.length, currentUserId, scrollToBottom]); // We strictly watch length, not the messages array content itself

    // ── Robust ResizeObserver to handle images/doodles loading ─────────────
    useEffect(() => {
        const container = scrollContainerRef?.current;
        if (!container) return;

        let lastScrollHeight = container.scrollHeight;
        let lastScrollTop = container.scrollTop;

        const handleScroll = () => {
            lastScrollTop = container.scrollTop;
        };
        container.addEventListener('scroll', handleScroll, { passive: true });

        const resizeObserver = new ResizeObserver(() => {
            const previousDistanceFromBottom = lastScrollHeight - lastScrollTop - container.clientHeight;
            
            // Only auto-scroll to bottom if the user was truly at the very bottom (within 50px) BEFORE the resize
            // This prevents the chat from bouncing/hijacking scroll when a context menu opens or images load
            if (previousDistanceFromBottom < 50) {
                container.scrollTo({
                    top: container.scrollHeight,
                    behavior: "auto"
                });
                lastScrollTop = container.scrollHeight - container.clientHeight;
            }
            lastScrollHeight = container.scrollHeight;
        });

        // Hard fallback for explicit media load events
        const handleMediaLoaded = (e: any) => {
            const isMe = e.detail?.isMe;
            
            requestAnimationFrame(() => {
                const currentDist = container.scrollHeight - container.scrollTop - container.clientHeight;
                
                if (isMe || currentDist < 2000) {
                    // Force scrollTop directly to avoid scrollTo behavior conflicts
                    const snapDown = () => {
                        if (container) {
                            container.scrollTop = container.scrollHeight;
                        }
                    };
                    
                    // We call it immediately, and then poll a few times over the next 400ms 
                    // to completely overpower and cancel any ongoing native smooth-scroll animations
                    // that might be fighting the layout shift.
                    snapDown();
                    setTimeout(snapDown, 50);
                    setTimeout(snapDown, 150);
                    setTimeout(snapDown, 300);
                    setTimeout(snapDown, 450);

                    lastScrollTop = container.scrollHeight - container.clientHeight;
                    lastScrollHeight = container.scrollHeight;
                }
            });
        };

        window.addEventListener('chat:media-loaded', handleMediaLoaded);

        // Observe the scroll container's main inner child (which includes both message list and doodle background overlay)
        const listContent = container.firstElementChild;
        if (listContent) {
            resizeObserver.observe(listContent);
        }

        return () => {
            window.removeEventListener('chat:media-loaded', handleMediaLoaded);
            container.removeEventListener('scroll', handleScroll);
            resizeObserver.disconnect();
        };
    }, [scrollContainerRef]);

    // Reset first-render flag when switching chats (list empties)
    useEffect(() => {
        if (messages?.length === 0) isFirstRender.current = true;
    }, [messages?.length]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Scroll position stabilization after older messages load ────────────
    // Capture scroll height BEFORE messages are prepended
    const captureScrollHeight = useCallback(() => {
        const container = scrollContainerRef?.current;
        if (container) {
            prevScrollHeightRef.current = container.scrollHeight;
        }
    }, [scrollContainerRef]);

    // After messages list changes (older messages prepended), restore scroll position
    useEffect(() => {
        const container = scrollContainerRef?.current;
        if (!container || !isFetchingOlder) return;

        // After render, adjust scrollTop so user stays at same visual position
        requestAnimationFrame(() => {
            const newScrollHeight = container.scrollHeight;
            const delta = newScrollHeight - prevScrollHeightRef.current;
            if (delta > 0) {
                container.scrollTop = container.scrollTop + delta;
            }
        });
    }, [filteredMessages.length]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── IntersectionObserver: trigger fetch when sentinel enters view ───────
    useEffect(() => {
        if (!topSentinelRef.current || !onFetchOlder || !hasMore) return;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting && !isFetchingOlder) {
                    captureScrollHeight();
                    onFetchOlder();
                }
            },
            {
                root: scrollContainerRef?.current || null,
                threshold: 0.1,
                rootMargin: "200px 0px 0px 0px", // trigger 200px before sentinel
            }
        );

        observer.observe(topSentinelRef.current);
        return () => observer.disconnect();
    }, [hasMore, isFetchingOlder, onFetchOlder, captureScrollHeight]); // eslint-disable-line react-hooks/exhaustive-deps

    const firstDateStr = filteredMessages.length > 0
        ? formatMessageDate(filteredMessages[0].createdAt)
        : (chatCreatedAt ? formatMessageDate(chatCreatedAt) : "Today");

    return (
        <div 
            ref={containerRef}
            className={cn(
                "flex flex-col flex-1 space-y-1 w-full max-w-full relative justify-end",
                messages.length === 0 && "justify-center"
            )}
        >
            {/* Top sentinel — triggers loading older messages */}
            <div ref={topSentinelRef} className="h-1 shrink-0" />

            {/* Older messages loading indicator */}
            <AnimatePresence>
                {isFetchingOlder && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="flex justify-center py-3"
                    >
                        <div className="flex items-center gap-2 bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm px-4 py-2 rounded-full shadow-sm border border-slate-200/50 dark:border-slate-700/50">
                            <Loader2 size={14} className="animate-spin text-blue-500" />
                            <span className="text-[12px] font-medium text-slate-500 dark:text-slate-400">
                                Loading older messages...
                            </span>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* "No more messages" badge / Start of Chat Date */}
            {!hasMore && (
                <div className="flex justify-center mb-4 mt-2 shrink-0">
                    <span className="bg-slate-100 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 text-[11.5px] font-medium px-4 py-1.5 rounded-[12px] tracking-wide">
                        {firstDateStr}
                    </span>
                </div>
            )}

            {/* End-to-end encryption notice */}
            {isE2EE && (
                <div className={cn("flex justify-center shrink-0 mb-6", isWidget ? "px-2" : "px-3 md:px-6")}>
                    <div className={cn(
                        "bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/40 dark:border-emerald-950/40 flex items-start shadow-[0_2px_15px_-3px_rgba(16,185,129,0.07)]",
                        isWidget ? "max-w-[280px] rounded-xl p-2 gap-1.5" : "max-w-[460px] rounded-2xl p-3 gap-2.5"
                    )}>
                        <Lock size={isWidget ? 11 : 13} className="text-emerald-600/80 dark:text-emerald-500/60 mt-0.5 shrink-0" />
                        <p className={cn(
                            "leading-relaxed text-emerald-900/70 dark:text-emerald-200/60 font-medium text-center",
                            isWidget ? "text-[11px]" : "text-[12.5px]"
                        )}>
                            {isWidget ? (
                                <>
                                    Messages and calls are end-to-end encrypted. <span onClick={() => setShowEncryptionModal(true)} className="text-blue-600 dark:text-blue-400 hover:underline cursor-pointer">Learn more</span>
                                </>
                            ) : (
                                <>
                                    Messages and calls are end-to-end encrypted. Only people in this chat can read, listen to, or share them. <span onClick={() => setShowEncryptionModal(true)} className="text-blue-600 dark:text-blue-400 hover:underline cursor-pointer">Click to learn more</span>
                                </>
                            )}
                        </p>
                    </div>
                </div>
            )}

            <EncryptionModal
                isOpen={showEncryptionModal}
                onClose={() => setShowEncryptionModal(false)}
            />

            {filteredMessages.map((message, index) => {
                const currentDate = formatMessageDate(message.createdAt);
                const previousDate = index > 0 ? formatMessageDate(filteredMessages[index - 1].createdAt) : null;
                const showDateDivider = index > 0 && currentDate !== previousDate;

                // Grouping logic: same sender within 5 minutes, same day
                const getGroupingData = () => {
                    const isGroupable = (msg: any) => {
                        if (!msg) return false;
                        return msg.type !== 'system' && msg.type !== 'call_log';
                    };

                    if (!isGroupable(message)) {
                        return { position: 'single' as const, isLastOfGroup: true };
                    }

                    const currentSender = typeof message.senderId === 'object'
                        ? (message.senderId._id || message.senderId.id)?.toString()
                        : message.senderId?.toString();

                    const prevMsg = index > 0 ? filteredMessages[index - 1] : null;
                    const prevSender = prevMsg
                        ? (typeof prevMsg.senderId === 'object'
                            ? (prevMsg.senderId._id || prevMsg.senderId.id)?.toString()
                            : prevMsg.senderId?.toString())
                        : null;
                    const prevTime = prevMsg ? new Date(prevMsg.createdAt).getTime() : 0;
                    const currTime = new Date(message.createdAt).getTime();

                    const nextMsg = index < filteredMessages.length - 1 ? filteredMessages[index + 1] : null;
                    const nextSender = nextMsg
                        ? (typeof nextMsg.senderId === 'object'
                            ? (nextMsg.senderId._id || nextMsg.senderId.id)?.toString()
                            : nextMsg.senderId?.toString())
                        : null;
                    const nextTime = nextMsg ? new Date(nextMsg.createdAt).getTime() : 0;

                    // Break group if there's a date divider between prev and current, or if prev is not groupable
                    const prevInGroup = isGroupable(prevMsg)
                        && prevSender === currentSender
                        && (currTime - prevTime) < 300000   // 5 minutes
                        && !showDateDivider;

                    // Break group if there's a date divider between current and next, or if next is not groupable
                    const nextDateBreak = nextMsg ? formatMessageDate(nextMsg.createdAt) !== formatMessageDate(message.createdAt) : false;
                    const nextInGroup = isGroupable(nextMsg)
                        && nextSender === currentSender
                        && (nextTime - currTime) < 300000   // 5 minutes
                        && !nextDateBreak;

                    let position: 'single' | 'first' | 'middle' | 'last' = 'single';
                    if (prevInGroup && nextInGroup) position = 'middle';
                    else if (prevInGroup && !nextInGroup) position = 'last';
                    else if (!prevInGroup && nextInGroup) position = 'first';

                    return { position, isLastOfGroup: !nextInGroup };
                };

                const { position, isLastOfGroup } = getGroupingData();



                return (
                    <React.Fragment key={message._id || index}>
                        {showDateDivider && (
                            <div className="flex justify-center my-4">
                                <span className="bg-slate-100 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 text-[11.5px] font-medium px-3 py-1 rounded-[12px] tracking-wide">
                                    {currentDate}
                                </span>
                            </div>
                        )}
                        <MessageItem
                            message={message}
                            isWidget={isWidget}
                            onViewStory={onViewStory}
                            selectionMode={selectionMode}
                            isSelected={selectedMessages.has(message._id)}
                            onToggleSelect={() => onToggleSelect?.(message._id)}
                            isAnnouncement={isAnnouncement}
                            onReply={onReply}
                            groupPosition={position}
                            isLastOfGroup={isLastOfGroup}
                            onDoodleExpand={onDoodleExpand}
                            onEnableSelectionMode={onEnableSelectionMode}
                            onAskMetaAI={onAskMetaAI}
                            onForwardDirectly={onForwardDirectly}
                        />
                    </React.Fragment>
                );
            })}
            {singleChat?.chat?._id && (
                <TypingIndicator
                    chatId={singleChat.chat._id}
                    isGroup={singleChat.chat.type === 'group' || (singleChat.chat.participants?.length || 0) > 2}
                />
            )}



            <div ref={bottomRef} className="h-1 shrink-0" />
        </div>
    );
}
