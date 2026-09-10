"use client";

import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { createPortal } from "react-dom";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useChat } from "@/hooks/chat/useChat";
import { useChatMessages } from "@/hooks/chat/useChatMessages";
import MessageList from "@/components/messages/MessageList";
import MessageInput from "@/components/messages/MessageInput";
import { useChatSocket } from "@/context/ChatSocketContext";
import { useSession } from "next-auth/react";
import GroupAvatarCollage from "@/components/messages/GroupAvatarCollage";
import Link from "next/link";
import {
    MoreVertical,
    Search,
    Contact,
    CheckCircle,
    ArrowRight,
    BellOff,
    Hourglass,
    X,
    Star,
    Trash,
    Loader2,
    ChevronLeft,
    ChevronDown,
    Maximize2,
    BookmarkPlus,
    XSquare,
    Flag,
    UserX,
    Eraser,
    Forward,
    Check,
    Megaphone,
    Users,
    UserPlus,
    Info,
    Heart,
    MinusCircle,
    LogOut,
    Shield,
    MonitorUp,
    Calendar,
    Plus,
    Code,
    Settings,
    ChevronRight,
    Pin
} from "lucide-react";

import { motion, AnimatePresence } from "framer-motion";
import dynamic from 'next/dynamic';

const PDFViewerModal = dynamic(() => import('./PDFViewerModal'), { ssr: false });
const DoodleOverlayCanvas = dynamic(() => import('./DoodleOverlayCanvas'), { ssr: false });

import { toast } from "sonner";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

import ContactInfoPanel from "@/components/messages/ContactInfoPanel";
import CreateGroupPanel from "@/components/messages/CreateGroupPanel";
import ScheduleMeetingModal from "@/components/messages/ScheduleMeetingModal";
import { useCommunity } from "@/hooks/chat/useCommunity";
import { useE2EE } from "@/providers/e2ee/E2EEProvider";
import { uploadFile, uploadChatAttachment } from "@/lib/upload-utils";
import apiClient from "@/lib/api-client";

interface ChatWindowProps {
    chatId: string;
    isWidget?: boolean;
    onBack?: () => void;
    onClose?: () => void;
    onExpand?: () => void;
    useModalForInfo?: boolean;
}

// ─── Shimmer skeleton ──────────────────────────────────────────────────────────
export const ChatWindowSkeleton = ({ isAnnouncement = false }: { isAnnouncement?: boolean }) => (
    <div className="flex flex-col h-full bg-white dark:bg-[#0c0c0c]">
        {/* Header Skeleton */}
        <div className="h-16 md:h-20 shrink-0 flex items-center justify-between bg-white dark:bg-[#0c0c0c] border-b border-slate-200/50 dark:border-slate-800/50 px-3 md:px-6">
            <div className="flex items-center gap-3">
                <div className="w-[42px] h-[42px] rounded-[14px] animate-shimmer bg-slate-200 dark:animate-shimmer-dark dark:bg-white/5 shrink-0" />
                <div className="space-y-1.5">
                    <div className="h-3.5 animate-shimmer bg-slate-200 dark:animate-shimmer-dark dark:bg-white/5 rounded w-28" />
                    <div className="h-2.5 animate-shimmer bg-slate-200 dark:animate-shimmer-dark dark:bg-white/5 rounded w-16" />
                </div>
            </div>
        </div>

        {/* Shimmering Message Bubbles */}
        <div suppressHydrationWarning className="flex-1 space-y-5 p-4 md:p-6 overflow-y-auto bg-slate-50/50 dark:bg-slate-900/5">
            {[...Array(5)].map((_, idx) => {
                const isEven = idx % 2 === 0;
                return (
                    <div key={idx} className={`flex gap-3 max-w-[75%] ${isEven ? "mr-auto" : "ml-auto flex-row-reverse"}`}>
                        {isEven && <div className="w-8 h-8 rounded-full animate-shimmer bg-slate-200 dark:animate-shimmer-dark dark:bg-white/5 shrink-0" />}
                        <div className="space-y-1.5 flex flex-col">
                            <div className={`h-10 rounded-2xl animate-shimmer bg-slate-200 dark:animate-shimmer-dark dark:bg-white/5 ${
                                isEven ? "rounded-tl-none w-48 md:w-64" : "rounded-tr-none w-36 md:w-48"
                            }`} />
                            <div className={`h-2.5 rounded animate-shimmer bg-slate-200/60 dark:animate-shimmer-dark dark:bg-white/5 w-12 ${isEven ? "mr-auto" : "ml-auto"}`} />
                        </div>
                    </div>
                );
            })}
        </div>

        {/* Footer Skeleton */}
        <div className="border-t border-slate-200/50 dark:border-slate-800/50 bg-white dark:bg-[#0c0c0c] p-4 flex items-center gap-3 shrink-0">
            <div className="flex gap-2 shrink-0">
                <div className="w-8 h-8 rounded-full animate-shimmer bg-slate-200 dark:animate-shimmer-dark dark:bg-white/5" />
                <div className="w-8 h-8 rounded-full animate-shimmer bg-slate-200 dark:animate-shimmer-dark dark:bg-white/5" />
            </div>
            <div className="flex-1 h-10 rounded-full animate-shimmer bg-slate-200 dark:animate-shimmer-dark dark:bg-white/5" />
            <div className="flex gap-2 shrink-0">
                <div className="w-8 h-8 rounded-full animate-shimmer bg-slate-200 dark:animate-shimmer-dark dark:bg-white/5" />
            </div>
        </div>
    </div>
);

// ─── Main ChatWindow ───────────────────────────────────────────────────────────
export default function ChatWindow({
    chatId,
    isWidget,
    onBack,
    onClose,
    onExpand,
    useModalForInfo
}: ChatWindowProps) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const {
        chats,
        singleChat,
        fetchSingleChat,
        isSingleChatLoading,
        sendMessage,
        markChatAsRead,
        starMessages,
        deleteMessages,
        muteChat,
        unmuteChat,
        updateDisappearingMessages,
        acceptInvite,
        rejectInvite,
        clearChat,
        blockUser,
        unblockUser,
        reportEntity,
        blockedUsers,
        togglePin,
        unpinMessage,
    } = useChat();
    const { socket, isConnected, sendSocketMessage, isUserOnline, getPresence, joinConversation, leaveConversation } = useChatSocket();
    const { data: session } = useSession();
    const currentUserId = session?.user ? ((session.user as any).id || (session.user as any)._id || (session.user as any).userId) : null;
    const { communities } = useCommunity();
    const { encryptMessageForChat, isInitialized: isE2EEInitialized } = useE2EE();

    // Move isGroup and meeting variables here to avoid Rule of Hooks violation
    const chatType = (singleChat?.chat as any)?.type as string;
    const isGroup = (singleChat?.chat as any)?.isGroup || chatType === "group" || chatType === "community_group" || chatType === "announcement";
    const initialMeetingParticipants = useMemo(() => {
        if (!singleChat || !singleChat.chat) return [];
        return (singleChat.chat.participants || [])
            .filter((p: any) => {
                const id = p.userId?._id || p.userId?.id || p.userId;
                return id?.toString() !== currentUserId?.toString();
            })
            .map((p: any) => {
                const u = p.userId;
                return {
                    _id: u?._id || u?.id || u,
                    firstName: u?.firstName,
                    lastName: u?.lastName,
                    name: u?.name,
                    email: u?.email,
                    avatar: u?.avatar
                };
            }).filter(u => u._id);
    }, [singleChat, currentUserId]);

    const participants = useMemo(() => {
        if (!singleChat?.chat?.participants) return [];
        const raw = singleChat.chat.participants || [];
        return Array.from(
            new Map(
                raw.map((p: any) => {
                    const id = typeof p.userId === "object" ? p.userId?._id || p.userId?.id : p.userId;
                    // Use a stable fallback if ID is missing
                    return [id?.toString() || `participant-${p.role || 'user'}`, p];
                })
            ).values()
        );
    }, [singleChat?.chat?.participants]);

    const initialMeetingTitle = isGroup ? (singleChat?.chat as any)?.name || "" : "";
    const hasJoinedRef = useRef(false);
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const [storyViewerOpen, setStoryViewerOpen] = useState(false);
    const [viewerGroups, setViewerGroups] = useState<any[]>([]);
    const [showMenuOptions, setShowMenuOptions] = useState(false);
    const headerMenuRef = useRef<HTMLDivElement>(null);
    const [showClearChatModal, setShowClearChatModal] = useState(false);

    useEffect(() => {
        if (!showMenuOptions) return;
        const handleClickOutside = (event: MouseEvent | TouchEvent) => {
            if (headerMenuRef.current && !headerMenuRef.current.contains(event.target as Node)) {
                setShowMenuOptions(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside, true);
        document.addEventListener('touchstart', handleClickOutside, true);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside, true);
            document.removeEventListener('touchstart', handleClickOutside, true);
        };
    }, [showMenuOptions]);
    const [selectionMode, setSelectionMode] = useState(false);
    const [selectedMessages, setSelectedMessages] = useState<Set<string>>(new Set());
    const [showMuteModal, setShowMuteModal] = useState(false);
    const [showAddMemberModal, setShowAddMemberModal] = useState(false);
    const [showExitCommunityModal, setShowExitCommunityModal] = useState(false);
    const [addMemberQuery, setAddMemberQuery] = useState('');
    const [addMemberResults, setAddMemberResults] = useState<any[]>([]);
    const [isSearchingMembers, setIsSearchingMembers] = useState(false);
    const [showDisappearingModal, setShowDisappearingModal] = useState(false);
    const [showForwardModal, setShowForwardModal] = useState(false);
    const [showScheduleMeeting, setShowScheduleMeeting] = useState(false);
    const [showSelectionMenu, setShowSelectionMenu] = useState(false);
    const [forwardTargets, setForwardTargets] = useState<string[]>([]);
    const [isForwarding, setIsForwarding] = useState(false);

    const [replyingTo, setReplyingTo] = useState<any>(null);

    const [isInfoModalOpen, setIsInfoModalOpen] = useState(false);
    const [showReportModal, setShowReportModal] = useState(false);
    const [showBlockModal, setShowBlockModal] = useState(false);
    const [reportReason, setReportReason] = useState("");
    const [reportDescription, setReportDescription] = useState("");
    const [isSubmittingReport, setIsSubmittingReport] = useState(false);
    const [isSubmittingBlock, setIsSubmittingBlock] = useState(false);
    const [isCreateGroupModalOpen, setIsCreateGroupModalOpen] = useState(false);
    const [hiddenDoodles, setHiddenDoodles] = useState<Set<string>>(new Set());
    const [showPinnedList, setShowPinnedList] = useState(false);
    const [activePinnedIndex, setActivePinnedIndex] = useState<number | null>(null);
    const [doodleMenuData, setDoodleMenuData] = useState<{ message: any; x: number; y: number } | null>(null);
    const lastTapRef = useRef<number>(0);
    const [activeDoodle, setActiveDoodle] = useState<{ canvasId: string; messageId: string; isNew?: boolean; scrollOffset?: number } | null>(null);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
        return () => setMounted(false);
    }, []);

    // ── Lock global scroll so the body scrollbar never appears below the input bar ──
    useEffect(() => {
        if (isWidget) return;

        const html = document.documentElement;
        const body = document.body;
        const prevHtmlOverflow = html.style.overflow;
        const prevBodyOverflow = body.style.overflow;
        html.style.setProperty('overflow', 'hidden', 'important');
        body.style.setProperty('overflow', 'hidden', 'important');
        return () => {
            html.style.overflow = prevHtmlOverflow;
            body.style.overflow = prevBodyOverflow;
        };
    }, []);

    // ── Cursor-based infinite scroll for messages ─────────────────────────────
    const {
        messages: pagedMessages,
        isLoading: isMessagesLoading,
        isFetchingOlder,
        hasMore: hasMoreMessages,
        fetchOlderMessages,
        appendMessage: appendPagedMessage,
        updateMessage: updatePagedMessage,
        removeMessage: removePagedMessage,
    } = useChatMessages(chatId);



    const scrollToBottom = (behavior: "auto" | "smooth" = "smooth") => {
        if (scrollContainerRef.current) {
            scrollContainerRef.current.scrollTo({
                top: scrollContainerRef.current.scrollHeight,
                behavior
            });
        }
    };

    // ── Load conversation metadata when chatId changes ────────────────────────
    useEffect(() => {
        if (chatId) {
            fetchSingleChat(chatId); // loads conversation metadata only
            markChatAsRead(chatId);
        }
    }, [chatId, fetchSingleChat, markChatAsRead]);

    // ── Join / leave Socket.IO room ────────────────────────────────────────────
    useEffect(() => {
        if (!chatId || !isConnected) return;

        joinConversation(chatId);
        hasJoinedRef.current = true;

        return () => {
            if (hasJoinedRef.current) {
                leaveConversation(chatId);
                hasJoinedRef.current = false;
            }
        };
    }, [chatId, isConnected, joinConversation, leaveConversation]);

    // ── Selection Logic ───────────────────────────────────────────────────────
    const toggleMessageSelection = (msgId: string) => {
        setSelectedMessages(prev => {
            const next = new Set(prev);
            if (next.has(msgId)) next.delete(msgId);
            else next.add(msgId);
            return next;
        });
    };

    const cancelSelection = () => {
        setSelectionMode(false);
        setSelectedMessages(new Set());
    };

    const handleStarSelected = async () => {
        const ids = Array.from(selectedMessages);
        await starMessages(ids);
        cancelSelection();
    };

    const handleDeleteSelected = async () => {
        const ids = Array.from(selectedMessages);
        await deleteMessages(ids);
        cancelSelection();
    };

    const handleForwardSelected = () => {
        setShowForwardModal(true);
    };

    const handleForwardDirectly = (messageId: string) => {
        setSelectionMode(false);
        setSelectedMessages(new Set([messageId]));
        setShowForwardModal(true);
    };

    const confirmForward = async () => {
        if (forwardTargets.length === 0) return;
        setIsForwarding(true);
        const ids = Array.from(selectedMessages);

        try {
            // Forward logic: for each target, send all selected messages
            const messagesToForward = pagedMessages.filter(m => ids.includes(m._id)) || [];

            for (const targetId of forwardTargets) {
                const targetChat = chats.find(c => c._id === targetId);
                const isTargetDirect = targetChat?.type === 'direct';
                let targetRecipientId: string | null = null;
                if (isTargetDirect && targetChat) {
                    const otherP = targetChat.participants.find(p => {
                        const pId = typeof p.userId === 'object' ? p.userId?._id : p.userId;
                        return pId?.toString() !== currentUserId?.toString();
                    });
                    if (otherP) {
                        const uid = typeof otherP.userId === 'object' ? otherP.userId?._id : otherP.userId;
                        targetRecipientId = uid?.toString() || null;
                    }
                }

                for (const msg of messagesToForward) {
                    let encryptionData: any = null;
                    if (isE2EEInitialized) {
                        try {
                            const enc = await encryptMessageForChat(targetId, msg.content || "", targetRecipientId || undefined);
                            if (enc && enc.isEncrypted) {
                                encryptionData = {
                                    content: enc.ciphertext,
                                    initializationVector: enc.iv,
                                    encryptionKeyId: (enc as any).encryptionKeyId,
                                    isEncrypted: true
                                };
                            }
                        } catch (e) {
                            console.error("Encryption failed for forward", e);
                        }
                    }

                    await sendMessage({
                        conversationId: targetId,
                        content: encryptionData ? encryptionData.content : msg.content,
                        plaintext: msg.content,
                        attachments: msg.attachments,
                        isEncrypted: encryptionData?.isEncrypted,
                        initializationVector: encryptionData?.initializationVector,
                        encryptionKeyId: encryptionData?.encryptionKeyId,
                        isForwarded: true,
                        type: msg.type || 'text',
                        doodleUrl: msg.doodleUrl,
                        canvasWidth: msg.canvasWidth,
                        canvasHeight: msg.canvasHeight,
                        doodleScrollOffset: msg.doodleScrollOffset,
                        postId: msg.postId,
                        courseId: msg.courseId,
                        jobId: msg.jobId,
                        gigId: msg.gigId,
                        strokes: msg.strokes
                    } as any);
                }
            }

            toast.success(`Forwarded to ${forwardTargets.length} chats`);
            setShowForwardModal(false);
            cancelSelection();
        } catch (error) {
            toast.error("Failed to forward messages");
        } finally {
            setIsForwarding(false);
            setForwardTargets([]);
        }
    };

    // ── Send message via Socket.IO ─────────────────────────────────────────────
    const handleSendMessage = async (
        content: string,
        attachments: any[] = [],
        replyTo?: string,
        type: string = 'text',
        doodleUrl?: string,
        canvasWidth?: number,
        canvasHeight?: number,
        doodleScrollOffset?: number,
        file?: File,
        strokes?: any[]
    ) => {
        if (!content.trim() && attachments.length === 0 && !doodleUrl && (!strokes || strokes.length === 0)) return;

        let encryptionData: any = null;
        if (isE2EEInitialized && !doodleUrl) {
            try {
                const enc = await encryptMessageForChat(chatId, content, otherUserId || undefined);
                if (enc && enc.isEncrypted) {
                    encryptionData = {
                        content: enc.ciphertext,
                        initializationVector: enc.iv,
                        encryptionKeyId: (enc as any).encryptionKeyId,
                        isEncrypted: true
                    };
                }
            } catch (e) {
                console.error("Encryption failed, sending in plaintext", e);
            }
        }

        useChat.getState().sendMessage({
            conversationId: chatId,
            content: encryptionData ? encryptionData.content : content,
            plaintext: content,
            attachments,
            replyTo,
            isEncrypted: encryptionData?.isEncrypted,
            initializationVector: encryptionData?.initializationVector,
            encryptionKeyId: encryptionData?.encryptionKeyId,
            type,
            doodleUrl,
            canvasWidth,
            canvasHeight,
            doodleScrollOffset,
            file,
            strokes,
        } as any);
        setReplyingTo(null);
    };

    // ── Create a collaborative doodle canvas ─────────────────────────────────
    const handleCreateDoodle = () => {
        const convId = singleChat?.chat?._id || chatId;
        if (!convId) return;

        const scrollOffset = scrollContainerRef.current?.scrollTop || 0;

        // Generate local doodle so an empty message is not sent instantly
        setActiveDoodle({
            canvasId: `local_${Date.now()}`,
            messageId: '',
            isNew: true,
            scrollOffset
        });
    };

    const handleSendVoice = (voiceMessage: any) => {
        const normalized = {
            ...voiceMessage,
            senderId: 'me',
            type: (voiceMessage.type || 'voice').toLowerCase(),
            createdAt: voiceMessage.createdAt || new Date().toISOString(),
            status: 'sent',
        };
        // Append optimistically to the paged messages list
        appendPagedMessage(normalized);
    };

    const isUrlAnnouncement = searchParams?.get("type") === "announcement";

    const skeletonChatFromList = (chats?.find((c: any) => (c._id || c.id) === chatId)) as any;
    const skeletonChatType = skeletonChatFromList?.chatType || skeletonChatFromList?.chat?.type;
    const isSkeletonAnnouncement = isUrlAnnouncement ||
        skeletonChatType === 'announcement' ||
        (skeletonChatFromList?.isGroupChat && skeletonChatFromList?.groupType === 'announcement') ||
        (skeletonChatFromList?.chat?.isGroup && skeletonChatFromList?.chat?.groupType === 'announcement') ||
        communities.some(c =>
            c.announcementGroupId?.toString() === chatId ||
            (c.announcementGroupId as any)?._id?.toString() === chatId ||
            c.groups?.some((g: any) => (g._id === chatId || g.id === chatId) && g.type === 'announcement')
        );

    // Hydration guard: return skeleton on server or until mounted on client
    if (!mounted || (isSingleChatLoading && !singleChat)) {
        return <ChatWindowSkeleton isAnnouncement={isSkeletonAnnouncement} />;
    }

    if (!singleChat) {
        return (
            <div className="flex flex-col h-full bg-white dark:bg-black">
                {isWidget && (
                    <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 shrink-0">
                        <div className="flex items-center">
                            {onBack && (
                                <button
                                    onClick={onBack}
                                    className="p-1 -ml-1 mr-2 hover:bg-slate-100 rounded-md transition-colors text-slate-700 cursor-pointer"
                                >
                                    <ChevronLeft size={22} strokeWidth={2} />
                                </button>
                            )}
                            <span className="font-bold text-[16px] text-[#1E293B]">Chat</span>
                        </div>
                        <div className="flex items-center gap-1 text-slate-800">
                            {onClose && (
                                <button
                                    onClick={(e) => { e.stopPropagation(); onClose(); }}
                                    className="p-1 hover:bg-slate-100 rounded-md transition-colors text-slate-700 cursor-pointer"
                                >
                                    <X size={22} strokeWidth={1.5} />
                                </button>
                            )}
                        </div>
                    </div>
                )}
                <div className="flex flex-1 items-center justify-center text-slate-500">
                    Chat not found.
                </div>
            </div>
        );
    }

    // ── Resolve display info ───────────────────────────────────────────────────
    const isCommunityChat = chatType === "community_group" || chatType === "announcement";


    const otherParticipant = !isGroup
        ? participants.find((p: any) => {
            const pId = typeof p.userId === 'object' ? p.userId?._id?.toString() : p.userId?.toString();
            return pId !== currentUserId?.toString();
        })
        : null;
    const myParticipant = participants.find((p: any) => {
        const pUserId = p.userId?._id || p.userId?.id || p.userId;
        return pUserId?.toString() === currentUserId?.toString();
    });
    const isPinned = !!myParticipant?.isPinned;

    // A self-chat is a direct chat where there's no OTHER participant found.
    const isSelf = !isGroup && !otherParticipant && !!myParticipant;

    const displayUser = isGroup ? null : (otherParticipant?.userId || myParticipant?.userId) as any;
    const otherUserId: string | undefined = typeof displayUser === 'string'
        ? displayUser
        : displayUser?._id?.toString?.() ?? displayUser?.id?.toString?.() ?? displayUser?.toString?.() ?? undefined;

    let communityOfGroup = singleChat.chat.communityId;
    if (!communityOfGroup?.name && isCommunityChat) {
        const match = communities.find(c =>
            c.announcementGroupId === singleChat.chat._id ||
            c.groups?.some((g: any) => g._id === singleChat.chat._id)
        );
        if (match) {
            communityOfGroup = match;
        }
    }

    const rawFullName = isGroup
        ? (chatType === "announcement" && communityOfGroup?.name)
            ? communityOfGroup.name
            : singleChat.chat.name || "Group Chat"
        : (() => {
            const u = displayUser;
            const full = [u?.firstName, u?.lastName].filter(Boolean).join(" ");
            const baseName = full || u?.name || "User";
            return isSelf ? `${baseName} (You)` : baseName;
        })();

    const truncateLimit = isWidget ? 18 : 25;
    const fullName = rawFullName.length > truncateLimit ? rawFullName.slice(0, truncateLimit) + "..." : rawFullName;

    const displayAvatar = displayUser?.avatar || null;
    const avatarInitial = fullName.charAt(0).toUpperCase();
    const otherPresence = otherUserId ? getPresence(otherUserId) : null;
    const isOnline = isSelf || (!!otherUserId && isUserOnline(otherUserId));
    const isAway = !isSelf && otherPresence?.status === 'away';

    // Format last seen for display (Instagram-style)
    const formatLastSeen = (ms: number | null): string => {
        if (!ms) return 'a while ago';
        const diffSec = Math.floor((Date.now() - ms) / 1000);
        if (diffSec < 60) return 'just now';
        const diffMin = Math.floor(diffSec / 60);
        if (diffMin < 60) return `${diffMin}m ago`;
        const diffH = Math.floor(diffMin / 60);
        if (diffH < 24) return `${diffH}h ago`;
        const diffD = Math.floor(diffH / 24);
        if (diffD < 7) return `${diffD}d ago`;
        return new Date(ms).toLocaleDateString([], { month: 'short', day: 'numeric' });
    };

    // ── Announcement group read-only check ─────────────────────────────────────
    const isAnnouncementGroup = chatType === "announcement";
    const isCommunityGroup = chatType === "community_group";
    const myGroupParticipant = isGroup
        ? (singleChat.chat.participants || []).find(
            (p: any) => p.userId?._id?.toString() === currentUserId?.toString()
        )
        : null;
    const canPostInAnnouncement = !isAnnouncementGroup || myGroupParticipant?.role === "admin";
    // ──────────────────────────────────────────────────────────────────────────

    // ── Archived freelance conversation check ──────────────────────────────────
    // When an order activates, the old GENERAL_CHAT is soft-archived (read-only).
    // Only conversations with freelanceStatus === 'archived' are affected.
    const isArchivedFreelanceConversation = (singleChat?.chat as any)?.freelanceStatus === 'archived';
    // ──────────────────────────────────────────────────────────────────────────

    const isThisUserBlocked = !isGroup && !isSelf && otherUserId ? (blockedUsers?.some((id: any) => id?.toString() === otherUserId?.toString()) ?? false) : false;

    const myParticipantInfo = singleChat?.chat?.participants?.find(
        (p: any) => p.userId?._id?.toString() === currentUserId?.toString() || p.userId?.toString() === currentUserId?.toString()
    );
const isMuted = myParticipantInfo?.mutedUntil ? new Date(myParticipantInfo.mutedUntil).getTime() > Date.now() : false;

    const disappearingSettings = (singleChat?.chat as any)?.settings?.disappearingMessages;
    


    const handleLeaveCommunity = async () => {
        if (!communityOfGroup) return;
        try {
            const commId = typeof communityOfGroup === 'string' ? communityOfGroup : communityOfGroup._id;
            await apiClient.post(`/communities/${commId}/leave`);
            toast.success("Left community successfully");
            setShowExitCommunityModal(false);
            if (isWidget && onClose) {
                onClose();
            } else {
                router.push("/dashboard/communities");
            }
        } catch (error) {
            toast.error("Failed to leave community");
        }
    };

    const handleSearchUsers = async (query: string) => {
        setAddMemberQuery(query);
        if (!query.trim()) {
            setAddMemberResults([]);
            return;
        }
        setIsSearchingMembers(true);
        try {
            const { data } = await apiClient.get(`/users/search?q=${encodeURIComponent(query)}`);
            setAddMemberResults(data || []);
        } catch (error) {
            console.error("Search users failed:", error);
        } finally {
            setIsSearchingMembers(false);
        }
    };

    const handleAddMember = async (userId: string) => {
        if (!communityOfGroup) return;
        try {
            const commId = typeof communityOfGroup === 'string' ? communityOfGroup : communityOfGroup._id;
            await apiClient.post(`/communities/${commId}/members`, { userIds: [userId] });
            toast.success("Member added successfully");
            setShowAddMemberModal(false);
            setAddMemberQuery('');
            setAddMemberResults([]);
        } catch (error) {
            toast.error("Failed to add member");
        }
    };

    const isDisappearingEnabled = disappearingSettings?.enabled && disappearingSettings?.duration > 0;
    const disappearingText = isDisappearingEnabled 
        ? (disappearingSettings.duration === 86400 ? "1 day" : disappearingSettings.duration === 604800 ? "7 days" : "90 days")
        : "Off";

    const handleReport = async () => {
        if (!reportReason || !singleChat?.chat) return;
        setIsSubmittingReport(true);
        try {
            await reportEntity({
                reportedEntityType: isGroup ? "group" : "user",
                reportedEntityId: isGroup ? singleChat.chat._id : otherUserId!,
                reason: reportReason,
                description: reportDescription
            });
            setShowReportModal(false);
            setReportReason("");
            setReportDescription("");
        } finally {
            setIsSubmittingReport(false);
        }
    };

    const handleBlock = async () => {
        if (!otherUserId) return;
        setIsSubmittingBlock(true);
        try {
            if (isThisUserBlocked) {
                await unblockUser(otherUserId);
            } else {
                await blockUser(otherUserId);
            }
            setShowBlockModal(false);
        } catch (error) {
            console.error(error);
        } finally {
            setIsSubmittingBlock(false);
        }
    };


    return (
        <div className="flex flex-col flex-1 h-full w-full max-w-full bg-transparent relative overflow-hidden min-w-0" data-chat-window={!isWidget ? "true" : undefined}>

            {/* Portal target for media previews - Constrained to ChatWindow only, not sidebar */}
            <div id={`chat-preview-portal-${chatId}`} className="absolute inset-0 z-100 pointer-events-none" />

            {/* ── Header ── */}
            <div className={cn(
                "h-16 md:h-20 shrink-0 flex items-center justify-between bg-white/70 dark:bg-[#0c0c0c]/70 backdrop-blur-xl border-b border-slate-200/50 dark:border-slate-800/50 z-60 transition-all w-full max-w-full min-w-0",
                isWidget ? "px-3" : "px-3 md:px-6"
            )}>
                <div className={cn("flex items-center flex-1 min-w-0", isWidget ? "gap-1" : "gap-2 md:gap-4")}>
                    {/* Mobile back button — only visible on small screens */}
                    {!isWidget && (
                        <button
                            onClick={() => {
                                if (pathname.includes('/dashboard/communities')) {
                                    router.push("/dashboard/communities");
                                } else {
                                    router.push("/dashboard/messages");
                                }
                            }}
                            className="md:hidden flex items-center justify-center w-9 h-9 -ml-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer shrink-0"
                            aria-label="Back"
                        >
                            <ChevronLeft size={22} strokeWidth={2.5} />
                        </button>
                    )}
                    {isWidget && onBack && (
                        <button onClick={onBack} className="p-1 -ml-1 rounded-md hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer shrink-0">
                            <ChevronLeft size={20} strokeWidth={2} />
                        </button>
                    )}
                    <button
                        onClick={() => {
                            if (!isWidget) {
                                if (useModalForInfo) {
                                    setIsInfoModalOpen(true);
                                } else {
                                    router.push(`/dashboard/messages/${chatId}/info`);
                                }
                            }
                        }}
                        className={cn(
                            "flex items-center text-left min-w-0",
                            isWidget ? "gap-2" : "gap-3",
                            !isWidget ? 'hover:opacity-80 transition-opacity cursor-pointer' : 'cursor-default'
                        )}
                    >
                        {/* Avatar */}
                        {isGroup ? (
                            chatType === "announcement" ? (
                                <div className="relative w-[42px] h-[42px] shrink-0 rounded-[14px] bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center text-blue-600 dark:text-blue-400 overflow-hidden">
                                    {communityOfGroup?.avatar ? (
                                        <img src={communityOfGroup.avatar} alt="Announcements" className="w-full h-full object-cover" />
                                    ) : (
                                        <Megaphone size={20} className="text-blue-600 dark:text-blue-400" />
                                    )}
                                </div>
                            ) : singleChat.chat.avatar ? (
                                <div className="relative w-[42px] h-[42px] shrink-0 rounded-[14px] bg-slate-200 dark:bg-slate-800 overflow-hidden">
                                    <img src={singleChat.chat.avatar} alt={fullName} className="w-full h-full object-cover" />
                                </div>
                            ) : (
                                <GroupAvatarCollage participants={participants} size={42} className="rounded-[14px]" />
                            )
                        ) : (
                            <div className="relative w-[42px] h-[42px] shrink-0">
                                <div className="w-full h-full rounded-[14px] bg-slate-200 dark:bg-slate-800 flex items-center justify-center overflow-hidden">
                                    {displayAvatar ? (
                                        <img src={displayAvatar} alt={fullName} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                    ) : (
                                        <span className="text-sm font-semibold text-slate-500">{avatarInitial}</span>
                                    )}
                                </div>
                                {/* Presence badge overlay on avatar */}
                                {(isOnline || isAway) && (
                                    <div className={`absolute bottom-0 right-0 w-3 h-3 border-2 border-white rounded-full
                                        ${isAway ? 'bg-amber-400' : 'bg-[#10B981]'}`} />
                                )}
                            </div>
                        )}

                        <div className="flex flex-col justify-center min-w-0">
                            <div className="font-bold text-[15.5px] text-slate-900 dark:text-slate-100 leading-tight truncate">
                                {fullName}
                            </div>
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1">
                                {!isGroup && isOnline && !isAway ? (
                                    <span className="text-[10px] md:text-[11px] font-bold text-[#10B981] bg-emerald-50 dark:bg-emerald-500/10 px-1.5 md:px-2 rounded-full leading-tight py-0.5 border border-emerald-100/50">Online</span>
                                ) : !isGroup && isAway ? (
                                    <span className="text-[10px] md:text-[11px] font-bold text-amber-500 bg-amber-50 dark:bg-amber-500/10 px-1.5 md:px-2 rounded-full leading-tight py-0.5 border border-amber-100/50">Away</span>
                                ) : !isGroup && !isOnline ? (
                                    <span className="text-[10px] md:text-[11px] text-slate-400 leading-tight font-medium">
                                        {otherPresence?.lastSeen
                                            ? `${formatLastSeen(otherPresence.lastSeen)}`
                                            : 'Offline'}
                                    </span>
                                ) : null}

                                {isGroup && (
                                    <div className="flex items-center gap-1 overflow-hidden">
                                        {chatType === "announcement" && (
                                            <span className="text-[10px] md:text-[11px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10 px-1.5 rounded-md leading-tight py-0.5 border border-blue-100/50">
                                                Announcements
                                            </span>
                                        )}
                                        <span className={`text-[11px] md:text-[12px] text-slate-400 truncate leading-tight font-medium ${chatType === "announcement" ? "before:content-['•'] before:mx-1" : ""}`}>
                                            {participants.length} members
                                        </span>
                                    </div>
                                )}
                                {isE2EEInitialized && (
                                    <div className="hidden md:flex items-center gap-1 shrink-0 px-1.5 py-0.5 rounded-md bg-emerald-50/30 dark:bg-emerald-500/5" title="Messages are end-to-end encrypted">
                                        <Shield size={10} className="text-emerald-500/70 fill-emerald-500/5" strokeWidth={2.5} />
                                        <span className="text-[10px] font-bold text-emerald-600/70 tracking-tight uppercase">E2EE</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </button>
                </div>

                <div className={cn(
                    "flex items-center text-slate-400 shrink-0",
                    isWidget ? "gap-0.5 md:gap-1" : "gap-1 md:gap-4"
                )}>
                    {!isWidget && (
                        <div className="relative" ref={headerMenuRef}>
                            <button onClick={(e) => { e.stopPropagation(); setShowMenuOptions(!showMenuOptions); }} className={`p-1.5 md:p-2 rounded-full transition-all cursor-pointer ${showMenuOptions ? 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300' : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`}>
                                <MoreVertical size={20} className="md:w-6 md:h-6" />
                            </button>
                            {showMenuOptions && (
                                <>
                                    <div className="fixed inset-0 z-[70]" onClick={() => setShowMenuOptions(false)} />
                                    <div className="absolute right-0 top-full mt-2 w-64 md:w-72 bg-white dark:bg-slate-900 rounded-2xl shadow-[0_12px_40px_rgba(0,0,0,0.18)] border border-neutral-100 dark:border-slate-800/80 overflow-hidden z-[80] animate-in fade-in zoom-in-95 duration-150 text-[14.5px] py-2">
                                        <div className="w-full flex justify-center pt-2.5 pb-1">
                                            <div className="w-10 h-1 rounded-full bg-slate-200 dark:bg-slate-700" />
                                        </div>
                                        
                                        {isAnnouncementGroup ? (
                                            <>
                                                {canPostInAnnouncement && (
                                                    <button className="w-full text-left px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 flex items-center justify-between transition-colors cursor-pointer" onClick={() => { setShowMenuOptions(false); setShowAddMemberModal(true); }}>
                                                        <div className="flex items-center gap-4 text-slate-800 dark:text-slate-200"><UserPlus size={20} className="text-slate-500 dark:text-slate-400 stroke-[1.5]" /><span className="font-medium">Add member</span></div>
                                                        <ChevronRight size={18} className="text-slate-300 dark:text-slate-600 stroke-[1.5]" />
                                                    </button>
                                                )}
                                                <button className="w-full text-left px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 flex items-center justify-between transition-colors cursor-pointer" onClick={() => { setShowMenuOptions(false); if (useModalForInfo) { setIsInfoModalOpen(true); } else { router.push(`/dashboard/messages/${chatId}/info`); } }}>
                                                    <div className="flex items-center gap-4 text-slate-800 dark:text-slate-200"><Info size={20} className="text-slate-500 dark:text-slate-400 stroke-[1.5]" /><span className="font-medium">Announcements info</span></div>
                                                    <ChevronRight size={18} className="text-slate-300 dark:text-slate-600 stroke-[1.5]" />
                                                </button>

                                                <button className="w-full text-left px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 flex items-center justify-between transition-colors cursor-pointer" onClick={() => { setShowMenuOptions(false); setSelectionMode(true); }}>
                                                    <div className="flex items-center gap-4 text-slate-800 dark:text-slate-200"><CheckCircle size={20} className="text-slate-500 dark:text-slate-400 stroke-[1.5]" /><span className="font-medium">Select messages</span></div>
                                                    <ChevronRight size={18} className="text-slate-300 dark:text-slate-600 stroke-[1.5]" />
                                                </button>
                                                <button className="w-full text-left px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 flex items-center justify-between transition-colors cursor-pointer" onClick={() => { setShowMenuOptions(false); if (isMuted) { unmuteChat(chatId); } else { setShowMuteModal(true); } }}>
                                                    <div className="flex items-center gap-4 text-slate-800 dark:text-slate-200"><BellOff size={20} className="text-slate-500 dark:text-slate-400 stroke-[1.5]" /><span className="font-medium">Mute notifications</span></div>
                                                    <div className={cn("w-9 h-5 rounded-full relative flex items-center px-0.5 transition-colors duration-300", isMuted ? "bg-[#1E62FF]" : "bg-slate-200 dark:bg-slate-700")}>
                                                        <div className={cn("w-4 h-4 bg-white rounded-full shadow-sm transition-transform duration-300", isMuted ? "translate-x-4" : "translate-x-0")} />
                                                    </div>
                                                </button>
                                                {canPostInAnnouncement && (
                                                    <button className="w-full text-left px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 flex items-center justify-between transition-colors cursor-pointer" onClick={() => { setShowMenuOptions(false); setShowDisappearingModal(true); }}>
                                                        <div className="flex items-center gap-4 text-slate-800 dark:text-slate-200"><Hourglass size={20} className="text-slate-500 dark:text-slate-400 stroke-[1.5]" /><span className="font-medium">Disappearing messages</span></div>
                                                        <div className="flex items-center gap-2">
                                                            <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-white/5 px-2 py-0.5 rounded-full">{disappearingText}</span>
                                                            <ChevronRight size={18} className="text-slate-300 dark:text-slate-600 stroke-[1.5]" />
                                                        </div>
                                                    </button>
                                                )}
                                                <button className="w-full text-left px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 flex items-center justify-between transition-colors cursor-pointer" onClick={() => { setShowMenuOptions(false); if (isWidget && onClose) { onClose(); } else { router.push(communityOfGroup ? "/dashboard/communities" : "/dashboard/messages"); } }}>
                                                    <div className="flex items-center gap-4 text-slate-800 dark:text-slate-200"><XSquare size={20} className="text-slate-500 dark:text-slate-400 stroke-[1.5]" /><span className="font-medium">Close chat</span></div>
                                                    <ChevronRight size={18} className="text-slate-300 dark:text-slate-600 stroke-[1.5]" />
                                                </button>

                                                <div className="h-px bg-slate-100 dark:bg-slate-800/80 my-1"></div>

                                                <button className="w-full text-left px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 flex items-center justify-between transition-colors cursor-pointer" onClick={() => { setShowMenuOptions(false); setShowClearChatModal(true); }}>
                                                    <div className="flex items-center gap-4 text-slate-800 dark:text-slate-200"><Eraser size={20} className="text-slate-500 dark:text-slate-400 stroke-[1.5]" /><span className="font-medium">Clear chat</span></div>
                                                    <ChevronRight size={18} className="text-slate-300 dark:text-slate-600 stroke-[1.5]" />
                                                </button>
                                                <button className="w-full text-left px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 flex items-center justify-between transition-colors cursor-pointer" onClick={() => { setShowMenuOptions(false); setShowReportModal(true); }}>
                                                    <div className="flex items-center gap-4 text-slate-800 dark:text-slate-200"><Flag size={20} className="text-slate-500 dark:text-slate-400 stroke-[1.5]" /><span className="font-medium">Report community</span></div>
                                                    <ChevronRight size={18} className="text-slate-300 dark:text-slate-600 stroke-[1.5]" />
                                                </button>
                                                <button className="w-full text-left px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 flex items-center justify-between transition-colors cursor-pointer" onClick={() => { setShowMenuOptions(false); setShowExitCommunityModal(true); }}>
                                                    <div className="flex items-center gap-4 text-slate-800 dark:text-slate-200"><LogOut size={20} className="text-slate-500 dark:text-slate-400 stroke-[1.5]" /><span className="font-medium">Exit community</span></div>
                                                    <ChevronRight size={18} className="text-slate-300 dark:text-slate-600 stroke-[1.5]" />
                                                </button>
                                            </>
                                        ) : (
                                            <>
                                                <button className="w-full text-left px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 flex items-center justify-between transition-colors cursor-pointer" onClick={() => { setShowMenuOptions(false); if (useModalForInfo) { setIsInfoModalOpen(true); } else { router.push(`/dashboard/messages/${chatId}/info`); } }}>
                                                    <div className="flex items-center gap-4 text-slate-800 dark:text-slate-200"><Contact size={20} className="text-slate-500 dark:text-slate-400 stroke-[1.5]" /><span className="font-medium">Contact info</span></div>
                                                    <ChevronRight size={18} className="text-slate-300 dark:text-slate-600 stroke-[1.5]" />
                                                </button>

                                                {!pathname.includes('/communities/') && (
                                                    <button className="w-full text-left px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 flex items-center justify-between transition-colors cursor-pointer" onClick={() => { setShowMenuOptions(false); togglePin(chatId); }}>
                                                        <div className="flex items-center gap-4 text-slate-800 dark:text-slate-200"><Heart size={20} className={cn("stroke-[1.5]", isPinned ? "fill-red-500 text-red-500" : "text-slate-500 dark:text-slate-400")} /><span className="font-medium">{isPinned ? "Remove from Favorites" : "Add to Favorites"}</span></div>
                                                        <ChevronRight size={18} className="text-slate-300 dark:text-slate-600 stroke-[1.5]" />
                                                    </button>
                                                )}
                                                
                                                <button className="w-full text-left px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 flex items-center justify-between transition-colors cursor-pointer" onClick={() => { setShowMenuOptions(false); setSelectionMode(true); }}>
                                                    <div className="flex items-center gap-4 text-slate-800 dark:text-slate-200"><CheckCircle size={20} className="text-slate-500 dark:text-slate-400 stroke-[1.5]" /><span className="font-medium">Select messages</span></div>
                                                    <ChevronRight size={18} className="text-slate-300 dark:text-slate-600 stroke-[1.5]" />
                                                </button>
                                                
                                                <button className="w-full text-left px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 flex items-center justify-between transition-colors cursor-pointer" onClick={() => { setShowMenuOptions(false); if (isMuted) { unmuteChat(chatId); } else { setShowMuteModal(true); } }}>
                                                    <div className="flex items-center gap-4 text-slate-800 dark:text-slate-200"><BellOff size={20} className="text-slate-500 dark:text-slate-400 stroke-[1.5]" /><span className="font-medium">Mute notifications</span></div>
                                                    <div className={cn("w-9 h-5 rounded-full relative flex items-center px-0.5 transition-colors duration-300", isMuted ? "bg-[#1E62FF]" : "bg-slate-200 dark:bg-slate-700")}>
                                                        <div className={cn("w-4 h-4 bg-white rounded-full shadow-sm transition-transform duration-300", isMuted ? "translate-x-4" : "translate-x-0")} />
                                                    </div>
                                                </button>
                                                
                                                <button className="w-full text-left px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 flex items-center justify-between transition-colors cursor-pointer" onClick={() => { setShowMenuOptions(false); setShowDisappearingModal(true); }}>
                                                    <div className="flex items-center gap-4 text-slate-800 dark:text-slate-200"><Hourglass size={20} className="text-slate-500 dark:text-slate-400 stroke-[1.5]" /><span className="font-medium">Disappearing messages</span></div>
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-white/5 px-2 py-0.5 rounded-full">{disappearingText}</span>
                                                        <ChevronRight size={18} className="text-slate-300 dark:text-slate-600 stroke-[1.5]" />
                                                    </div>
                                                </button>

                                                <button className="w-full text-left px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 flex items-center justify-between transition-colors cursor-pointer" onClick={() => { setShowMenuOptions(false); if (isWidget && onClose) { onClose(); } else { router.push("/dashboard/messages"); } }}>
                                                    <div className="flex items-center gap-4 text-slate-800 dark:text-slate-200"><XSquare size={20} className="text-slate-500 dark:text-slate-400 stroke-[1.5]" /><span className="font-medium">Close chat</span></div>
                                                    <ChevronRight size={18} className="text-slate-300 dark:text-slate-600 stroke-[1.5]" />
                                                </button>

                                                <button className="w-full text-left px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 flex items-center justify-between transition-colors cursor-pointer" onClick={() => { setShowMenuOptions(false); setShowClearChatModal(true); }}>
                                                    <div className="flex items-center gap-4 text-slate-800 dark:text-slate-200"><Eraser size={20} className="text-slate-500 dark:text-slate-400 stroke-[1.5]" /><span className="font-medium">Clear chat</span></div>
                                                    <ChevronRight size={18} className="text-slate-300 dark:text-slate-600 stroke-[1.5]" />
                                                </button>

                                                <div className="h-px bg-slate-100 dark:bg-slate-800/80 my-1"></div>

                                                <button className="w-full text-left px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 flex items-center justify-between transition-colors cursor-pointer" onClick={() => { setShowMenuOptions(false); setShowReportModal(true); }}>
                                                    <div className="flex items-center gap-4 text-slate-800 dark:text-slate-200"><Flag size={20} className="text-slate-500 dark:text-slate-400 stroke-[1.5]" /><span className="font-medium">{isGroup ? "Report group" : "Report"}</span></div>
                                                    <ChevronRight size={18} className="text-slate-300 dark:text-slate-600 stroke-[1.5]" />
                                                </button>

                                                {!isGroup && (
                                                    <button className="w-full text-left px-5 py-3 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center justify-between transition-colors cursor-pointer" onClick={() => { setShowMenuOptions(false); setShowBlockModal(true); }}>
                                                        <div className="flex items-center gap-4 text-red-500 dark:text-red-400"><UserX size={20} className="text-red-500 dark:text-red-400 stroke-[1.5]" /><span className="font-medium">{isThisUserBlocked ? "Unblock" : "Block"}</span></div>
                                                        <ChevronRight size={18} className="text-red-300 dark:text-red-800/50 stroke-[1.5]" />
                                                    </button>
                                                )}
                                            </>
                                        )}
                                    </div>
                                </>
                            )}
                        </div>
                    )}

                    {isWidget && (
                        <>
                            {onExpand && (
                                <button onClick={onExpand} className="p-1.5 hover:bg-slate-100 rounded-md transition-colors text-slate-700 cursor-pointer">
                                    <Maximize2 size={16} strokeWidth={2.5} />
                                </button>
                            )}
                            {onClose && (
                                <button onClick={onClose} className="p-1.5 hover:bg-slate-100 rounded-md transition-colors text-slate-700 cursor-pointer">
                                    <X size={20} strokeWidth={1.5} />
                                </button>
                            )}
                        </>
                    )}
                </div>
            </div>

            {/* ── Main Content Area (Messages + Input) ── */}
            <div className="flex-1 min-h-0 flex flex-col w-full relative overflow-hidden min-w-0">
                
                {/* ── Pinned Message Banner ── */}
                {(() => {
                    const rawPinnedMsgs = singleChat?.chat?.pinnedMessages || [];
                    const { getMessageFromCache } = require('@/hooks/chat/useChatMessages');
                    const currentUserIdStr = currentUserId?.toString();

                    const pinnedMsgs = rawPinnedMsgs.filter((rawPin: any) => {
                        const pinId = typeof rawPin === 'object' ? (rawPin._id || rawPin.id)?.toString() : rawPin?.toString();
                        if (!pinId) return false;

                        const cachedMsg = getMessageFromCache(chatId, pinId) || pagedMessages.find((m: any) => String(m._id) === String(pinId));
                        if (cachedMsg) {
                            if (cachedMsg.status === 'deleted' || cachedMsg.isDeleted) return false;
                            if (currentUserIdStr && cachedMsg.deletedFor?.some((id: any) => (id?._id || id?.id || id)?.toString() === currentUserIdStr)) {
                                return false;
                            }
                            return true;
                        } else if (typeof rawPin === 'object' && rawPin) {
                            if (rawPin.status === 'deleted' || rawPin.isDeleted) return false;
                            if (currentUserIdStr && rawPin.deletedFor?.some((id: any) => (id?._id || id?.id || id)?.toString() === currentUserIdStr)) {
                                return false;
                            }
                            return true;
                        }
                        // Do not display ghost / unresolvable pinned message IDs
                        return false;
                    });

                    if (pinnedMsgs.length === 0) return null;
                    
                    const currentIndex = activePinnedIndex !== null ? activePinnedIndex : pinnedMsgs.length - 1;
                    const safeIndex = Math.max(0, Math.min(currentIndex, pinnedMsgs.length - 1));
                    const latestPinnedRaw = pinnedMsgs[safeIndex];
                    const latestPinnedIdStr = typeof latestPinnedRaw === 'object' ? ((latestPinnedRaw as any)._id || (latestPinnedRaw as any).id)?.toString() : latestPinnedRaw?.toString();
                    if (!latestPinnedIdStr) return null;
                    
                    let pinnedMsgObj = getMessageFromCache(chatId, latestPinnedIdStr);
                    if (!pinnedMsgObj) {
                        pinnedMsgObj = pagedMessages.find((m: any) => String(m._id) === String(latestPinnedIdStr)) || (typeof latestPinnedRaw === 'object' ? latestPinnedRaw : null);
                    }
                    
                    const senderData = pinnedMsgObj?.senderId;
                    const sender = typeof senderData === 'object' && senderData
                        ? ([senderData.firstName, senderData.lastName].filter(Boolean).join(' ') || senderData.name || 'User')
                        : 'User';
                    const isVoice = pinnedMsgObj?.type === 'voice' || pinnedMsgObj?.type === 'VOICE';
                    const hasMedia = pinnedMsgObj?.attachments?.length > 0;
                    
                    return (
                        <div className="relative w-full z-20 shrink-0">
                            {/* Banner */}
                            <div 
                                onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    
                                    const targetId = latestPinnedIdStr;
                                    const scrollContainer = scrollContainerRef.current;

                                    const scrollToElement = (el: HTMLElement) => {
                                        if (!scrollContainer) return;
                                        // Calculate position relative to scroll container
                                        const containerRect = scrollContainer.getBoundingClientRect();
                                        const elRect = el.getBoundingClientRect();
                                        const offset = elRect.top - containerRect.top + scrollContainer.scrollTop - (scrollContainer.clientHeight / 2) + (elRect.height / 2);
                                        scrollContainer.scrollTo({ top: offset, behavior: 'smooth' });
                                    };

                                    const highlightElement = (el: HTMLElement) => {
                                        const bubble = (el.querySelector(`[id^="msg-bubble-"]`) as HTMLElement) || el;
                                        const original = bubble.style.backgroundColor;
                                        const originalTransition = bubble.style.transition;
                                        bubble.style.transition = 'background-color 0.15s ease';
                                        bubble.style.backgroundColor = 'rgba(250, 204, 21, 0.45)';
                                        setTimeout(() => {
                                            bubble.style.transition = 'background-color 0.9s ease';
                                            bubble.style.backgroundColor = original || '';
                                            setTimeout(() => { bubble.style.transition = originalTransition; }, 900);
                                        }, 1800);
                                    };

                                    // Wait for element to appear in DOM using MutationObserver
                                    const waitForElement = (id: string, timeoutMs: number): Promise<HTMLElement | null> =>
                                        new Promise((resolve) => {
                                            const existing = document.getElementById(id);
                                            if (existing) return resolve(existing as HTMLElement);
                                            const observer = new MutationObserver(() => {
                                                const el = document.getElementById(id);
                                                if (el) { observer.disconnect(); resolve(el as HTMLElement); }
                                            });
                                            observer.observe(scrollContainer || document.body, { childList: true, subtree: true });
                                            setTimeout(() => {
                                                observer.disconnect();
                                                resolve(document.getElementById(id) as HTMLElement | null);
                                            }, timeoutMs);
                                        });

                                    const tryScroll = async () => {
                                        // First: check if already in DOM
                                        let element = await waitForElement(`msg-${targetId}`, 50);
                                        if (element) {
                                            scrollToElement(element);
                                            setTimeout(() => highlightElement(element!), 300);
                                            return;
                                        }

                                        // Not in DOM — fetch older pages
                                        let found = false;
                                        toast.loading("Locating pinned message...", { id: "fetch-pin" });
                                        
                                        for (let i = 0; i < 20; i++) {
                                            const didFetch = await fetchOlderMessages();
                                            element = await waitForElement(`msg-${targetId}`, 800);
                                            if (element) {
                                                found = true;
                                                toast.dismiss("fetch-pin");
                                                scrollToElement(element);
                                                setTimeout(() => highlightElement(element!), 300);
                                                break;
                                            }
                                            if (!didFetch) break;
                                        }
                                        
                                        if (!found) {
                                            toast.dismiss("fetch-pin");
                                            toast.error("Message is too far back or deleted.");
                                        }
                                    };
                                    
                                    tryScroll();

                                    // Cycle to next pinned message if multiple
                                    if (pinnedMsgs.length > 1) {
                                        setActivePinnedIndex(prev => {
                                            const current = prev !== null ? prev : pinnedMsgs.length - 1;
                                            return current > 0 ? current - 1 : pinnedMsgs.length - 1;
                                        });
                                    }
                                }}
                                data-lenis-prevent="true"
                                onWheel={(e) => {
                                    if (pinnedMsgs.length <= 1) return;
                                    
                                    if (e.deltaY > 0) {
                                        // Scroll down -> go to older pin
                                        setActivePinnedIndex(prev => Math.max(0, (prev !== null ? prev : pinnedMsgs.length - 1) - 1));
                                    } else if (e.deltaY < 0) {
                                        // Scroll up -> go to newer pin
                                        setActivePinnedIndex(prev => Math.min(pinnedMsgs.length - 1, (prev !== null ? prev : pinnedMsgs.length - 1) + 1));
                                    }
                                }}
                                className="w-full bg-white/90 dark:bg-[#1c1c1c]/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/50 py-2.5 px-4 shadow-sm flex items-center gap-3 cursor-pointer hover:bg-slate-50 dark:hover:bg-[#222]/90 transition-colors"
                            >
                                <div className="w-1 h-8 bg-blue-500 rounded-full shrink-0"></div>
                                <div className="flex flex-col flex-1 min-w-0">
                                    <span className="text-[12px] font-bold text-blue-600 truncate flex items-center justify-between">
                                        <span className="flex items-center gap-1.5">Pinned Message{pinnedMsgs.length > 1 ? `s (${pinnedMsgs.length})` : ''}</span>
                                        {pinnedMsgs.length > 1 && <span className="text-[10px] text-blue-400 font-medium">Click to cycle</span>}
                                    </span>
                                    <span className="text-[13px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                        {pinnedMsgObj ? (
                                            <>
                                                {singleChat?.chat?.type !== 'direct' && <span className="font-semibold text-slate-700 dark:text-slate-300 mr-1">{sender}:</span>}
                                                {pinnedMsgObj.content || (hasMedia ? 'Attachments' : (isVoice ? 'Voice message' : 'Message'))}
                                            </>
                                        ) : (
                                            "Click to view pinned message"
                                        )}
                                    </span>
                                </div>
                                <button 
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        if (latestPinnedIdStr) {
                                            unpinMessage(chatId, latestPinnedIdStr);
                                        }
                                    }}
                                    title="Unpin message"
                                    className="p-1.5 hover:bg-slate-200/80 dark:hover:bg-slate-700/80 rounded-full transition-colors text-slate-400 hover:text-red-500 cursor-pointer shrink-0 z-10"
                                >
                                    <X size={18} />
                                </button>
                            </div>
                        </div>
                    );
                })()}

                {/* ── Messages scroll container with relative wrapper for overlay ── */}
                <div className="flex-1 min-h-0 w-full relative overflow-hidden min-w-0">
                    <div
                        ref={scrollContainerRef}
                        onContextMenu={(e) => {
                            // Let doodles handle their own context menu. 
                            // If we right-click empty space, the browser menu shows.
                        }}
                        onPointerDown={(e) => {
                            const now = Date.now();
                            lastTapRef.current = now;
                        }}
                        className={cn(
                            "absolute overflow-y-auto overflow-x-hidden bg-transparent w-full min-w-0 chat-scrollbar",
                            isWidget ? "inset-y-0 left-0 right-1 pr-1" : "inset-0"
                        )}
                        data-lenis-prevent="true"
                    >
                        {/* Sent Doodle Snapshots overlay layer removed (Rendered inline in MessageItem instead) */}

                        <div 
                            className="relative w-full flex flex-col min-h-full px-2 pt-3 md:px-3 md:pt-5 pb-0 min-w-0"
                        >
                            {/* ── Chat Messages ── */}
                            {isMessagesLoading && pagedMessages.length === 0 ? (
                                <div className="flex-1 space-y-5 p-4 md:p-6 w-full">
                                    {[...Array(6)].map((_, idx) => {
                                        const isEven = idx % 2 === 0;
                                        return (
                                            <div key={idx} className={`flex gap-3 max-w-[75%] ${isEven ? "mr-auto" : "ml-auto flex-row-reverse"}`}>
                                                {isEven && <div className="w-8 h-8 rounded-full animate-shimmer bg-slate-200 dark:animate-shimmer-dark dark:bg-white/5 shrink-0" />}
                                                <div className="space-y-1.5 flex flex-col">
                                                    <div className={`h-10 rounded-2xl animate-shimmer bg-slate-200 dark:animate-shimmer-dark dark:bg-white/5 ${
                                                        isEven ? "rounded-tl-none w-48 md:w-64" : "rounded-tr-none w-36 md:w-48"
                                                    }`} />
                                                    <div className={`h-2.5 rounded animate-shimmer bg-slate-200/60 dark:animate-shimmer-dark dark:bg-white/5 w-12 ${isEven ? "mr-auto" : "ml-auto"}`} />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <MessageList
                                    messages={pagedMessages}
                                    isWidget={isWidget}
                                    selectionMode={selectionMode}
                                    selectedMessages={selectedMessages}
                                    onToggleSelect={toggleMessageSelection}
                                    chatCreatedAt={singleChat?.chat?.createdAt}
                                    isAnnouncement={isAnnouncementGroup}
                                    onReply={setReplyingTo}
                                    onViewStory={() => {}}
                                    onFetchOlder={fetchOlderMessages}
                                    scrollContainerRef={scrollContainerRef}
                                    isE2EE={isE2EEInitialized}
                                    onDoodleExpand={(data: { canvasId: string; messageId: string; scrollOffset?: number }) => {
                                        // If there's a stored scroll offset, restore it before opening the overlay
                                        if (data.scrollOffset !== undefined && scrollContainerRef.current) {
                                            scrollContainerRef.current.scrollTop = data.scrollOffset;
                                        }
                                        setActiveDoodle(data);
                                    }}
                                    hiddenDoodles={hiddenDoodles}
                                    setDoodleMenuData={setDoodleMenuData}
                                    currentUserId={currentUserId}
                                    onEnableSelectionMode={() => setSelectionMode(true)}
                                    onForwardDirectly={handleForwardDirectly}
                                />
                            )}
                        </div>

                        {/* ── Doodle Management Context Menu ── */}
                        <AnimatePresence>
                            {doodleMenuData && createPortal(
                                <div className="fixed inset-0 z-[10000]" onContextMenu={(e) => e.preventDefault()} onClick={() => setDoodleMenuData(null)}>
                                    <motion.div
                                        initial={{ opacity: 0, scale: 0.95, y: 10 }}
                                        animate={{ opacity: 1, scale: 1, y: 0 }}
                                        exit={{ opacity: 0, scale: 0.95, y: 10 }}
                                        className="absolute bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-2 min-w-[180px] overflow-hidden"
                                        style={{
                                            left: Math.min(doodleMenuData.x, typeof window !== 'undefined' ? window.innerWidth - 200 : doodleMenuData.x),
                                            top: Math.min(doodleMenuData.y, typeof window !== 'undefined' ? window.innerHeight - 120 : doodleMenuData.y)
                                        }}
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <button
                                            onClick={() => {
                                                setHiddenDoodles(prev => new Set(prev).add(doodleMenuData.message._id));
                                                setDoodleMenuData(null);
                                            }}
                                            className="w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors text-slate-700 dark:text-slate-200 text-sm font-semibold"
                                        >
                                            <X size={18} className="text-slate-400" />
                                            Hide for now
                                        </button>
                                        {(doodleMenuData.message.senderId?._id || doodleMenuData.message.senderId) === currentUserId && (
                                            <button
                                                onClick={() => {
                                                    deleteMessages([doodleMenuData.message._id]);
                                                    setDoodleMenuData(null);
                                                }}
                                                className="w-full flex items-center gap-3 px-4 py-3 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-xl transition-colors text-rose-600 dark:text-rose-400 text-sm font-semibold border-t border-slate-100 dark:border-slate-800"
                                            >
                                                <Trash size={18} className="text-rose-500" />
                                                Delete doodle
                                            </button>
                                        )}
                                    </motion.div>
                                </div>,
                                document.body
                            )}
                        </AnimatePresence>

                        {/* ── Collaborative Doodle Overlay — rendered INSIDE the scroll container but outside padding ── */}
                        {activeDoodle && (
                            <DoodleOverlayCanvas
                                canvasId={activeDoodle.canvasId}
                                mode={activeDoodle.isNew ? 'create' : 'view'}
                                scrollContainerRef={scrollContainerRef}
                                hasMessages={pagedMessages.length > 0}
                                chatId={chatId}
                                onClose={() => setActiveDoodle(null)}
                                onSend={async (data) => {
                                    try {
                                        const localDoodleUrl = data.file && data.file.size > 0
                                            ? URL.createObjectURL(data.file)
                                            : "";

                                        // Fire immediately to show optimistic message
                                        handleSendMessage(
                                            '',
                                            [],
                                            undefined,
                                            'doodle',
                                            localDoodleUrl,
                                            data.canvasWidth,
                                            data.canvasHeight,
                                            data.scrollOffset,
                                            data.file,
                                            data.strokes);
                                    } catch (err) {
                                        console.error("Failed to send doodle:", err);
                                        toast.error("Failed to send doodle.");
                                    }
                                }}
                            />
                        )}
                    </div>
                </div>


                {/* ── Doodle toolbar portal target (overlays above input bar, out of flow) ── */}
                {activeDoodle && <div id={`doodle-toolbar-portal-${chatId}`} className="absolute inset-x-0 bottom-0 z-50 pointer-events-none" />}

                {/* ── Input or Selection Bar ── */}
                <div className={cn(
                    "border-t border-slate-200/50 dark:border-slate-800/50 bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl sticky bottom-0 z-10",
                    isWidget ? "p-2" : "p-2 md:p-4"
                )}>

                    {selectionMode ? (
                        <div className="flex items-center justify-between px-2 md:px-4 py-2 bg-slate-50 dark:bg-white/5 rounded-2xl animate-in slide-in-from-bottom-2">
                            <div className="flex items-center gap-2 md:gap-4 overflow-hidden">
                                <button onClick={cancelSelection} className="p-1.5 md:p-2 hover:bg-slate-200 dark:hover:bg-white/10 rounded-full transition-colors shrink-0">
                                    <X size={18} className="text-slate-600 dark:text-slate-300 md:w-5 md:h-5" />
                                </button>
                                <span className="text-[13px] md:text-[15px] font-bold text-slate-800 dark:text-white truncate">{selectedMessages.size} selected</span>
                            </div>
                            <div className="flex items-center gap-1 md:gap-2 shrink-0">
                                <button
                                    onClick={handleStarSelected}
                                    disabled={selectedMessages.size === 0}
                                    className="p-2 md:p-2.5 hover:bg-blue-50 dark:hover:bg-blue-500/10 text-slate-600 dark:text-slate-400 hover:text-blue-500 rounded-xl transition-all disabled:opacity-30"
                                    title="Star messages"
                                >
                                    <Star size={18} className="md:w-5 md:h-5" fill={selectedMessages.size > 0 ? "none" : "none"} />
                                </button>
                                <button
                                    onClick={handleForwardSelected}
                                    disabled={selectedMessages.size === 0}
                                    className="p-2 md:p-2.5 hover:bg-purple-50 dark:hover:bg-purple-500/10 text-slate-600 dark:text-slate-400 hover:text-purple-500 rounded-xl transition-all disabled:opacity-30"
                                    title="Forward messages"
                                >
                                    <Forward size={18} className="md:w-5 md:h-5" />
                                </button>
                                <button
                                    onClick={handleDeleteSelected}
                                    disabled={selectedMessages.size === 0}
                                    className="p-2 md:p-2.5 hover:bg-red-50 dark:hover:bg-red-500/10 text-slate-600 dark:text-slate-400 hover:text-red-500 rounded-xl transition-all disabled:opacity-30"
                                    title="Delete messages"
                                >
                                    <Trash size={18} className="md:w-5 md:h-5" />
                                </button>
                            </div>
                        </div>
                    ) : isCommunityGroup && !myGroupParticipant ? (
                        /* ── Join Group banner ── */
                        <div className="flex flex-col items-center justify-center w-full py-8 bg-blue-50/50 dark:bg-blue-500/5 rounded-3xl border border-blue-100 dark:border-blue-500/10 gap-4 px-6 text-center animate-in fade-in zoom-in-95 duration-300">
                            <div className="space-y-1">
                                <p className="text-[15px] text-slate-800 dark:text-slate-200 font-bold">
                                    Join this group to chat
                                </p>
                                <p className="text-[13px] text-slate-500 dark:text-slate-400 font-medium">
                                    You're a member of the community, but you haven't joined this group yet.
                                </p>
                            </div>
                            <button
                                onClick={() => useChat.getState().joinGroup(chatId)}
                                className="px-10 py-3 bg-[#1E62FF] hover:bg-blue-600 text-white rounded-full text-[14px] font-bold shadow-lg shadow-blue-500/25 active:scale-95 transition-all outline-none"
                            >
                                Join Group
                            </button>
                        </div>
                    ) : isArchivedFreelanceConversation ? (
                        /* ── Archived freelance conversation banner ── */
                        <div className="flex flex-col items-center justify-center w-full py-5 gap-2 bg-amber-50/60 dark:bg-amber-500/5 rounded-2xl border border-amber-200/60 dark:border-amber-500/15 animate-in fade-in zoom-in-95 duration-300 px-4 text-center">
                            <div className="flex items-center gap-2">
                                <div className="w-6 h-6 rounded-full bg-amber-500/15 dark:bg-amber-500/20 flex items-center justify-center shrink-0">
                                    <CheckCircle size={14} className="text-amber-600 dark:text-amber-400" />
                                </div>
                                <p className={`font-bold tracking-tight text-amber-700 dark:text-amber-400 ${isWidget ? "text-[12px]" : "text-[13.5px]"}`}>
                                    This project is now active
                                </p>
                            </div>
                            <p className={`text-slate-500 dark:text-slate-400 font-medium ${isWidget ? "text-[11px]" : "text-[12.5px]"}`}>
                                Continue communication in the Workroom
                            </p>
                            {(() => {
                                const rawOrderId = (singleChat?.chat as any)?.freelanceOrderId;
                                const orderIdStr = rawOrderId
                                    ? typeof rawOrderId === "object"
                                        ? rawOrderId?._id?.toString() || rawOrderId?.toString()
                                        : rawOrderId?.toString()
                                    : null;

                                if (!orderIdStr) return null;

                                return (
                                    <Link
                                        href={`/workroom/${orderIdStr}`}
                                        className="mt-1 inline-flex items-center gap-1.5 px-4 py-1.5 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-full text-[12px] shadow-sm transition-all active:scale-95"
                                    >
                                        Go to Workroom <ArrowRight size={13} />
                                    </Link>
                                );
                            })()}
                        </div>
                    ) : !canPostInAnnouncement ? (
                        /* ── Announcement read-only banner for non-admins ── */
                        <div className="flex items-center justify-center w-full py-5 bg-slate-50/80 dark:bg-white/5 rounded-2xl border border-slate-100 dark:border-white/5">
                            <p className="text-[14px] text-slate-500 dark:text-slate-400 font-bold tracking-tight flex items-center gap-2">
                                <Megaphone size={16} />
                                Only community admins can send messages
                            </p>
                        </div>
                    ) : (
                        (() => {
                            if (isThisUserBlocked) {
                                return (
                                    <div className="flex flex-col items-center justify-center w-full py-6 bg-red-50/50 dark:bg-red-500/5 rounded-3xl border border-red-100 dark:border-red-500/10 gap-4 px-6 text-center animate-in fade-in mx-2">
                                        <p className="text-[15px] text-red-500 font-bold tracking-tight flex items-center gap-2">
                                            <MinusCircle size={18} />
                                            You have blocked this user
                                        </p>
                                        <div className="flex gap-3">
                                            <button 
                                                onClick={() => setShowClearChatModal(true)} 
                                                className="px-6 py-2.5 bg-white dark:bg-[#0c0c0c] hover:bg-red-50 dark:hover:bg-red-500/10 text-red-500 rounded-full text-[13px] font-bold transition-all border border-red-200 dark:border-red-500/20 shadow-sm cursor-pointer"
                                            >
                                                Delete chat
                                            </button>
                                            <button 
                                                onClick={() => setShowBlockModal(true)} 
                                                className="px-8 py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-full text-[13px] font-bold shadow-lg shadow-red-500/25 active:scale-95 transition-all outline-none cursor-pointer"
                                            >
                                                Tap to unblock
                                            </button>
                                        </div>
                                    </div>
                                );
                            }

                            const isDirectPending = singleChat?.chat?.type === 'direct' && singleChat?.chat?.status === 'pending';
                            if (isDirectPending) {
                                const creatorObj = singleChat?.chat?.createdBy as any;
                                const creatorId = typeof creatorObj === 'string'
                                    ? creatorObj
                                    : (creatorObj?._id?.toString() || creatorObj?.id?.toString());
                                const isCreator = !!creatorId && creatorId === currentUserId;

                                if (isCreator) {
                                    const messageCount = (pagedMessages?.length || 0) + (singleChat?.messages?.length || 0);
                                    if (messageCount > 0) {
                                        return (
                                            <div className={cn(
                                                "flex items-center justify-center bg-slate-50/80 dark:bg-white/5 border border-slate-100 dark:border-white/5",
                                                isWidget ? "w-auto flex-1 py-3 rounded-xl mx-1" : "w-full py-5 rounded-2xl mx-2"
                                            )}>
                                                <p className={cn("text-slate-500 dark:text-slate-400 font-bold tracking-tight", isWidget ? "text-[12px]" : "text-[14px]")}>
                                                    Waiting for accepted invitation...
                                                </p>
                                            </div>
                                        );
                                    }
                                } else {
                                    return (
                                        <div className={cn(
                                            "flex flex-col items-center justify-center bg-blue-50/50 dark:bg-blue-500/5 border border-blue-100 dark:border-blue-500/10 text-center animate-in fade-in zoom-in-95 duration-300",
                                            isWidget ? "w-auto flex-1 py-3 rounded-2xl gap-2 px-4 mx-1" : "w-full py-5 rounded-3xl gap-3 px-6 mx-2"
                                        )}>
                                            <p className={cn("text-slate-800 dark:text-slate-200 font-bold tracking-tight", isWidget ? "text-[12px]" : "text-[14px]")}>
                                                You received a chat invitation
                                            </p>
                                            <div className="flex gap-3">
                                                <button
                                                    onClick={async () => {
                                                        await rejectInvite(chatId);
                                                        router.push('/dashboard/messages');
                                                    }}
                                                    className={cn(
                                                        "bg-white dark:bg-black hover:bg-red-50 dark:hover:bg-red-500/10 text-red-500 rounded-full font-bold transition-all border border-red-200 dark:border-red-500/20 cursor-pointer",
                                                        isWidget ? "px-4 py-1.5 text-[11.5px]" : "px-6 py-2 text-[13px]"
                                                    )}
                                                >
                                                    Decline
                                                </button>
                                                <button
                                                    onClick={() => acceptInvite(chatId)}
                                                    className={cn(
                                                        "bg-[#1E62FF] hover:bg-blue-600 text-white rounded-full font-bold shadow-lg shadow-blue-500/25 active:scale-95 transition-all outline-none cursor-pointer",
                                                        isWidget ? "px-5 py-1.5 text-[11.5px]" : "px-8 py-2 text-[13px]"
                                                    )}
                                                >
                                                    Accept
                                                </button>
                                            </div>
                                        </div>
                                    );
                                }
                            }
                            return <MessageInput
                                onSend={handleSendMessage}
                                onSendVoice={handleSendVoice}
                                isWidget={isWidget}
                                chatId={chatId}
                                replyingTo={replyingTo}
                                onCancelReply={() => setReplyingTo(null)}
                            />;
                        })()
                    )}
                </div>


            </div>
            {/* ── Modals portaled to root ── */}
            {mounted && createPortal(
                <>
                    {/* Exit Community Modal */}
                    <AnimatePresence>
                        {showExitCommunityModal && (
                            <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
                                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={() => setShowExitCommunityModal(false)} />
                                <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white dark:bg-[#111] w-full max-w-sm rounded-[28px] shadow-2xl overflow-hidden relative z-10 flex flex-col p-6">
                                    <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Exit Community?</h3>
                                    <p className="text-slate-500 text-[14px] mb-6">Are you sure you want to leave this community? You will be removed from all groups and will no longer receive messages.</p>
                                    
                                    <div className="flex justify-end gap-3 mt-4">
                                        <button onClick={() => setShowExitCommunityModal(false)} className="px-6 py-2.5 rounded-full font-bold text-slate-500 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">Cancel</button>
                                        <button onClick={handleLeaveCommunity} className="px-6 py-2.5 rounded-full font-bold text-white bg-red-500 hover:bg-red-600 transition-colors shadow-[0_4px_12px_rgba(239,68,68,0.25)]">Exit</button>
                                    </div>
                                </motion.div>
                            </div>
                        )}
                    </AnimatePresence>

                    {/* Add Member Modal */}
                    <AnimatePresence>
                        {showAddMemberModal && (
                            <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
                                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={() => setShowAddMemberModal(false)} />
                                <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white dark:bg-[#111] w-full max-w-sm rounded-[28px] shadow-2xl overflow-hidden relative z-10 flex flex-col p-6">
                                    <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Add Member</h3>
                                    <p className="text-slate-500 text-[14px] mb-4">Search for users to add to the community.</p>
                                    
                                    <div className="relative mb-4">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <Search className="h-4 w-4 text-slate-400" />
                                        </div>
                                        <input
                                            type="text"
                                            className="block w-full pl-10 pr-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl leading-5 bg-slate-50 dark:bg-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 sm:text-sm transition duration-150 ease-in-out text-slate-800 dark:text-slate-200"
                                            placeholder="Search by name or email..."
                                            value={addMemberQuery}
                                            onChange={(e) => handleSearchUsers(e.target.value)}
                                        />
                                    </div>

                                    <div className="max-h-60 overflow-y-auto space-y-2 mb-4">
                                        {isSearchingMembers ? (
                                            <div className="flex justify-center p-4">
                                                <Loader2 className="w-5 h-5 text-slate-400 animate-spin" />
                                            </div>
                                        ) : addMemberResults.length > 0 ? (
                                            addMemberResults.map((user) => (
                                                <div key={user._id} className="flex items-center justify-between p-2 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-lg">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                                                            {user.profileImage ? (
                                                                <img src={user.profileImage} alt={user.name} className="w-full h-full object-cover" />
                                                            ) : (
                                                                <div className="w-full h-full flex items-center justify-center text-slate-500 font-medium">
                                                                    {user.name?.charAt(0).toUpperCase()}
                                                                </div>
                                                            )}
                                                        </div>
                                                        <div>
                                                            <div className="font-medium text-slate-800 dark:text-slate-200 text-sm">{user.name}</div>
                                                            <div className="text-xs text-slate-500">{user.email}</div>
                                                        </div>
                                                    </div>
                                                    <button onClick={() => handleAddMember(user._id)} className="p-2 rounded-full bg-blue-50 text-blue-600 hover:bg-blue-100 dark:bg-blue-500/10 dark:text-blue-400 dark:hover:bg-blue-500/20 transition-colors">
                                                        <UserPlus size={16} />
                                                    </button>
                                                </div>
                                            ))
                                        ) : addMemberQuery ? (
                                            <div className="text-center text-slate-500 text-sm py-4">No users found</div>
                                        ) : null}
                                    </div>
                                    
                                    <div className="flex justify-end gap-3 mt-4">
                                        <button onClick={() => setShowAddMemberModal(false)} className="px-6 py-2.5 rounded-full font-bold text-slate-500 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">Close</button>
                                    </div>
                                </motion.div>
                            </div>
                        )}
                    </AnimatePresence>

                    {/* Mute Modal */}
                    <AnimatePresence>
                        {showMuteModal && (
                            <div className="fixed inset-0 z-9999 flex items-center justify-center p-4">
                                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={() => setShowMuteModal(false)} />
                                <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white dark:bg-[#111] w-full max-w-sm rounded-[28px] shadow-2xl overflow-hidden relative z-10 flex flex-col p-6">
                                    <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Mute notifications</h3>
                                    <p className="text-slate-500 text-[14px] mb-6">Other participants will not see that you muted this chat. You will still be notified if you are mentioned.</p>
                                    <div className="space-y-3 mb-8">
                                        {[
                                            { label: '8 hours', value: 8 },
                                            { label: '1 week', value: 168 },
                                            { label: 'Always', value: 0 }
                                        ].map((option) => (
                                            <button
                                                key={option.label}
                                                onClick={() => {
                                                    muteChat(chatId, option.value);
                                                    setShowMuteModal(false);
                                                }}
                                                className="w-full p-4 rounded-2xl bg-slate-50 dark:bg-white/5 hover:bg-slate-100 dark:hover:bg-white/10 text-left font-bold text-slate-800 dark:text-slate-200 transition-colors flex items-center justify-between group cursor-pointer"
                                            >
                                                <span>{option.label}</span>
                                                <div className="w-5 h-5 rounded-full border-2 border-slate-300 dark:border-slate-700 group-hover:border-[#1E62FF] transition-colors" />
                                            </button>
                                        ))}
                                    </div>
                                    <div className="flex justify-end gap-3 mt-4">
                                        <button onClick={() => setShowMuteModal(false)} className="px-6 py-2.5 rounded-full font-bold text-slate-500 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">Cancel</button>
                                    </div>
                                </motion.div>
                            </div>
                        )}
                    </AnimatePresence>

                    {/* Disappearing Modal */}
                    <AnimatePresence>
                        {showDisappearingModal && (
                            <div className="fixed inset-0 z-9999 flex items-center justify-center p-4">
                                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={() => setShowDisappearingModal(false)} />
                                <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white dark:bg-[#111] w-full max-w-sm rounded-[28px] shadow-2xl overflow-hidden relative z-10 flex flex-col p-6">
                                    <div className="flex flex-col items-center text-center mb-6">
                                        <div className="w-16 h-16 bg-blue-50 dark:bg-blue-500/10 rounded-full flex items-center justify-center mb-4">
                                            <Hourglass className="text-blue-600 dark:text-blue-400" size={32} />
                                        </div>
                                        <h3 className="text-xl font-bold text-slate-900 dark:text-white">Disappearing messages</h3>
                                        <p className="text-slate-500 text-[14px] mt-2">When enabled, new messages will disappear from this chat after the selected duration. Anyone in the chat can change this setting.</p>
                                    </div>
                                    <div className="grid grid-cols-2 gap-3 mb-8">
                                        {[
                                            { label: '1 day', value: 86400 },
                                            { label: '7 days', value: 604800 },
                                            { label: '90 days', value: 7776000 },
                                            { label: 'Off', value: 0 }
                                        ].map((option) => {
                                            const isSelected = (singleChat?.chat as any)?.settings?.disappearingMessages?.duration === option.value || (!((singleChat?.chat as any)?.settings?.disappearingMessages?.enabled) && option.value === 0);
                                            return (
                                                <button
                                                    key={option.label}
                                                    onClick={() => {
                                                        updateDisappearingMessages(chatId, option.value > 0, option.value);
                                                        setShowDisappearingModal(false);
                                                    }}
                                                    className={cn(
                                                        "p-4 rounded-2xl font-bold transition-all border cursor-pointer",
                                                        isSelected 
                                                            ? "bg-blue-50 border-blue-500 text-blue-600 dark:bg-blue-500/20 dark:border-blue-400 dark:text-blue-400" 
                                                            : "bg-slate-50 dark:bg-white/5 text-slate-800 dark:text-slate-200 border-transparent hover:border-blue-200 dark:hover:border-blue-500/30 hover:text-blue-600 dark:hover:text-blue-400"
                                                    )}
                                                >
                                                    {option.label}
                                                </button>
                                            );
                                        })}
                                    </div>
                                    <div className="flex justify-end gap-3 mt-4">
                                        <button onClick={() => setShowDisappearingModal(false)} className="px-6 py-2.5 rounded-full font-bold text-slate-500 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">Close</button>
                                    </div>
                                </motion.div>
                            </div>
                        )}
                    </AnimatePresence>

                    {/* Forward Modal */}
                    <AnimatePresence>
                        {showForwardModal && (
                            <div className="fixed inset-0 z-9999 flex items-center justify-center p-4">
                                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={() => setShowForwardModal(false)} />
                                <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white dark:bg-[#111] w-full max-w-md rounded-[28px] shadow-2xl overflow-hidden relative z-10 flex flex-col max-h-[80vh]">
                                    <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                                        <h3 className="text-xl font-bold text-slate-900 dark:text-white">Forward to</h3>
                                        <button onClick={() => setShowForwardModal(false)} className="p-2 hover:bg-slate-100 dark:hover:bg-white/10 rounded-full transition-colors">
                                            <X size={20} className="text-slate-500" />
                                        </button>
                                    </div>
                                    <ScrollArea className="flex-1 overflow-y-auto">
                                        <div className="p-2">
                                            {chats.map((chat: any) => {
                                                const id = chat._id || chat.id;
                                                const isSelected = forwardTargets.includes(id);
                                                const chatType = chat.type || (chat.chat as any)?.type;
                                                const isGroup = chat.isGroup || chatType === "group" || chatType === "community_group" || chatType === "announcement";
                                                const communityOfGroup = chat.communityId || (chat.chat as any)?.communityId;
                                                const name = isGroup
                                                    ? (chatType === "announcement" && communityOfGroup?.name) ? communityOfGroup.name : (chat.name || (chat.chat as any)?.name || "Group")
                                                    : (() => {
                                                        const other = chat.participants?.find((p: any) => p.userId?._id?.toString() !== currentUserId?.toString());
                                                        const u = other?.userId || chat.userId;
                                                        return [u?.firstName, u?.lastName].filter(Boolean).join(" ") || u?.name || "User";
                                                    })();
                                                const avatar = isGroup
                                                    ? (chat.avatar || (chat.chat as any)?.avatar)
                                                    : (() => {
                                                        const other = chat.participants?.find((p: any) => p.userId?._id?.toString() !== currentUserId?.toString());
                                                        const me = chat.participants?.find((p: any) => p.userId?._id?.toString() === currentUserId?.toString());
                                                        const u = other?.userId || me?.userId || chat.userId;
                                                        return u?.avatar || u?.avatarUrl || u?.image;
                                                    })();

                                                return (
                                                    <button
                                                        key={id}
                                                        onClick={() => {
                                                            setForwardTargets(prev =>
                                                                prev.includes(id) ? prev.filter(tid => tid !== id) : [...prev, id]
                                                            );
                                                        }}
                                                        className={cn(
                                                            "w-full flex items-center gap-3 p-3 rounded-2xl transition-all duration-200",
                                                            isSelected ? "bg-blue-50 dark:bg-blue-500/10" : "hover:bg-slate-50 dark:hover:bg-white/5"
                                                        )}
                                                    >
                                                        <div className="w-11 h-11 rounded-[16px] bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 overflow-hidden">
                                                            {avatar ? (
                                                                <img src={avatar} className="w-full h-full object-cover" />
                                                            ) : (
                                                                <span className="text-sm font-bold text-slate-500">{name.charAt(0)}</span>
                                                            )}
                                                        </div>
                                                        <div className="flex-1 text-left">
                                                            <p className={cn("font-bold text-[15px]", isSelected ? "text-blue-600 dark:text-blue-400" : "text-slate-900 dark:text-slate-100")}>{name}</p>
                                                            <p className="text-xs text-slate-500">{isGroup ? "Group" : "Contact"}</p>
                                                        </div>
                                                        <div className={cn(
                                                            "w-5 h-5 rounded-full border flex items-center justify-center transition-all duration-200",
                                                            isSelected
                                                                ? "bg-blue-600 border-blue-600 text-white scale-110"
                                                                : "border-slate-300 dark:border-slate-700 bg-transparent"
                                                        )}>
                                                            {isSelected && <Check size={12} strokeWidth={4} />}
                                                        </div>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </ScrollArea>
                                    <div className="p-6 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                                        <button
                                            disabled={forwardTargets.length === 0 || isForwarding}
                                            onClick={confirmForward}
                                            className="px-10 py-3 rounded-full font-bold bg-[#1E62FF] text-white shadow-lg shadow-blue-500/20 active:scale-95 transition-all disabled:opacity-30 flex items-center gap-2"
                                        >
                                            {isForwarding ? <Loader2 size={20} className="animate-spin" /> : "Forward"}
                                        </button>
                                    </div>
                                </motion.div>
                            </div>
                        )}
                    </AnimatePresence>

                    {/* Report Modal */}
                    <AnimatePresence>
                        {showReportModal && (
                            <div className="fixed inset-0 z-9999 flex items-center justify-center p-4">
                                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowReportModal(false)} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
                                <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="relative w-full max-w-md bg-white dark:bg-[#111] rounded-[32px] shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-800 flex flex-col">
                                    <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                                        <h3 className="text-xl font-bold text-slate-900 dark:text-white">Report {isGroup ? "Group" : "User"}</h3>
                                        <button onClick={() => setShowReportModal(false)} className="p-2 hover:bg-slate-100 dark:hover:bg-white/10 rounded-full cursor-pointer">
                                            <X size={20} />
                                        </button>
                                    </div>
                                    <div className="p-6 space-y-4">
                                        <div className="space-y-2">
                                            <label className="text-sm font-semibold text-slate-500 dark:text-slate-400">Reason</label>
                                            <div className="relative">
                                                <select
                                                    value={reportReason}
                                                    onChange={(e) => setReportReason(e.target.value)}
                                                    className="w-full bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-slate-800 rounded-2xl px-4 py-3 pr-10 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all font-medium appearance-none cursor-pointer"
                                                >
                                                    <option value="" className="text-slate-400 dark:bg-slate-900">Select a reason</option>
                                                    <option value="Spam" className="dark:bg-slate-900">Spam</option>
                                                    <option value="Harassment" className="dark:bg-slate-900">Harassment</option>
                                                    <option value="Inappropriate Content" className="dark:bg-slate-900">Inappropriate Content</option>
                                                    <option value="Hate Speech" className="dark:bg-slate-900">Hate Speech</option>
                                                    <option value="Other" className="dark:bg-slate-900">Other</option>
                                                </select>
                                                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 dark:text-slate-500">
                                                    <ChevronDown size={18} />
                                                </div>
                                            </div>
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-sm font-semibold text-slate-500 dark:text-slate-400">Description (Optional)</label>
                                            <textarea
                                                value={reportDescription}
                                                onChange={(e) => setReportDescription(e.target.value)}
                                                placeholder="Provide more details about the issue..."
                                                className="w-full bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-slate-800 rounded-2xl px-4 py-3 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all min-h-[120px] resize-none font-medium"
                                            />
                                        </div>
                                    </div>
                                    <div className="p-6 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-3">
                                        <button onClick={() => setShowReportModal(false)} className="px-6 py-2.5 rounded-full font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/5 transition-all cursor-pointer">Cancel</button>
                                        <button
                                            onClick={handleReport}
                                            disabled={!reportReason || isSubmittingReport}
                                            className="px-8 py-2.5 rounded-full font-bold bg-red-500 text-white shadow-lg shadow-red-500/20 active:scale-95 transition-all disabled:opacity-30 disabled:pointer-events-none flex items-center gap-2 cursor-pointer"
                                        >
                                            {isSubmittingReport ? <Loader2 size={18} className="animate-spin" /> : "Submit Report"}
                                        </button>
                                    </div>
                                </motion.div>
                            </div>
                        )}
                    </AnimatePresence>

                    {/* Clear Chat Modal */}
                    <AnimatePresence>
                        {showClearChatModal && (
                            <div className="fixed inset-0 z-9999 flex items-center justify-center p-4">
                                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowClearChatModal(false)} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
                                <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="relative w-full max-w-sm bg-white dark:bg-[#111] rounded-[32px] shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-800 flex flex-col text-center">
                                    <div className="p-8 space-y-4">
                                        <div className="w-16 h-16 bg-red-100 dark:bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-2">
                                            <Eraser size={32} className="text-red-500" />
                                        </div>
                                        <h3 className="text-xl font-bold text-slate-900 dark:text-white">Clear Chat?</h3>
                                        <p className="text-slate-500 dark:text-slate-400 leading-relaxed font-medium">
                                            Are you sure you want to clear this chat? This action cannot be undone and will delete all messages for you.
                                        </p>
                                    </div>
                                    <div className="p-6 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2">
                                        <button
                                            onClick={() => {
                                                setShowClearChatModal(false);
                                                clearChat(chatId);
                                            }}
                                            className="w-full py-3.5 rounded-2xl font-bold bg-red-500 text-white shadow-lg shadow-red-500/20 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
                                        >
                                            Clear Chat
                                        </button>
                                        <button onClick={() => setShowClearChatModal(false)} className="w-full py-3.5 rounded-2xl font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/5 transition-all cursor-pointer">Cancel</button>
                                    </div>
                                </motion.div>
                            </div>
                        )}
                    </AnimatePresence>

                    {/* Block Modal */}
                    <AnimatePresence>
                        {showBlockModal && (
                            <div className="fixed inset-0 z-9999 flex items-center justify-center p-4">
                                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowBlockModal(false)} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
                                <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="relative w-full max-w-sm bg-white dark:bg-[#111] rounded-[32px] shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-800 flex flex-col text-center">
                                    <div className="p-8 space-y-4">
                                        <div className="w-16 h-16 bg-red-100 dark:bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-2">
                                            <UserX size={32} className="text-red-500" />
                                        </div>
                                        <h3 className="text-xl font-bold text-slate-900 dark:text-white">{isThisUserBlocked ? "Unblock" : "Block"} {fullName}?</h3>
                                        <p className="text-slate-500 dark:text-slate-400 leading-relaxed font-medium">
                                            {isThisUserBlocked
                                                ? "You will be able to receive messages and calls from this user again."
                                                : "Blocked contacts will no longer be able to send you messages. This action is irreversible unless you unblock them."
                                            }
                                        </p>
                                    </div>
                                    <div className="p-6 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2">
                                        <button
                                            onClick={handleBlock}
                                            disabled={isSubmittingBlock}
                                            className="w-full py-3.5 rounded-2xl font-bold bg-red-500 text-white shadow-lg shadow-red-500/20 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
                                        >
                                            {isSubmittingBlock ? <Loader2 size={20} className="animate-spin" /> : `${isThisUserBlocked ? "Unblock" : "Block"} ${fullName}`}
                                        </button>
                                        <button onClick={() => setShowBlockModal(false)} className="w-full py-3.5 rounded-2xl font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/5 transition-all cursor-pointer">Cancel</button>
                                    </div>
                                </motion.div>
                            </div>
                        )}
                    </AnimatePresence>
                </>,
                document.body
            )}

            {/* Info Modal */}
            <AnimatePresence>
                {isInfoModalOpen && (
                    <ContactInfoPanel
                        chatId={chatId}
                        asModal={true}
                        onClose={() => setIsInfoModalOpen(false)}
                    />
                )}
            </AnimatePresence>


            {/* ── Create Group Modal ── */}
            <AnimatePresence>
                {isCreateGroupModalOpen && (
                    <>
                        <div className="fixed inset-0 z-90" onClick={() => setIsCreateGroupModalOpen(false)} />
                        <div className="absolute top-16 right-4 z-100 flex flex-col pointer-events-none">
                            <motion.div
                                initial={{ scale: 0.95, opacity: 0, y: -20 }}
                                animate={{ scale: 1, opacity: 1, y: 0 }}
                                exit={{ scale: 0.95, opacity: 0, y: -20 }}
                                className="relative w-full max-w-[360px] bg-white dark:bg-[#111] rounded-[24px] overflow-hidden shadow-2xl border border-slate-100 dark:border-slate-800 z-10 pointer-events-auto"
                                style={{ height: '500px' }}
                            >
                                <div className="h-full flex flex-col">
                                    <div className="flex-1 overflow-hidden">
                                        <CreateGroupPanel
                                            initialParticipants={!isGroup && !isSelf && displayUser ? [{
                                                _id: displayUser._id || displayUser.id,
                                                name: [displayUser.firstName, displayUser.lastName].filter(Boolean).join(" ") || displayUser.name || "User",
                                                avatar: displayUser.avatar,
                                                email: displayUser.email
                                            }] : []}
                                            onClose={() => setIsCreateGroupModalOpen(false)}
                                            embedded={true}
                                        />
                                    </div>
                                </div>
                            </motion.div>
                        </div>
                    </>
                )}
            </AnimatePresence>
            <ScheduleMeetingModal
                isOpen={showScheduleMeeting}
                onClose={() => setShowScheduleMeeting(false)}
                initialParticipants={initialMeetingParticipants}
                initialTitle={initialMeetingTitle}
                conversationId={chatId}
            />

        </div>
    );
}
