
"use client";

import { useEffect, useState, useMemo, useRef } from "react";
import { useChat } from "@/hooks/chat/useChat";
import { useSession } from "next-auth/react";
import { useE2EE } from "@/providers/e2ee/E2EEProvider";
import { useRouter, usePathname } from "next/navigation";
import { Search, Video, SquarePen, CheckCheck, Clock, CheckCircle2, Loader2, BellOff, Timer, Megaphone, MailOpen, Pin, Heart, SlidersHorizontal, X, MessageCircle, Users2, CalendarDays, ChevronLeft, Users, MessageSquare, FileText, Link as LinkIcon, Image as ImageIcon, Mic } from "lucide-react";
import { cn } from "@/lib/utils";
import { useDebounceValue } from "usehooks-ts";
import { useSearchParamState } from "@/hooks/useSearchParamState";
import { AiSearchIndicator } from "@/components/ui/AiSearchIndicator";
import { motion, AnimatePresence } from "framer-motion";
import GroupAvatarCollage from "./GroupAvatarCollage";
import { useChatSocket } from "@/context/ChatSocketContext";
import { useInView } from "react-intersection-observer";
import { formatLastMessagePreview } from "@/utils/messagePreview";

// ─── Skeleton ──────────────────────────────────────────────────────────────────
const SkeletonRow = ({ i = 0 }: { i?: number }) => (
    <div className="flex items-center gap-3 px-4 py-3 animate-pulse">
        <div className="w-13 h-13 rounded-2xl bg-slate-100 dark:bg-slate-800/60 shrink-0" style={{ width: 52, height: 52 }} />
        <div className="flex-1 min-w-0 space-y-2">
            <div className="h-3 rounded-full bg-slate-100 dark:bg-slate-800/60" style={{ width: `${55 + (i % 3) * 15}%` }} />
            <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800/60" style={{ width: `${40 + (i % 4) * 10}%` }} />
        </div>
    </div>
);

const ChatListSkeleton = () => (
    <div className="space-y-1">
        {[...Array(6)].map((_, i) => <SkeletonRow key={i} i={i} />)}
    </div>
);

const UserSearchSkeleton = () => (
    <div className="space-y-1">
        {[...Array(4)].map((_, i) => <SkeletonRow key={i} i={i} />)}
    </div>
);

// ─── Time formatter ─────────────────────────────────────────────────────────────
const formatTime = (dateStr: string): string => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / 86400000);
    if (diffDays === 0) return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 7) return date.toLocaleDateString([], { weekday: "short" });
    return date.toLocaleDateString([], { month: "short", day: "numeric" });
};



// ─── Chat list item ────────────────────────────────────────────────────────────
const ChatListItem = ({ chat, currentUserId, onClick, isActive, index }: any) => {
    const [imgError, setImgError] = useState(false);
    const { isUserOnline, getPresence } = useChatSocket();
    const { togglePin } = useChat();

    const meInChat = chat.participants?.find((p: any) => p.userId?._id?.toString() === currentUserId?.toString());
    const isPinned = !!meInChat?.isPinned;

    const isGroup = chat.isGroup || chat.type === "group" || chat.type === "community_group" || chat.type === "announcement";
    let rawName = chat.name || "Chat";
    if (chat.type === "announcement" && chat.communityId?.name) {
        rawName = chat.communityId.name;
    }
    let name = rawName.length > 25 ? rawName.slice(0, 25) + "..." : rawName;
    let avatar: string | null = null;

    // Check online status for direct chats
    let isOnline = false;

    if (!isGroup && chat.participants) {
        const other = chat.participants.find(
            (p: any) => p.userId?._id?.toString() !== currentUserId?.toString()
        );
        const me = chat.participants.find(
            (p: any) => p.userId?._id?.toString() === currentUserId?.toString()
        );

        if (other) {
            const u = other.userId;
            const full = [u?.firstName, u?.lastName].filter(Boolean).join(" ");
            const rawOtherName = full || u?.name || "User";
            name = rawOtherName.length > 40 ? rawOtherName.slice(0, 40) + "..." : rawOtherName;
            avatar = u?.avatar || null;
        } else if (me) {
            // Self chat
            const u = me.userId;
            const full = [u?.firstName, u?.lastName].filter(Boolean).join(" ");
            const baseName = full || u?.name || "You";
            name = (baseName.length > 25 ? baseName.slice(0, 25) + "..." : baseName) + " (You)";
            avatar = u?.avatar || null;
        }

        // Set isOnline based on the other participant's ID
        const otherId = other?.userId?._id?.toString() || other?.userId?.toString();
        if (otherId) {
            isOnline = isUserOnline(otherId);
        }
    }

    // Presence state for color differentiation
    const otherUserIdObj = !isGroup && chat.participants
        ? chat.participants.find((p: any) => {
            const u = p.userId;
            const uid = typeof u === 'object' ? u?._id?.toString() : u?.toString();
            return uid && currentUserId && uid !== currentUserId.toString();
        })?.userId
        : null;
    const otherUserId = otherUserIdObj
        ? (typeof otherUserIdObj === 'object' ? (otherUserIdObj as any)._id?.toString() : otherUserIdObj.toString())
        : null;
    const otherPresence = otherUserId ? getPresence(otherUserId) : null;
    const isAway = otherPresence?.status === 'away';

    const lastMsg = chat.lastMessage;

    const me = chat.participants?.find((p: any) => p.userId?._id?.toString() === currentUserId?.toString());
    const participantUnread = me?.unreadCount || 0;
    const unread: number = chat.unreadCount !== undefined ? chat.unreadCount : participantUnread;
    const hasUnread = unread > 0;
    const time = lastMsg?.createdAt ? formatTime(lastMsg.createdAt) : "";

    const isMuted = !!me?.mutedUntil && new Date(me.mutedUntil) > new Date();
    const isDisappearing = !!chat.settings?.disappearingMessages?.enabled;

    const senderId = lastMsg?.senderId?._id?.toString() ?? lastMsg?.senderId?.toString();
    const isMine = !!lastMsg && senderId === currentUserId?.toString();

    let preview: React.ReactNode = "No messages yet";
    if (lastMsg) {
        const formatted = formatLastMessagePreview(lastMsg);
        preview = (
            <span className="flex items-center gap-1 truncate w-full">
                {isMine && <span className="shrink-0">You:</span>}
                <span className="truncate flex-1 min-w-0 flex items-center gap-1">
                    {formatted.icon}
                    {formatted.text}
                </span>
            </span>
        );
    }


    // Determine status for the ticks: for groups, it's only 'read' if ALL other participants have read it
    const otherParticipants = chat.participants?.filter((p: any) =>
        (p.userId?._id?.toString() ?? p.userId?.toString()) !== currentUserId?.toString()
    ) || [];

    const isReadByAll = lastMsg && otherParticipants.length > 0 && otherParticipants.every((p: any) => {
        const pId = p.userId?._id?.toString() ?? p.userId?.toString();
        return lastMsg.readBy?.some((r: any) =>
            (r.userId?._id?.toString() ?? r.userId?.toString()) === pId
        );
    });

    const msgStatus = isReadByAll ? "read" :
        (lastMsg?.status === "sent" || lastMsg?._id) ? "delivered" : "pending";

    // Chat invitation pending state
    const isPending = !isGroup && chat.status === 'pending';
    const amCreator = isPending && chat.createdBy?.toString() === currentUserId?.toString();

    let displayPreview = preview;
    if (isPending) {
        displayPreview = amCreator ? '🕐 Waiting for acceptance...' : '📩 Sent you a message request';
    }

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, delay: Math.min(index * 0.03, 0.3) }}
            onClick={onClick}
            className={cn(
                "flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors duration-150 rounded-2xl mx-2",
                isActive
                    ? "bg-blue-50 dark:bg-slate-800/80"
                    : "hover:bg-slate-50 dark:hover:bg-slate-800/40"
            )}
        >
            {/* Avatar */}
            <div className="relative shrink-0">
                {isGroup ? (
                    (chat.avatar || (chat.type === "announcement" && chat.communityId?.avatar)) ? (
                        <div
                            className="rounded-2xl bg-slate-200 dark:bg-slate-800 flex items-center justify-center overflow-hidden ring-2 ring-white dark:ring-slate-900"
                            style={{ width: 52, height: 52 }}
                        >
                            <img
                                src={chat.avatar || chat.communityId?.avatar}
                                alt={name}
                                className="w-full h-full object-cover"
                                referrerPolicy="no-referrer"
                            />
                        </div>
                    ) : chat.type === "announcement" ? (
                        <div
                            className="rounded-2xl bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center overflow-hidden ring-2 ring-white dark:ring-slate-900 text-blue-600 dark:text-blue-400"
                            style={{ width: 52, height: 52 }}
                        >
                            <Megaphone size={24} />
                        </div>
                    ) : (
                        <GroupAvatarCollage participants={chat.participants || []} size={52} className="rounded-2xl" />
                    )
                ) : (
                    <div
                        className="rounded-2xl bg-linear-to-br from-slate-200 to-slate-300 dark:from-slate-700 dark:to-slate-600 flex items-center justify-center overflow-hidden ring-2 ring-white dark:ring-slate-900"
                        style={{ width: 52, height: 52 }}
                    >
                        {avatar && !imgError ? (
                            <img src={avatar} alt={name} className="w-full h-full object-cover" referrerPolicy="no-referrer" onError={() => setImgError(true)} />
                        ) : (
                            <span className="text-lg font-bold text-slate-500 dark:text-slate-300">
                                {name.charAt(0).toUpperCase()}
                            </span>
                        )}
                    </div>
                )}
                {/* Status Indicators */}
                {isOnline && (
                    <span className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white dark:border-slate-900 z-10
                        ${isAway ? 'bg-amber-400' : 'bg-emerald-500'}`} />
                )}
                {hasUnread && !isOnline && (
                    <span className="absolute -top-1 -left-1 w-4 h-4 rounded-full bg-violet-400 border-2 border-white dark:border-slate-900 z-10" />
                )}
                {hasUnread && isOnline && (
                    <span className="absolute -top-1 -left-1 w-4 h-4 rounded-full bg-violet-400 border-2 border-white dark:border-slate-900 z-10" />
                )}
            </div>

            {/* Text */}
            <div className="flex-1 min-w-0">
                {/* Row 1: name + time */}
                <div className="flex items-center justify-between gap-1 mb-0.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                        <h4 className={cn(
                            "font-bold truncate",
                            hasUnread
                                ? "text-slate-900 dark:text-white text-[15px]"
                                : "text-slate-800 dark:text-slate-200 text-[14px]"
                        )}>
                            {name}
                        </h4>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 ml-1 group/pin">
                        {/* Pin toggle button */}
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                togglePin(chat._id);
                            }}
                            suppressHydrationWarning
                            className={cn(
                                "items-center justify-center w-6 h-6 rounded-full transition-colors",
                                isPinned ? "flex text-red-500" : "hidden group-hover:flex text-slate-300 hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
                            )}
                        >
                            <Heart size={11} className={cn(isPinned && "fill-red-500")} />
                        </button>

                        {!isPending && (
                            <span className={cn(
                                "text-[11px] font-semibold block group-hover/pin:hidden",
                                hasUnread ? "text-violet-500" : "text-slate-400 dark:text-slate-500"
                            )}>
                                {time}
                            </span>
                        )}

                        {isMuted && <BellOff size={11} className="text-slate-400" />}
                        {isDisappearing && <Timer size={11} className="text-blue-500" />}
                        {isPending && (
                            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 dark:bg-amber-500 animate-pulse shrink-0 inline-block" />
                        )}
                    </div>
                </div>

                {/* Row 2: preview + status */}
                <div className="flex items-center justify-between gap-1.5 mt-0.5">
                    <p className={cn(
                        "text-[13px] truncate flex-1 leading-snug",
                        isPending
                            ? "text-amber-500 dark:text-amber-400 font-medium italic"
                            : hasUnread
                                ? "text-slate-700 dark:text-slate-300 font-medium"
                                : "text-slate-400 dark:text-slate-500"
                    )}>
                        {displayPreview}
                    </p>

                    {/* Status indicator */}
                    {hasUnread ? (
                        <span className="shrink-0 min-w-[20px] h-5 px-1.5 rounded-full bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400 text-[11px] font-extrabold flex items-center justify-center">
                            {unread > 99 ? "99+" : unread}
                        </span>
                    ) : isMine && lastMsg ? (
                        msgStatus === "read" ? (
                            <CheckCheck size={14} className="shrink-0 text-blue-500" />
                        ) : msgStatus === "delivered" ? (
                            <CheckCheck size={14} className="shrink-0 text-slate-400 dark:text-slate-500" />
                        ) : (
                            <Clock size={13} className="shrink-0 text-amber-400" />
                        )
                    ) : null}
                </div>
            </div>
        </motion.div>
    );
};

// ─── User result item (search) ─────────────────────────────────────────────────
const UserListItem = ({ user, onClick, isLoading, index, currentUserId }: any) => {
    const { isUserOnline, getPresence } = useChatSocket();
    const [imgError, setImgError] = useState(false);
    const isOnline = isUserOnline(user._id);
    const presence = getPresence(user._id);
    const isAway = presence.status === 'away';
    const isMe = user._id === currentUserId;
    const full = [user.firstName, user.lastName].filter(Boolean).join(" ") || user.name || "User";
    const name = isMe ? `${full} (You)` : full;
    return (
        <motion.div
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.22, delay: index * 0.05, ease: "easeOut" }}
            onClick={isLoading ? undefined : onClick}
            className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-2xl mx-2 transition-colors",
                isLoading ? "opacity-60 cursor-wait" : "cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40"
            )}
        >
            <div className="relative shrink-0" style={{ width: 52, height: 52 }}>
                <div className="w-full h-full rounded-2xl bg-slate-200 dark:bg-slate-700 flex items-center justify-center overflow-hidden ring-2 ring-white dark:ring-slate-900">
                    {isLoading ? (
                        <Loader2 size={18} className="animate-spin text-blue-500" />
                    ) : user.avatar && !imgError ? (
                        <img src={user.avatar} alt={full} className="w-full h-full object-cover" referrerPolicy="no-referrer" onError={() => setImgError(true)} />
                    ) : (
                        <span className="text-lg font-bold text-slate-500 dark:text-slate-300">
                            {full.charAt(0).toUpperCase()}
                        </span>
                    )}
                </div>
                {/* Online Indicator - outside overflow-hidden so it's not clipped */}
                {isOnline && (
                    <span className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white dark:border-slate-900 z-10
                        ${isAway ? 'bg-amber-400' : 'bg-emerald-500'}`} />
                )}
            </div>
            <div className="flex-1 min-w-0">
                <h4 className="font-bold text-[14px] text-slate-900 dark:text-slate-100 truncate">{name}</h4>
                <p className="text-[12px] text-slate-400 dark:text-slate-500 truncate mt-0.5">
                    {isLoading ? "Opening chat…" : isMe ? "Save messages, notes or save items to yourself" : (user.username ? `@${user.username}` : "")}
                </p>
            </div>
        </motion.div>
    );
};

// ─── Main component ────────────────────────────────────────────────────────────
export default function ChatList({ className }: { className?: string }) {
    const router = useRouter();
    const pathname = usePathname();
    const { data: session } = useSession();
    const currentUserId = session?.user ? ((session.user as any).id || (session.user as any)._id || (session.user as any).userId) : null;
    const { decryptConversation } = useE2EE();

    const {
        chats,
        fetchChats,
        isChatsLoading,
        users,
        searchUsers,
        isUsersLoading,
        createChat,
        fetchMoreChats,
        hasMoreChats,
        isFetchingMoreChats,
        currentFilter,
        setFilter,
        setNewMessageModalOpen
    } = useChat();

    const { value: searchQuery, setValue: setSearchQuery } = useSearchParamState({ param: "q", debounceMs: 400 });
    const [debouncedSearch, setSearchQueryDebounced] = useDebounceValue(searchQuery, 400);
    const [creatingForUserId, setCreatingForUserId] = useState<string | null>(null);
    const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

    // Track pathname to reset search when navigating back from a chat to the list
    const prevPathname = useRef(pathname);
    useEffect(() => {
        // If we were in a sub-page (like a chat) and moved back to the main list
        if (prevPathname.current !== pathname && pathname === "/dashboard/messages") {
            setSearchQuery("");
            setFilter("all");
        }
        prevPathname.current = pathname;
    }, [pathname, setFilter]);

    const [hoveredFilter, setHoveredFilter] = useState<string | null>(null);
    const [hoverStyle, setHoverStyle] = useState({ left: 0, width: 0, opacity: 0 });
    const [activeStyle, setActiveStyle] = useState({ left: 0, width: 0, opacity: 0 });
    const filterRefs = useRef<{ [key: string]: HTMLButtonElement | null }>({});
    const filterContainerRef = useRef<HTMLDivElement>(null);

    // Update active pill position
    useEffect(() => {
        if (!currentFilter) return;
        const currentRef = filterRefs.current[currentFilter];
        if (currentRef) {
            const { offsetLeft, offsetWidth } = currentRef;
            setActiveStyle({ left: offsetLeft, width: offsetWidth, opacity: 1 });
        }
    }, [currentFilter, hoveredFilter]);

    // Update hover pill position
    useEffect(() => {
        if (hoveredFilter) {
            const currentRef = filterRefs.current[hoveredFilter];
            if (currentRef) {
                const { offsetLeft, offsetWidth } = currentRef;
                setHoverStyle({ left: offsetLeft, width: offsetWidth, opacity: 1 });
            }
        } else {
            setHoverStyle(prev => ({ ...prev, opacity: 0 }));
        }
    }, [hoveredFilter]);

    // Filter and display chats based on currentFilter with deduplication
    const displayChats = useMemo(() => {
        const seenIds = new Set<string>();
        const uniqueRaw: any[] = [];
        for (const chat of (chats || [])) {
            const cid = (chat._id || chat.id)?.toString();
            if (cid && !seenIds.has(cid)) {
                seenIds.add(cid);
                uniqueRaw.push(chat);
            }
        }

        const seenParticipants = new Map<string, any>();
        const deduplicatedChats: any[] = [];
        for (const chat of uniqueRaw) {
            if (chat.isGroup || chat.type === 'group' || (chat.participants && chat.participants.length > 2) || chat.freelanceOrderId) {
                deduplicatedChats.push(chat);
            } else {
                const other = chat.participants?.find((p: any) => {
                    const u = p.userId;
                    const uid = typeof u === 'object' ? (u?._id || u?.id)?.toString() : u?.toString();
                    return uid && currentUserId && uid !== currentUserId.toString();
                });
                const otherId = typeof other?.userId === 'object' ? (other?.userId?._id || other?.userId?.id)?.toString() : other?.userId?.toString();
                if (otherId) {
                    if (seenParticipants.has(otherId)) continue;
                    seenParticipants.set(otherId, chat);
                }
                deduplicatedChats.push(chat);
            }
        }

        if (currentFilter === 'groups') {
            return deduplicatedChats.filter((chat: any) =>
                chat.isGroup === true ||
                String(chat.isGroup) === 'true' ||
                chat.type === 'group' ||
                chat.type === 'community_group' ||
                chat.type === 'announcement' ||
                chat.type === 'channel' ||
                !!chat.groupMetadata ||
                (Array.isArray(chat.participants) && chat.participants.filter((p: any) => p.userId).length > 2)
            );
        }
        if (currentFilter === 'unread') {
            return deduplicatedChats.filter((chat: any) => {
                const me = chat.participants?.find((p: any) => {
                    const pId = typeof p.userId === 'object' ? (p.userId?._id || p.userId?.id)?.toString() : p.userId?.toString();
                    return pId && currentUserId && pId === currentUserId.toString();
                });
                const unread = chat.unreadCount ?? me?.unreadCount ?? 0;
                return unread > 0;
            });
        }
        if (currentFilter === 'favorites') {
            return deduplicatedChats.filter((chat: any) => chat.isFavorited || chat.isPinned);
        }
        return deduplicatedChats;
    }, [chats, currentFilter, currentUserId]);

    // Grouped local search results (Production-ready categorization)
    const searchGroups = useMemo(() => {
        const query = debouncedSearch.trim().toLowerCase();
        if (!query) return null;

        const groups = {
            chats: [] as any[],
            groupChats: [] as any[],
            messages: [] as any[],
            files: [] as any[],
            links: [] as any[]
        };

        displayChats.forEach(chat => {
            const nameMatch = (chat.name || "").toLowerCase().includes(query) ||
                chat.participants?.some((p: any) => {
                    const u = p.userId;
                    if (!u || typeof u !== 'object' || u._id === currentUserId) return false;
                    const full = [u.firstName, u.lastName].filter(Boolean).join(" ").toLowerCase();
                    return full.includes(query) || (u.username || "").toLowerCase().includes(query);
                });

            const content = (chat.lastMessage?.content || "").toLowerCase();
            const messageMatch = content.includes(query);

            // Check for links (simple regex or includes)
            const hasLink = (content.includes('http') || content.includes('www.')) && messageMatch;

            // Check for files (attachments)
            const attachments = chat.lastMessage?.attachments || [];
            const hasFile = attachments.length > 0 &&
                (attachments.some((a: any) => (a.name || "").toLowerCase().includes(query)) || messageMatch);

            if (nameMatch) {
                if (chat.type === 'group' || chat.participants?.length > 2) {
                    groups.groupChats.push(chat);
                } else {
                    groups.chats.push(chat);
                }
            } else if (hasFile) {
                groups.files.push(chat);
            } else if (hasLink) {
                groups.links.push(chat);
            } else if (messageMatch) {
                groups.messages.push(chat);
            }
        });

        return groups;
    }, [displayChats, debouncedSearch, currentUserId]);

    const hasAnyLocalResults = searchGroups && (
        searchGroups.chats.length > 0 ||
        searchGroups.groupChats.length > 0 ||
        searchGroups.messages.length > 0 ||
        searchGroups.files.length > 0 ||
        searchGroups.links.length > 0
    );

    const { ref: loadMoreRef, inView } = useInView({
        threshold: 0,
        rootMargin: '100px',
    });

    useEffect(() => {
        if (inView && hasMoreChats && !isFetchingMoreChats && !searchQuery) {
            if (currentUserId && decryptConversation) {
                fetchMoreChats((conv) => decryptConversation(conv, currentUserId));
            } else {
                fetchMoreChats();
            }
        }
    }, [inView, hasMoreChats, isFetchingMoreChats, fetchMoreChats, searchQuery, currentUserId, decryptConversation]);

    useEffect(() => {
        if (currentUserId && decryptConversation) {
            fetchChats(undefined, (conv) => decryptConversation(conv, currentUserId));
        } else {
            fetchChats();
        }
    }, [fetchChats, currentUserId, decryptConversation]);

    useEffect(() => {
        if (debouncedSearch) searchUsers(debouncedSearch);
    }, [debouncedSearch, searchUsers]);

    const handleChatClick = (id: string) => {
        router.push(`/dashboard/messages/${id}`);
    };

    const handleUserClick = async (userId: string) => {
        if (creatingForUserId) return;
        setCreatingForUserId(userId);
        try {
            const chat = await createChat(userId);
            if (chat) {
                router.push(`/dashboard/messages/${chat._id}`);
            }
        } finally { setCreatingForUserId(null); }
    };

    const isSearching = !!searchQuery;
    const isSearchPending = isSearching && (isUsersLoading || searchQuery !== debouncedSearch);

    return (
        <div className={cn("flex flex-col h-full min-h-0 bg-transparent shadow-none z-10", className)}>

            {/* ══ MOBILE HEADER ══ */}
            <div className="md:hidden flex items-center justify-between px-4 pt-5 pb-3">
                <h1 className="text-[24px] font-extrabold text-slate-900 dark:text-white tracking-tight">Messages</h1>
                <div className="flex items-center gap-2">
                    {/* Meet button */}
                        <button
                            onClick={() => setIsRoomModalOpen(true)}
                            suppressHydrationWarning
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-semibold transition-colors cursor-pointer"
                        >
                        <Video size={14} />
                        Meet
                    </button>
                    {/* New chat */}
                    <button
                        onClick={() => setNewMessageModalOpen(true)}
                        suppressHydrationWarning
                        className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer"
                    >
                        <SquarePen size={15} className="text-slate-600 dark:text-slate-300" />
                    </button>
                    {/* Filter toggle */}
                    <button
                        onClick={() => setIsMobileFilterOpen(v => !v)}
                        suppressHydrationWarning
                        className={cn(
                            "w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer",
                            isMobileFilterOpen
                                ? "bg-blue-100 dark:bg-blue-900/40 text-blue-600"
                                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                        )}
                        aria-label="Filter conversations"
                    >
                        <SlidersHorizontal size={15} />
                    </button>
                </div>
            </div>

            {/* ══ MOBILE SEARCH ══ */}
            <div className="md:hidden px-4 pb-3">
                <div className="relative">
                    <Search size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                    <input
                        type="text"
                        placeholder="Search conversations"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        suppressHydrationWarning
                        className="w-full pl-10 pr-10 py-2.5 bg-slate-100 dark:bg-slate-800/60 rounded-full text-[13px] text-slate-700 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 outline-none focus:ring-2 focus:ring-blue-500/40 transition-all"
                    />
                    {searchQuery && (
                        <button
                            onClick={() => setSearchQuery("")}
                            suppressHydrationWarning
                            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                        >
                            <X size={14} />
                        </button>
                    )}
                </div>
                <AiSearchIndicator label="AI-powered chat search" />
            </div>

            {/* ══ MOBILE NAV TABS: Chat / Communities / Calendar ══ */}
            {!isMobileFilterOpen && !isSearching && (
                <div className="md:hidden px-4 pb-3">
                    <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-1">
                        {[
                            { id: 'chat', label: 'Chat', Icon: MessageCircle, path: '/dashboard/messages', isActive: true },
                            { id: 'communities', label: 'Communities', Icon: Users2, path: '/dashboard/communities', isActive: false },
                            { id: 'meet', label: 'Meet', Icon: Video, path: '/dashboard/meet', isActive: false },
                            { id: 'calendar', label: 'Calendar', Icon: CalendarDays, path: '/dashboard/calendar', isActive: false },
                            { id: 'activity', label: 'Activity', Icon: Timer, path: '/dashboard/activity', isActive: false },
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => router.push(tab.path)}
                                suppressHydrationWarning
                                className={cn(
                                    "flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-bold transition-all duration-200 whitespace-nowrap",
                                    tab.isActive
                                        ? "bg-linear-to-r from-[#1E62FF] to-[#D659FF] text-white shadow-md shadow-blue-500/20 cursor-default"
                                        : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                                )}
                            >
                                <tab.Icon size={14} />
                                <span>{tab.label}</span>
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* ══ MOBILE FILTER PILLS (shown when filter icon is tapped) ══ */}
            {isMobileFilterOpen && !isSearching && (
                <div className="md:hidden px-4 pb-3">
                    <div
                        ref={filterContainerRef}
                        className="relative flex items-center p-1 bg-white/50 dark:bg-slate-900/40 backdrop-blur-md rounded-full overflow-x-auto no-scrollbar border border-slate-200/60 dark:border-slate-800/60"
                        onMouseLeave={() => setHoveredFilter(null)}
                    >
                        {/* Sliding Hover Background */}
                        <div
                            className="absolute top-1 bottom-1 bg-slate-200/50 dark:bg-slate-800/50 rounded-full transition-all duration-300 ease-out pointer-events-none"
                            style={{ left: hoverStyle.left, width: hoverStyle.width, opacity: hoverStyle.opacity }}
                        />
                        {/* Sliding Active Background */}
                        <div
                            className="absolute top-1 bottom-1 bg-linear-to-r from-[#1E62FF] to-[#D659FF] rounded-full transition-all duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] pointer-events-none"
                            style={{ left: activeStyle.left, width: activeStyle.width, opacity: activeStyle.opacity }}
                        />
                        {[
                            { id: 'all', label: 'All' },
                            { id: 'groups', label: 'Groups' },
                            { id: 'unread', label: 'Unread' },
                            { id: 'favorites', label: 'Favorites' }
                        ].map((f) => {
                            const isActive = currentFilter === f.id;
                            return (
                                <button
                                    key={f.id}
                                    ref={(el) => { filterRefs.current[f.id] = el }}
                                    onClick={() => { setFilter(f.id as any); setIsMobileFilterOpen(false); }}
                                    onMouseEnter={() => setHoveredFilter(f.id)}
                                    suppressHydrationWarning
                                    className={cn(
                                        "relative z-10 px-4 py-1.5 rounded-full text-[12px] font-bold transition-colors duration-300 cursor-pointer whitespace-nowrap select-none",
                                        isActive ? "text-white" : "text-slate-500 dark:text-slate-400"
                                    )}
                                >
                                    {f.label}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* ══ MOBILE active filter badge (when filter is not 'all' and panel is closed) ══ */}
            {!isMobileFilterOpen && currentFilter !== 'all' && !isSearching && (
                <div className="md:hidden px-4 pb-2 flex items-center gap-2">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">Filtering by:</span>
                    <span className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-[11px] font-bold">
                        {currentFilter.charAt(0).toUpperCase() + currentFilter.slice(1)}
                        <button onClick={() => setFilter('all')} suppressHydrationWarning className="ml-1 cursor-pointer">
                            <X size={10} />
                        </button>
                    </span>
                </div>
            )}


            {/* ══ DESKTOP HEADER ══ */}
            <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, ease: "easeOut" }}
                className="hidden md:block px-5 pt-6 pb-3"
            >
                <div className="flex items-center justify-between mb-4">
                    <h1 className="text-[26px] font-extrabold text-slate-900 dark:text-white tracking-tight">
                        Messages
                    </h1>
                    <div className="flex items-center gap-2">
                        {/* Meet pill button */}
                        <button
                            onClick={() => setIsRoomModalOpen(true)}
                            suppressHydrationWarning
                            className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-semibold transition-colors cursor-pointer"
                        >
                            <Video size={15} />
                            Meet
                        </button>
                        {/* Edit / New Group button */}
                        <button
                            onClick={() => setNewMessageModalOpen(true)}
                            suppressHydrationWarning
                            className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center transition-colors cursor-pointer"
                            title="New message"
                        >
                            <SquarePen size={16} className="text-slate-600 dark:text-slate-300" />
                        </button>
                    </div>
                </div>

                {/* ── Search bar ── */}
                <div className="relative">
                    <Search
                        size={15}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                    />
                    <input
                        type="text"
                        placeholder="Search conversations"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        suppressHydrationWarning
                        className="w-full pl-10 pr-10 py-2.5 bg-slate-100 dark:bg-slate-800/60 rounded-full text-[13px] text-slate-700 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 outline-none focus:ring-2 focus:ring-blue-500/40 transition-all"
                    />
                    {searchQuery && (
                        <button
                            onClick={() => setSearchQuery("")}
                            suppressHydrationWarning
                            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                        >
                            <X size={14} />
                        </button>
                    )}
                </div>
                <AiSearchIndicator label="AI-powered chat search" />

                {/* ── Filters ── */}
                {!isSearching && (
                    <div
                        ref={filterContainerRef}
                        className="relative flex items-center gap-1 mt-3 overflow-x-auto no-scrollbar"
                        onMouseLeave={() => setHoveredFilter(null)}
                    >
                        {/* Sliding Hover Background */}
                        <div
                            className="absolute top-1 bottom-1 bg-slate-200/50 dark:bg-slate-800/50 rounded-full transition-all duration-300 ease-out pointer-events-none"
                            style={{
                                left: hoverStyle.left,
                                width: hoverStyle.width,
                                opacity: hoverStyle.opacity,
                            }}
                        />

                        {/* Sliding Active Background */}
                        <div
                            className="absolute top-1 bottom-1 bg-linear-to-r from-[#1E62FF] to-[#D659FF] rounded-full transition-all duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] pointer-events-none"
                            style={{
                                left: activeStyle.left,
                                width: activeStyle.width,
                                opacity: activeStyle.opacity,
                            }}
                        />

                        {[
                            { id: 'all', label: 'All' },
                            { id: 'groups', label: 'Groups' },
                            { id: 'unread', label: 'Unread' },
                            { id: 'favorites', label: 'Favorites' }
                        ].map((f) => {
                            const isActive = currentFilter === f.id;
                            return (
                                <button
                                    key={f.id}
                                    ref={(el) => { filterRefs.current[f.id] = el }}
                                    onClick={() => setFilter(f.id as any)}
                                    onMouseEnter={() => setHoveredFilter(f.id)}
                                    suppressHydrationWarning
                                    className={cn(
                                        "relative z-10 px-5 py-1.5 rounded-full text-[12px] font-bold transition-colors duration-300 cursor-pointer whitespace-nowrap select-none",
                                        isActive ? "text-white" : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                                    )}
                                >
                                    {f.label}
                                </button>
                            );
                        })}
                    </div>
                )}
            </motion.div>

            {/* ── Divider ── */}
            <div className="h-px bg-slate-100 dark:bg-slate-800 mx-5 mb-1" />


            {/* ── List area ── */}
            <div className="flex-1 min-h-0 overflow-y-auto chat-scrollbar py-2" data-lenis-prevent="true">

                <AnimatePresence>
                    {isChatsLoading && chats.length === 0 && !isSearching ? (
                        <motion.div key="chat-skeleton" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                            <ChatListSkeleton />
                        </motion.div>

                    ) : isSearching ? (
                        <div className="space-y-4">
                            {/* Grouped Local Results */}
                            {searchGroups && (
                                <>
                                    {/* Recent Chats Section */}
                                    {searchGroups.chats.length > 0 && (
                                        <motion.div key="section-chats" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                                            <div className="px-5 py-2">
                                                <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Recent Chats</h3>
                                            </div>
                                            {searchGroups.chats.map((chat: any, i: number) => (
                                                <ChatListItem
                                                    key={`search-dm-${chat._id}`}
                                                    chat={chat}
                                                    index={i}
                                                    currentUserId={currentUserId}
                                                    onClick={() => handleChatClick(chat._id)}
                                                    isActive={pathname === `/dashboard/messages/${chat._id}`}
                                                />
                                            ))}
                                        </motion.div>
                                    )}

                                    {/* Groups Section */}
                                    {searchGroups.groupChats.length > 0 && (
                                        <motion.div key="section-groups" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-4">
                                            <div className="px-5 py-2 flex items-center gap-2">
                                                <Users size={12} className="text-slate-400" />
                                                <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Groups</h3>
                                            </div>
                                            {searchGroups.groupChats.map((chat: any, i: number) => (
                                                <ChatListItem
                                                    key={`search-group-${chat._id}`}
                                                    chat={chat}
                                                    index={i}
                                                    currentUserId={currentUserId}
                                                    onClick={() => handleChatClick(chat._id)}
                                                    isActive={pathname === `/dashboard/messages/${chat._id}`}
                                                />
                                            ))}
                                        </motion.div>
                                    )}

                                    {/* Messages Section */}
                                    {searchGroups.messages.length > 0 && (
                                        <motion.div key="section-messages" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-4">
                                            <div className="px-5 py-2 flex items-center gap-2">
                                                <MessageSquare size={12} className="text-slate-400" />
                                                <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Messages</h3>
                                            </div>
                                            {searchGroups.messages.map((chat: any, i: number) => (
                                                <ChatListItem
                                                    key={`search-msg-${chat._id}`}
                                                    chat={chat}
                                                    index={i}
                                                    currentUserId={currentUserId}
                                                    onClick={() => handleChatClick(chat._id)}
                                                    isActive={pathname === `/dashboard/messages/${chat._id}`}
                                                />
                                            ))}
                                        </motion.div>
                                    )}

                                    {/* Files Section */}
                                    {searchGroups.files.length > 0 && (
                                        <motion.div key="section-files" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-4">
                                            <div className="px-5 py-2 flex items-center gap-2">
                                                <FileText size={12} className="text-slate-400" />
                                                <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Files</h3>
                                            </div>
                                            {searchGroups.files.map((chat: any, i: number) => (
                                                <ChatListItem
                                                    key={`search-file-${chat._id}`}
                                                    chat={chat}
                                                    index={i}
                                                    currentUserId={currentUserId}
                                                    onClick={() => handleChatClick(chat._id)}
                                                    isActive={pathname === `/dashboard/messages/${chat._id}`}
                                                />
                                            ))}
                                        </motion.div>
                                    )}

                                    {/* Links Section */}
                                    {searchGroups.links.length > 0 && (
                                        <motion.div key="section-links" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-4">
                                            <div className="px-5 py-2 flex items-center gap-2">
                                                <LinkIcon size={12} className="text-slate-400" />
                                                <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Links</h3>
                                            </div>
                                            {searchGroups.links.map((chat: any, i: number) => (
                                                <ChatListItem
                                                    key={`search-link-${chat._id}`}
                                                    chat={chat}
                                                    index={i}
                                                    currentUserId={currentUserId}
                                                    onClick={() => handleChatClick(chat._id)}
                                                    isActive={pathname === `/dashboard/messages/${chat._id}`}
                                                />
                                            ))}
                                        </motion.div>
                                    )}

                                    {hasAnyLocalResults && <div className="h-px bg-slate-100 dark:bg-slate-800 mx-5 my-4" />}
                                </>
                            )}

                            {/* Global Users Search */}
                            {isSearchPending ? (
                                <motion.div key="search-skeleton" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                                    <div className="px-5 py-2">
                                        <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">People</h3>
                                    </div>
                                    <UserSearchSkeleton />
                                </motion.div>
                            ) : (users.length === 0 && !hasAnyLocalResults) ? (
                                <motion.div
                                    key="no-results"
                                    initial={{ opacity: 0, scale: 0.95 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    className="flex flex-col items-center justify-center py-20 px-8 text-center"
                                >
                                    <div className="w-16 h-16 bg-slate-50 dark:bg-slate-800/50 rounded-3xl flex items-center justify-center mb-6">
                                        <Search size={32} className="text-slate-300 dark:text-slate-600" />
                                    </div>
                                    <h3 className="text-[17px] font-bold text-slate-900 dark:text-white mb-2">
                                        No results found
                                    </h3>
                                    <p className="text-[13px] text-slate-500 dark:text-slate-400 mb-2 max-w-[220px] leading-relaxed">
                                        We couldn't find anything matching "{searchQuery}"
                                    </p>
                                    <p className="text-[12px] text-slate-400 dark:text-slate-500">
                                        Try checking for typos or search for someone else.
                                    </p>
                                </motion.div>
                            ) : (
                                <motion.div key="users-list" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                                    {users.length > 0 && (
                                        <div className="px-5 py-2">
                                            <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">People</h3>
                                        </div>
                                    )}
                                    {users.map((user: any, i: number) => (
                                        <UserListItem
                                            key={user._id}
                                            user={user}
                                            index={i}
                                            onClick={() => handleUserClick(user._id)}
                                            isLoading={creatingForUserId === user._id}
                                            currentUserId={currentUserId}
                                        />
                                    ))}
                                </motion.div>
                            )}
                        </div>

                    ) : displayChats.length === 0 ? (
                        <motion.div
                            key="no-chats"
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="flex flex-col items-center justify-center py-20 px-8 text-center"
                        >
                            <div className="w-16 h-16 bg-slate-50 dark:bg-slate-800/50 rounded-3xl flex items-center justify-center mb-6">
                                <Video size={32} className="text-slate-300 dark:text-slate-600" />
                            </div>
                            <h3 className="text-[17px] font-bold text-slate-900 dark:text-white mb-2">
                                {currentFilter === 'unread' ? 'Clean inbox!' :
                                    currentFilter === 'favorites' ? 'No favorites yet' :
                                        currentFilter === 'groups' ? 'No groups' :
                                            'No conversations'}
                            </h3>
                            <p className="text-[13px] text-slate-500 dark:text-slate-400 mb-8 max-w-[220px] leading-relaxed">
                                {currentFilter === 'unread' ? "You've caught up with all your messages." :
                                    currentFilter === 'favorites' ? "Add your important chats to favorites to see them here." :
                                        currentFilter === 'groups' ? "You haven't joined or created any groups." :
                                            "Start a new conversation to see it appear here."}
                            </p>

                            {currentFilter !== 'all' && (
                                <button
                                    onClick={() => setFilter('all')}
                                    suppressHydrationWarning
                                    className="px-6 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-[13px] font-bold rounded-full transition-all cursor-pointer active:scale-95"
                                >
                                    Back to All
                                </button>
                            )}
                        </motion.div>
                    ) : (
                        <motion.div key="chats-list" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                            {displayChats.map((chat: any, i: number) => (
                                <ChatListItem
                                    key={chat._id}
                                    chat={chat}
                                    index={i}
                                    currentUserId={currentUserId}
                                    onClick={() => handleChatClick(chat._id)}
                                    isActive={pathname === `/dashboard/messages/${chat._id}`}
                                />
                            ))}

                            {/* Infinite Scroll Sentinel */}
                            {hasMoreChats && (
                                <div
                                    ref={loadMoreRef}
                                    className="py-6 flex justify-center items-center"
                                >
                                    {isFetchingMoreChats ? (
                                        <div className="w-full flex flex-col">
                                            <SkeletonRow i={0} />
                                            <SkeletonRow i={1} />
                                        </div>
                                    ) : (
                                        <div className="h-10 w-full" />
                                    )}
                                </div>
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
}
