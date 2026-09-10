"use client";

import React, { useState } from "react";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import UserAvatar from '@/components/ui/UserAvatar';
import { formatLastMessagePreview } from "@/utils/messagePreview";
import { Archive, Briefcase, MessageSquare, Search, SlidersHorizontal, ChevronRight, Inbox, Mail, Star, Check } from "lucide-react";
import { toast } from "sonner";

interface Conversation {
    _id: string;
    type: string;
    name?: string;
    freelanceStatus?: string; // 'archived' | 'moved_to_workroom' | null
    participants: { userId: { _id: string; name: string; firstName?: string; lastName?: string; avatar?: string } | string }[];
    lastMessage?: {
        content: string;
        createdAt: string;
        senderId: string;
    };
    unreadCount?: number;
}

interface ConversationListProps {
    conversations: Conversation[];
    selectedId: string | null;
    onSelect: (id: string) => void;
    loading: boolean;
    activeTab?: "general" | "workroom";
}

// Custom short time formatter (4:32 PM, 2:18 PM, Mon, Sun, etc.)
const formatShortTime = (dateStr?: string) => {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfYesterday = new Date(startOfToday);
    startOfYesterday.setDate(startOfYesterday.getDate() - 1);
    
    if (date >= startOfToday) {
        return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    }
    if (date >= startOfYesterday) {
        return "Yesterday";
    }
    
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    if (diffDays < 7) {
        return date.toLocaleDateString([], { weekday: 'short' });
    }
    
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};

// ─── Helper to extract participant ID reliably regardless of backend schema variation ───
const getParticipantUserId = (p: any): string | null => {
    if (!p) return null;
    if (typeof p === 'string') return p;
    if (p._id) return p._id.toString();
    if (p.id) return p.id.toString();
    if (p.userId) {
        if (typeof p.userId === 'string') return p.userId;
        if (p.userId._id) return p.userId._id.toString();
        if (p.userId.id) return p.userId.id.toString();
    }
    if (p.user) {
        if (typeof p.user === 'string') return p.user;
        if (p.user._id) return p.user._id.toString();
        if (p.user.id) return p.user.id.toString();
    }
    return null;
};

const getOtherParticipantId = (conv: Conversation, currentUserId?: string): string | null => {
    if (!conv) return null;
    const curIdStr = currentUserId?.toString();

    // Check recipient field
    if ((conv as any).recipient) {
        const r = (conv as any).recipient;
        const rid = typeof r === 'object' ? (r._id || r.id)?.toString() : r?.toString();
        if (rid && rid !== curIdStr) return rid;
    }

    // Check participants array
    if (Array.isArray(conv.participants)) {
        for (const p of conv.participants) {
            const uid = getParticipantUserId(p);
            if (uid && curIdStr && uid !== curIdStr) {
                return uid;
            }
        }
    }
    return null;
};

// ─── Single row item matching reference design ────────────────────────────────
const ConversationRowItem = ({
    conv,
    currentUserId,
    isSelected,
    isStarred,
    isArchived: isArchivedProp,
    isUnread,
    onSelect,
}: {
    conv: Conversation;
    currentUserId: string | undefined;
    isSelected: boolean;
    isStarred?: boolean;
    isArchived?: boolean;
    isUnread?: boolean;
    onSelect: (id: string) => void;
}) => {
    const pathname = usePathname();
    const isSeller = pathname?.startsWith('/seller');
    const isArchived = typeof isArchivedProp === "boolean" ? isArchivedProp : conv.freelanceStatus === "archived";
    const isWorkroom = conv.type === "workroom_chat" || !!(conv as any).freelanceOrderId;
    const orderObj = typeof (conv as any).freelanceOrderId === "object" ? (conv as any).freelanceOrderId : null;
    const orderTitle = orderObj?.title || orderObj?.gigTitle || orderObj?.projectTitle || (conv as any).projectTitle || (conv as any).gigTitle || (conv as any).orderTitle || null;
    const rawOrderId = typeof (conv as any).freelanceOrderId === "string" ? (conv as any).freelanceOrderId : orderObj?._id?.toString();
    const orderIdShort = rawOrderId ? rawOrderId.slice(-4).toUpperCase() : null;

    const otherParticipantId = getOtherParticipantId(conv, currentUserId);
    const other = conv.participants?.find(p => {
        const uid = getParticipantUserId(p);
        return uid && currentUserId && uid !== currentUserId.toString();
    });
    const otherObj = (other?.userId || (other as any)?.user || other) as any;
    const firstName = otherObj?.firstName || "";
    const lastName = otherObj?.lastName || "";
    const personFullName = firstName || lastName ? `${firstName} ${lastName}`.trim() : (otherObj?.name || (conv as any).recipient?.name || "");

    const companyName = isSeller
        ? (otherObj?.companyName ||
           otherObj?.employerData?.companyName ||
           otherObj?.clientProfile?.companyName ||
           (conv as any).recipient?.companyName ||
           (conv as any).companyName ||
           orderObj?.clientId?.companyName ||
           orderObj?.client?.companyName ||
           orderObj?.clientProfile?.companyName ||
           "")
        : "";

    const participantName = isSeller
        ? (companyName || personFullName || "User")
        : (personFullName || (typeof otherObj === "object" ? (otherObj?.name || (conv as any).recipient?.name) : "") || "Freelancer");

    const displayName =
        conv.type === "group"
            ? (conv.name || "Group")
            : isWorkroom
            ? orderTitle
                ? `${participantName} • ${orderTitle}`
                : orderIdShort
                ? `${participantName} • Order #${orderIdShort}`
                : `${participantName} • Workroom`
            : participantName;

    const avatarUrl = isSeller
        ? (otherObj?.sellerAvatar ||
           otherObj?.companyLogo ||
           otherObj?.employerData?.companyLogo ||
           otherObj?.clientProfile?.companyLogo ||
           (conv as any).recipient?.companyLogo ||
           orderObj?.clientId?.companyLogo ||
           orderObj?.clientProfile?.companyLogo ||
           otherObj?.avatar ||
           otherObj?.profileImage ||
           (conv as any).recipient?.avatar ||
           (conv as any).recipient?.profileImage ||
           orderObj?.clientId?.avatar ||
           (conv as any).avatar ||
           "")
        : (otherObj?.sellerAvatar ||
           otherObj?.avatar ||
           otherObj?.profileImage ||
           (conv as any).recipient?.avatar ||
           (conv as any).recipient?.profileImage ||
           orderObj?.clientId?.avatar ||
           (conv as any).avatar ||
           "");

    const lastMsg = conv.lastMessage;
    const unread = Boolean(isUnread || (conv.unreadCount && conv.unreadCount > 0));

    return (
        <button
            id={`conv-row-${conv._id}`}
            onClick={() => onSelect(conv._id)}
            className={`
                w-full flex items-center justify-between gap-3 p-3 rounded-md transition-all duration-150 text-left border cursor-pointer font-plus-jakarta
                ${isSelected
                    ? "bg-[#E5F0FF] dark:bg-blue-950/70 border-[#99C2FF] dark:border-blue-900/60 shadow-2xs"
                    : isArchived
                    ? "opacity-60 hover:opacity-90 hover:bg-slate-50 dark:hover:bg-zinc-900 border-transparent"
                    : "bg-transparent hover:bg-slate-50/90 dark:hover:bg-zinc-900/90 border-transparent"
                }
            `}
        >
            {/* Left: Avatar with Online/Status Indicator */}
            <div className="relative shrink-0">
                <UserAvatar
                    src={avatarUrl}
                    name={participantName}
                    size="sm"
                    shape="circle"
                    className="w-11 h-11 border border-slate-200/80 dark:border-zinc-800 shadow-2xs"
                />
                {/* Status Dot */}
                <span className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 border-2 border-white dark:border-zinc-950 rounded-full ${
                    isSelected ? "bg-[#0066FF]" : isWorkroom ? "bg-emerald-500" : "bg-[#0066FF]"
                }`} />
            </div>

            {/* Middle: Content */}
            <div className="flex-1 min-w-0 pr-1">
                {/* Top Row: Name + Category Pill Tag */}
                <div className="flex items-center gap-2 mb-0.5">
                    <h4 className={`font-semibold text-sm truncate tracking-tight ${
                        isSelected
                            ? "text-slate-900 dark:text-white font-bold"
                            : isArchived ? "text-slate-400 dark:text-zinc-500" : "text-slate-900 dark:text-white"
                    }`}>
                        {displayName}
                    </h4>

                    {/* Inline Tag Pill (General in blue wash / Workroom in blue) */}
                    {isWorkroom ? (
                        <span className="shrink-0 px-2 py-0.5 rounded-md bg-blue-100/70 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300 text-[10.5px] font-semibold">
                            Workroom
                        </span>
                    ) : (
                        <span className="shrink-0 px-2 py-0.5 rounded-md bg-[#E5F0FF] dark:bg-blue-950/70 text-[#0066FF] dark:text-[#3385FF] text-[10.5px] font-semibold">
                            General
                        </span>
                    )}
                </div>

                {/* Message Snippet */}
                <div className="flex items-center gap-1">
                    {isArchived && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] text-amber-600 font-bold shrink-0">
                            <Archive size={9} />
                        </span>
                    )}
                    <p className={`text-xs truncate font-medium ${
                        isArchived
                            ? "text-slate-400 italic"
                            : isSelected
                            ? "text-slate-600 dark:text-zinc-300"
                            : "text-slate-500 dark:text-zinc-400"
                    }`}>
                        {isArchived && !lastMsg
                            ? "Conversation archived"
                            : formatLastMessagePreview(lastMsg as any).text}
                    </p>
                </div>
            </div>

            {/* Right: Timestamp, Star & Unread Dot */}
            <div className="flex flex-col items-end justify-between gap-1.5 shrink-0 min-h-[38px]">
                {lastMsg && (
                    <span className="text-[11.5px] font-semibold text-slate-400 dark:text-zinc-500 tabular-nums">
                        {formatShortTime(lastMsg.createdAt)}
                    </span>
                )}
                <div className="flex items-center gap-1">
                    {isStarred && (
                        <Star size={13} className="fill-amber-400 text-amber-400 shrink-0" />
                    )}
                    {unread && (
                        <span className="w-2.5 h-2.5 rounded-full bg-[#0066FF] dark:bg-[#3385FF] shadow-2xs animate-pulse" />
                    )}
                </div>
            </div>
        </button>
    );
};

// ─── Main list component ──────────────────────────────────────────────────────
export default function ConversationList({
    conversations,
    selectedId,
    onSelect,
    loading,
    activeTab,
}: ConversationListProps) {
    const pathname = usePathname();
    const isSeller = pathname?.startsWith('/seller');
    const { data: session } = useSession();
    const currentUserId = session?.user
        ? ((session.user as any).id || (session.user as any)._id || (session.user as any).userId)
        : undefined;

    const [search, setSearch] = useState("");
    const [subFilter, setSubFilter] = useState<"all" | "unread" | "active">("all");
    const [filterType, setFilterType] = useState<"all" | "unread" | "starred" | "archived">("all");
    const [showFilterMenu, setShowFilterMenu] = useState(false);
    const filterMenuRef = React.useRef<HTMLDivElement>(null);

    const [starredIds, setStarredIds] = useState<Set<string>>(new Set());
    const [archivedIds, setArchivedIds] = useState<Set<string>>(new Set());
    const [unarchivedIds, setUnarchivedIds] = useState<Set<string>>(new Set());
    const [unreadIds, setUnreadIds] = useState<Set<string>>(new Set());

    // Sync starred, archived and unread chat IDs from localStorage and window events
    const syncFlags = React.useCallback(() => {
        try {
            const starredRaw = localStorage.getItem("freelance_starred_chats");
            const starredList: string[] = starredRaw ? JSON.parse(starredRaw) : [];
            setStarredIds(new Set(starredList));

            const archivedRaw = localStorage.getItem("freelance_archived_chats");
            const archivedList: string[] = archivedRaw ? JSON.parse(archivedRaw) : [];
            setArchivedIds(new Set(archivedList));

            const unarchivedRaw = localStorage.getItem("freelance_unarchived_chats");
            const unarchivedList: string[] = unarchivedRaw ? JSON.parse(unarchivedRaw) : [];
            setUnarchivedIds(new Set(unarchivedList));

            const unreadRaw = localStorage.getItem("freelance_unread_chats");
            const unreadList: string[] = unreadRaw ? JSON.parse(unreadRaw) : [];
            setUnreadIds(new Set(unreadList));
        } catch (e) {
            console.error("Error reading chat flags", e);
        }
    }, []);

    const getIsArchived = React.useCallback((c: Conversation) => {
        const cid = c._id?.toString();
        if (cid && unarchivedIds.has(cid)) return false;
        if (cid && archivedIds.has(cid)) return true;
        return Boolean((c as any).isArchived || c.freelanceStatus === 'archived');
    }, [archivedIds, unarchivedIds]);

    React.useEffect(() => {
        syncFlags();
        window.addEventListener("chat-starred-changed", syncFlags);
        window.addEventListener("chat-archived-changed", syncFlags);
        window.addEventListener("chat-unread-changed", syncFlags);
        return () => {
            window.removeEventListener("chat-starred-changed", syncFlags);
            window.removeEventListener("chat-archived-changed", syncFlags);
            window.removeEventListener("chat-unread-changed", syncFlags);
        };
    }, [syncFlags]);

    React.useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (filterMenuRef.current && !filterMenuRef.current.contains(e.target as Node)) {
                setShowFilterMenu(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // 1. Deduplicate by _id and merge duplicate threads for identical participants/orders
    const deduplicatedList = React.useMemo(() => {
        if (!Array.isArray(conversations) || conversations.length === 0) return [];

        const seenIds = new Set<string>();
        const uniqueRaw: Conversation[] = [];

        // First pass: remove exact duplicate _id entries
        for (const c of conversations) {
            const cid = (c._id || (c as any).id)?.toString();
            if (cid && !seenIds.has(cid)) {
                seenIds.add(cid);
                uniqueRaw.push(c);
            }
        }

        // Track participants who already have a thread containing real messages
        const participantsWithMessages = new Set<string>();
        uniqueRaw.forEach(c => {
            if (c.lastMessage && (c.lastMessage.content || (c.lastMessage as any).type)) {
                const oid = getOtherParticipantId(c, currentUserId);
                if (oid) participantsWithMessages.add(oid);
            }
        });

        // Second pass: group by workroom order or participant and collapse duplicate/ghost chats
        const groups = new Map<string, Conversation[]>();

        for (const c of uniqueRaw) {
            const isWorkroom = c.type === "workroom_chat" || !!(c as any).freelanceOrderId;
            const orderId = typeof (c as any).freelanceOrderId === "object"
                ? (c as any).freelanceOrderId?._id?.toString()
                : (c as any).freelanceOrderId?.toString();

            const otherId = getOtherParticipantId(c, currentUserId);

            let key: string;
            if (isWorkroom) {
                key = orderId
                    ? `workroom_order_${orderId}`
                    : (otherId ? `workroom_user_${otherId}` : `workroom_conv_${c._id || (c as any).id}`);
            } else {
                key = otherId ? `direct_user_${otherId}` : `direct_conv_${c._id || (c as any).id}`;
            }

            if (!groups.has(key)) {
                groups.set(key, []);
            }
            groups.get(key)!.push(c);
        }

        const result: Conversation[] = [];

        groups.forEach((convsInGroup, key) => {
            const otherId = getOtherParticipantId(convsInGroup[0], currentUserId);
            const convsWithMsgs = convsInGroup.filter(c => !!(c.lastMessage && (c.lastMessage.content || (c.lastMessage as any).type)));

            if (convsWithMsgs.length > 0) {
                // Sort by last message date descending and pick the latest active one
                convsWithMsgs.sort((a, b) => {
                    const timeA = new Date(a.lastMessage?.createdAt || (a as any).updatedAt || 0).getTime();
                    const timeB = new Date(b.lastMessage?.createdAt || (b as any).updatedAt || 0).getTime();
                    return timeB - timeA;
                });
                result.push(convsWithMsgs[0]);
            } else {
                // If this group has NO messages, ONLY keep a draft if this participant doesn't already have another active message thread
                if (!otherId || !participantsWithMessages.has(otherId)) {
                    convsInGroup.sort((a, b) => {
                        const timeA = new Date((a as any).updatedAt || (a as any).createdAt || 0).getTime();
                        const timeB = new Date((b as any).updatedAt || (b as any).createdAt || 0).getTime();
                        return timeB - timeA;
                    });
                    if (convsInGroup[0]) {
                        result.push(convsInGroup[0]);
                    }
                }
            }
        });

        // Final sort by last activity date descending
        result.sort((a, b) => {
            const timeA = new Date(a.lastMessage?.createdAt || (a as any).updatedAt || (a as any).createdAt || 0).getTime();
            const timeB = new Date(b.lastMessage?.createdAt || (b as any).updatedAt || (b as any).createdAt || 0).getTime();
            return timeB - timeA;
        });

        return result;
    }, [conversations, currentUserId]);

    const filtered = search.trim()
        ? deduplicatedList.filter(c => {
              const other = c.participants.find(p => {
                  const u = p.userId as any;
                  const uid = typeof u === "object" ? u?._id?.toString() : u?.toString();
                  return uid && currentUserId && uid !== currentUserId.toString();
              });
              const otherParticipant = other?.userId as any;
              const nameStr = isSeller
                  ? (c.name ||
                     otherParticipant?.companyName ||
                     otherParticipant?.employerData?.companyName ||
                     (c as any)?.freelanceOrderId?.clientId?.companyName ||
                     otherParticipant?.name ||
                     `${otherParticipant?.firstName || ""} ${otherParticipant?.lastName || ""}`)
                  : (c.name ||
                     otherParticipant?.name ||
                     `${otherParticipant?.firstName || ""} ${otherParticipant?.lastName || ""}`);
              return nameStr.toLowerCase().includes(search.toLowerCase());
          })
        : deduplicatedList;

    // Filter list based on sidebar filter options (All Messages, Unread Only, Starred Chats, Archived Chats)
    const displayList = filtered.filter(c => {
        if (c.type === "workroom_chat" || (c as any).freelanceOrderId || c.freelanceStatus === "moved_to_workroom") {
            return false;
        }

        const cid = c._id?.toString();
        const chatIsStarred = Boolean((c as any).isStarred || (c as any).isPinned || (cid && starredIds.has(cid)));
        const chatIsArchived = getIsArchived(c);
        const chatIsUnread = Boolean((c.unreadCount && c.unreadCount > 0) || (cid && unreadIds.has(cid)));

        if (filterType === "archived") {
            return chatIsArchived;
        }

        // Hide archived chats in all non-archived views
        if (chatIsArchived) {
            return false;
        }

        if (filterType === "unread") {
            return chatIsUnread;
        }

        if (filterType === "starred") {
            return chatIsStarred;
        }

        return true;
    });

    // Group conversations into Date categories matching image (TODAY, YESTERDAY, OLDER)
    const groupConversationsByDate = (convs: Conversation[]) => {
        const now = new Date();
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const startOfYesterday = new Date(startOfToday);
        startOfYesterday.setDate(startOfYesterday.getDate() - 1);

        const groups: { [key: string]: Conversation[] } = {
            TODAY: [],
            YESTERDAY: [],
            OLDER: [],
        };

        convs.forEach(c => {
            const dateStr = c.lastMessage?.createdAt || (c as any).updatedAt || (c as any).createdAt;
            if (!dateStr) {
                groups.OLDER.push(c);
                return;
            }
            const date = new Date(dateStr);
            if (date >= startOfToday) {
                groups.TODAY.push(c);
            } else if (date >= startOfYesterday) {
                groups.YESTERDAY.push(c);
            } else {
                groups.OLDER.push(c);
            }
        });

        return groups;
    };

    if (loading) {
        return (
            <div className="flex-1 p-4 space-y-3">
                {[...Array(4)].map((_, i) => (
                    <div key={i} className="flex items-center gap-3 p-3 rounded-2xl animate-pulse bg-slate-50 dark:bg-zinc-900/60">
                        <div className="w-11 h-11 rounded-full bg-slate-200 dark:bg-zinc-800 shrink-0" />
                        <div className="flex-1 space-y-2">
                            <div className="h-3.5 bg-slate-200 dark:bg-zinc-800 rounded w-28" />
                            <div className="h-3 bg-slate-200 dark:bg-zinc-800 rounded w-44" />
                        </div>
                    </div>
                ))}
            </div>
        );
    }

    return (
        <div className="flex flex-col h-full overflow-hidden font-plus-jakarta">
            {/* Cohesive Integrated Search & Filter Bar */}
            <div className="px-4 py-2 shrink-0 bg-white dark:bg-zinc-950">
                <div className="relative flex items-center w-full">
                    <span className="absolute left-3.5 text-slate-400 pointer-events-none">
                        <Search size={15} />
                    </span>
                    <input
                        type="text"
                        id="conv-list-search"
                        placeholder="Search conversations..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        className="w-full pl-10 pr-10 py-2.5 bg-slate-50/80 dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-md focus:border-[#0066FF] dark:focus:border-[#3385FF] outline-none transition-all placeholder:text-slate-400 text-xs font-semibold text-slate-900 dark:text-white"
                    />
                    
                    <button
                        type="button"
                        onClick={() => setShowFilterMenu(!showFilterMenu)}
                        className={`absolute right-1.5 p-1.5 rounded-md transition-all flex items-center justify-center cursor-pointer ${
                            filterType !== "all" || showFilterMenu
                                ? "bg-[#E5F0FF] dark:bg-blue-950 text-[#0066FF] dark:text-[#3385FF] font-bold"
                                : "text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 hover:bg-slate-200/60 dark:hover:bg-zinc-800"
                        }`}
                        title="Filter options"
                    >
                        <SlidersHorizontal size={14} />
                    </button>

                    {/* Filter Popover Menu */}
                    {showFilterMenu && (
                        <div
                            ref={filterMenuRef}
                            className="absolute right-0 top-11 w-52 bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-xl shadow-xl p-1.5 z-50 animate-in fade-in slide-in-from-top-2 text-left text-xs font-semibold text-slate-700 dark:text-zinc-200 space-y-0.5"
                        >
                            <button
                                type="button"
                                onClick={() => {
                                    setFilterType("all");
                                    setShowFilterMenu(false);
                                }}
                                className={`w-full px-3 py-2 rounded-lg text-left flex items-center justify-between transition-colors cursor-pointer border-0 ${
                                    filterType === 'all'
                                        ? 'text-[#0066FF] dark:text-[#3385FF] bg-[#E5F0FF]/80 dark:bg-blue-950/50 font-bold'
                                        : 'hover:bg-slate-50 dark:hover:bg-zinc-800/80 text-slate-700 dark:text-zinc-300'
                                }`}
                            >
                                <div className="flex items-center gap-2.5">
                                    <MessageSquare className="w-4 h-4 shrink-0 text-[#0066FF] dark:text-[#3385FF]" />
                                    <span>All Messages</span>
                                </div>
                                {filterType === 'all' && <Check className="w-3.5 h-3.5 text-[#0066FF] dark:text-[#3385FF]" />}
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    setFilterType("unread");
                                    setShowFilterMenu(false);
                                }}
                                className={`w-full px-3 py-2 rounded-lg text-left flex items-center justify-between transition-colors cursor-pointer border-0 ${
                                    filterType === 'unread'
                                        ? 'text-[#0066FF] dark:text-[#3385FF] bg-[#E5F0FF]/80 dark:bg-blue-950/50 font-bold'
                                        : 'hover:bg-slate-50 dark:hover:bg-zinc-800/80 text-slate-700 dark:text-zinc-300'
                                }`}
                            >
                                <div className="flex items-center gap-2.5">
                                    <Mail className="w-4 h-4 shrink-0 text-[#0066FF] dark:text-[#3385FF]" />
                                    <span>Unread Only</span>
                                </div>
                                {filterType === 'unread' && <Check className="w-3.5 h-3.5 text-[#0066FF] dark:text-[#3385FF]" />}
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    setFilterType("starred");
                                    setShowFilterMenu(false);
                                }}
                                className={`w-full px-3 py-2 rounded-lg text-left flex items-center justify-between transition-colors cursor-pointer border-0 ${
                                    filterType === 'starred'
                                        ? 'text-[#0066FF] dark:text-[#3385FF] bg-[#E5F0FF]/80 dark:bg-blue-950/50 font-bold'
                                        : 'hover:bg-slate-50 dark:hover:bg-zinc-800/80 text-slate-700 dark:text-zinc-300'
                                }`}
                            >
                                <div className="flex items-center gap-2.5">
                                    <Star className="w-4 h-4 shrink-0 text-amber-500 fill-amber-500" />
                                    <span>Starred Chats</span>
                                </div>
                                {filterType === 'starred' && <Check className="w-3.5 h-3.5 text-[#0066FF] dark:text-[#3385FF]" />}
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    setFilterType("archived");
                                    setShowFilterMenu(false);
                                }}
                                className={`w-full px-3 py-2 rounded-lg text-left flex items-center justify-between transition-colors cursor-pointer border-0 ${
                                    filterType === 'archived'
                                        ? 'text-[#0066FF] dark:text-[#3385FF] bg-[#E5F0FF]/80 dark:bg-blue-950/50 font-bold'
                                        : 'hover:bg-slate-50 dark:hover:bg-zinc-800/80 text-slate-700 dark:text-zinc-300'
                                }`}
                            >
                                <div className="flex items-center gap-2.5">
                                    <Archive className="w-4 h-4 shrink-0 text-slate-500 dark:text-zinc-400" />
                                    <span>Archived Chats</span>
                                </div>
                                {filterType === 'archived' && <Check className="w-3.5 h-3.5 text-[#0066FF] dark:text-[#3385FF]" />}
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Conversation List with Date Dividers */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3.5 py-2 space-y-3 pb-4" data-lenis-prevent>
                {displayList.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 text-center px-4">
                        {activeTab === "workroom" ? (
                            <>
                                <Briefcase size={32} className="text-blue-300 mb-3" />
                                <p className="text-sm font-bold text-slate-700 dark:text-zinc-300">No Workroom conversations</p>
                                <p className="text-xs text-slate-400 mt-1 max-w-[220px]">
                                    Conversations here begin once you accept an order or hire a freelancer.
                                </p>
                            </>
                        ) : (
                            <>
                                <MessageSquare size={32} className="text-purple-300 mb-3" />
                                <p className="text-sm font-bold text-slate-700 dark:text-zinc-300">No General conversations</p>
                                <p className="text-xs text-slate-400 mt-1 max-w-[220px]">
                                    Start a conversation from any freelancer profile to begin discussing a project.
                                </p>
                            </>
                        )}
                    </div>
                ) : (
                    (() => {
                        const groups = groupConversationsByDate(displayList);
                        return Object.entries(groups).map(([groupName, groupItems]) => {
                            if (groupItems.length === 0) return null;
                            return (
                                <div key={groupName} className="space-y-1">
                                    {/* Section Divider matching reference design */}
                                    <div className="flex items-center gap-3 my-2 px-1">
                                        <span className="text-[10.5px] font-black uppercase tracking-wider text-slate-400 dark:text-zinc-500 whitespace-nowrap">
                                            {groupName}
                                        </span>
                                        <div className="flex-1 h-[1px] bg-slate-100 dark:bg-zinc-800/80" />
                                    </div>
                                    
                                    <div className="space-y-1">
                                        {groupItems.map(conv => {
                                            const cid = conv._id?.toString();
                                            const chatIsStarred = Boolean((conv as any).isStarred || (conv as any).isPinned || (cid && starredIds.has(cid)));
                                            const chatIsUnread = Boolean((conv.unreadCount && conv.unreadCount > 0) || (cid && unreadIds.has(cid)));
                                            return (
                                                <ConversationRowItem
                                                    key={conv._id}
                                                    conv={conv}
                                                    currentUserId={currentUserId}
                                                    isSelected={selectedId === conv._id}
                                                    isStarred={chatIsStarred}
                                                    isArchived={getIsArchived(conv)}
                                                    isUnread={chatIsUnread}
                                                    onSelect={(id) => {
                                                        try {
                                                            const unreadRaw = localStorage.getItem("freelance_unread_chats");
                                                            let unreadList: string[] = unreadRaw ? JSON.parse(unreadRaw) : [];
                                                            if (unreadList.includes(id)) {
                                                                unreadList = unreadList.filter(item => item !== id);
                                                                localStorage.setItem("freelance_unread_chats", JSON.stringify(unreadList));
                                                                window.dispatchEvent(new Event("chat-unread-changed"));
                                                            }
                                                        } catch (e) {
                                                            console.error("Error clearing unread state", e);
                                                        }
                                                        onSelect(id);
                                                    }}
                                                />
                                            );
                                        })}
                                    </div>
                                </div>
                            );
                        });
                    })()
                )}
            </div>
        </div>
    );
}
