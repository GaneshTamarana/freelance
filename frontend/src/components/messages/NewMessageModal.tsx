"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { createPortal } from "react-dom";
import { X, Search, Loader2, MessageSquare, ArrowRight, UserPlus, Sparkles, CheckCircle2, User } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useChat } from "@/hooks/chat/useChat";
import { useChatSocket } from "@/context/ChatSocketContext";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import apiClient from "@/lib/api-client";
import { toast } from "sonner";
import UserAvatar from "@/components/ui/UserAvatar";
import { cn } from "@/lib/utils";

interface NewMessageModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export default function NewMessageModal({ isOpen, onClose }: NewMessageModalProps) {
    const router = useRouter();
    const { data: session } = useSession();
    const currentUserId = session?.user ? ((session.user as any).id || (session.user as any)._id || (session.user as any).userId) : null;

    const {
        chats,
        users: searchResults,
        searchUsers,
        isUsersLoading,
        createChat,
        isCreatingChat
    } = useChat();

    const { isUserOnline, getPresence } = useChatSocket();

    const [searchQuery, setSearchQuery] = useState("");
    const [debouncedQuery, setDebouncedQuery] = useState("");
    const [suggestions, setSuggestions] = useState<any[]>([]);
    const [isSuggestionsLoading, setIsSuggestionsLoading] = useState(false);
    const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
    const [activeIndex, setActiveIndex] = useState(0);

    const inputRef = useRef<HTMLInputElement>(null);
    const listRef = useRef<HTMLDivElement>(null);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    // Debounce search query
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedQuery(searchQuery);
        }, 300);
        return () => clearTimeout(timer);
    }, [searchQuery]);

    // Perform search when debounced query changes
    useEffect(() => {
        if (debouncedQuery.trim()) {
            searchUsers(debouncedQuery);
            setActiveIndex(0);
        }
    }, [debouncedQuery, searchUsers]);

    // Fetch suggestions / contacts on mount when modal opens
    useEffect(() => {
        if (isOpen) {
            setIsSuggestionsLoading(true);
            apiClient.get("/users/suggestions")
                .then((res) => {
                    setSuggestions(res.data || []);
                })
                .catch((err) => {
                    console.warn("Failed to fetch suggestions, falling back to all users:", err);
                    // Fallback to fetchAllUsers or empty list
                    setSuggestions([]);
                })
                .finally(() => {
                    setIsSuggestionsLoading(false);
                });

            // Focus search input
            setTimeout(() => {
                inputRef.current?.focus();
            }, 100);

            // Reset local states
            setSearchQuery("");
            setDebouncedQuery("");
            setSelectedUserId(null);
            setActiveIndex(0);
        }
    }, [isOpen]);

    // Build Recent Contacts from chats list (Direct chats only)
    const recentContacts = useMemo(() => {
        if (!chats) return [];

        const list: any[] = [];
        const seenIds = new Set<string>();

        // Add users from recent direct chats
        chats.forEach((chat) => {
            const isGroup = chat.isGroup || chat.type === "group" || chat.type === "community_group" || chat.type === "announcement";
            if (!isGroup && chat.participants) {
                const other = chat.participants.find(
                    (p) => p.userId?._id?.toString() !== currentUserId?.toString()
                );
                if (other && other.userId && !seenIds.has(other.userId._id)) {
                    seenIds.add(other.userId._id);
                    list.push({
                        ...other.userId,
                        lastMessageAt: chat.lastMessageAt || chat.updatedAt,
                        isRecentChat: true
                    });
                }
            }
        });

        return list.slice(0, 8); // Keep top 8 recent
    }, [chats, currentUserId]);

    // Online contacts list
    const onlineContacts = useMemo(() => {
        const list: any[] = [];
        const seenIds = new Set<string>();

        // 1. Gather all direct chat participants
        chats.forEach((chat) => {
            const isGroup = chat.isGroup || chat.type === "group" || chat.type === "community_group" || chat.type === "announcement";
            if (!isGroup && chat.participants) {
                const other = chat.participants.find(
                    (p) => p.userId?._id?.toString() !== currentUserId?.toString()
                );
                if (other?.userId?._id && isUserOnline(other.userId._id) && !seenIds.has(other.userId._id)) {
                    seenIds.add(other.userId._id);
                    list.push(other.userId);
                }
            }
        });

        // 2. Add online suggestions
        suggestions.forEach((user) => {
            const uid = user._id || user.id;
            if (uid && uid !== currentUserId && isUserOnline(uid) && !seenIds.has(uid)) {
                seenIds.add(uid);
                list.push(user);
            }
        });

        return list.slice(0, 10);
    }, [chats, suggestions, isUserOnline, currentUserId]);

    // Combine for default display when there is no query
    const defaultList = useMemo(() => {
        const list: any[] = [];
        const seenIds = new Set<string>();

        // Add recent contacts first
        recentContacts.forEach(u => {
            seenIds.add(u._id);
            list.push(u);
        });

        // Add suggestions
        suggestions.forEach(u => {
            const uid = u._id || u.id;
            if (uid && !seenIds.has(uid) && uid !== currentUserId) {
                seenIds.add(uid);
                list.push({
                    _id: uid,
                    firstName: u.firstName,
                    lastName: u.lastName,
                    name: u.displayName || u.name || `${u.firstName || ""} ${u.lastName || ""}`.trim(),
                    username: u.username,
                    avatar: u.avatar || u.avatarUrl,
                    roles: u.roles,
                    isSuggestion: true
                });
            }
        });

        return list;
    }, [recentContacts, suggestions, currentUserId]);

    // Active list being displayed based on search query
    const activeList = useMemo(() => {
        const isSearching = searchQuery.trim().length > 0;
        const rawResults = isSearching ? searchResults : defaultList;

        // Filter out current user and map structure properly
        return rawResults
            .filter((u: any) => {
                const uid = u._id || u.id;
                return uid && uid !== currentUserId;
            })
            .map((u: any) => {
                const uid = u._id || u.id;
                const name = u.name || [u.firstName, u.lastName].filter(Boolean).join(" ") || "User";
                return {
                    _id: uid,
                    name,
                    username: u.username,
                    avatar: u.avatar || u.avatarUrl,
                    roles: u.roles || (u.role ? [u.role] : []),
                    isSuggestion: u.isSuggestion,
                    isRecentChat: u.isRecentChat
                };
            });
    }, [searchQuery, searchResults, defaultList, currentUserId]);

    // Keyboard Navigation support
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (!isOpen) return;

            if (e.key === "ArrowDown") {
                e.preventDefault();
                setActiveIndex((prev) => (prev + 1) % Math.max(1, activeList.length));
                // Scroll into view
                const listEl = listRef.current;
                const activeEl = listEl?.querySelector(`[data-index="${(activeIndex + 1) % Math.max(1, activeList.length)}"]`);
                activeEl?.scrollIntoView({ block: "nearest" });
            } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActiveIndex((prev) => (prev - 1 + activeList.length) % Math.max(1, activeList.length));
                // Scroll into view
                const listEl = listRef.current;
                const activeEl = listEl?.querySelector(`[data-index="${(activeIndex - 1 + activeList.length) % Math.max(1, activeList.length)}"]`);
                activeEl?.scrollIntoView({ block: "nearest" });
            } else if (e.key === "Enter") {
                e.preventDefault();
                const selectedUser = activeList[activeIndex];
                if (selectedUser) {
                    handleUserSelect(selectedUser._id);
                }
            } else if (e.key === "Escape") {
                onClose();
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isOpen, activeList, activeIndex, onClose]);

    const handleUserSelect = async (userId: string) => {
        if (isCreatingChat || selectedUserId) return;
        setSelectedUserId(userId);

        try {
            const chat = await createChat(userId);
            if (chat?._id) {
                onClose();
                router.push(`/dashboard/messages/${chat._id}`);
            } else {
                toast.error("Could not create conversation. Please try again.");
            }
        } catch (error: any) {
            console.error("Failed to start conversation:", error);
            const errMsg = error?.response?.data?.message || "Failed to create conversation.";
            toast.error(errMsg);
        } finally {
            setSelectedUserId(null);
        }
    };

    if (!isOpen || !mounted) return null;

    const isSearching = searchQuery.trim().length > 0;
    const isLoading = isSearching ? isUsersLoading : isSuggestionsLoading;

    return createPortal(
        <div className="fixed inset-0 z-10001 flex items-center justify-center p-0 sm:p-4 bg-slate-950/40 dark:bg-slate-950/60 backdrop-blur-md">
            {/* Modal Backdrop overlay for closing */}
            <div className="absolute inset-0 cursor-default" onClick={onClose} />

            {/* Modal Container */}
            <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 30 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 30 }}
                transition={{ type: "spring", duration: 0.5, bounce: 0.15 }}
                className={cn(
                    "relative bg-white dark:bg-slate-900 shadow-2xl flex flex-col overflow-hidden transition-all duration-300",
                    // Desktop/Tablet layout
                    "sm:w-full sm:max-w-[480px] sm:h-[650px] sm:rounded-[32px] border border-white/60 dark:border-slate-800/60",
                    // Mobile Bottom Sheet layout
                    "max-sm:absolute max-sm:bottom-0 max-sm:inset-x-0 max-sm:rounded-t-[32px] max-sm:h-[85vh] max-sm:border-t max-sm:border-white/60 dark:max-sm:border-slate-800/60"
                )}
            >
                {/* Visual Top Highlight Accent */}
                <div className="absolute top-0 inset-x-0 h-[4px] bg-linear-to-r from-[#0066FF] via-[#8B5CF6] to-[#E056FD] z-10 shrink-0" />

                {/* Mobile Bottom Sheet Pull Bar */}
                <div className="sm:hidden flex justify-center py-2.5 shrink-0">
                    <div className="w-12 h-1 bg-slate-200 dark:bg-slate-800 rounded-full" />
                </div>

                {/* Header Section */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
                    <div>
                        <h2 className="text-[20px] font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
                            New Message
                        </h2>
                        <p className="text-[12px] text-slate-400 dark:text-slate-500 font-medium">Choose a contact to start a conversation</p>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-all text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    >
                        <X size={20} strokeWidth={2.5} />
                    </button>
                </div>

                {/* Search Bar Input Container */}
                <div className="px-6 py-4 border-b border-slate-50 dark:border-slate-800/40 shrink-0 bg-slate-50/50 dark:bg-slate-900/50">
                    <div className="relative">
                        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                            <Search size={16} strokeWidth={2.5} />
                        </div>
                        <input
                            ref={inputRef}
                            type="text"
                            placeholder="Search by name, username, email or ID..."
                            value={searchQuery}
                            onChange={(e) => {
                                setSearchQuery(e.target.value);
                                setActiveIndex(0);
                            }}
                            className="w-full pl-11 pr-10 py-3 bg-white dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800/80 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500/20 text-slate-800 dark:text-slate-200 placeholder:text-slate-400/80 text-[14px] font-medium shadow-sm transition-all focus:border-blue-500/50"
                        />
                        {searchQuery && (
                            <button
                                onClick={() => {
                                    setSearchQuery("");
                                    inputRef.current?.focus();
                                }}
                                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                            >
                                <X size={16} strokeWidth={2.5} />
                            </button>
                        )}
                    </div>
                </div>

                {/* Scrollable Results & Recents Area */}
                <div
                    ref={listRef}
                    className="flex-1 overflow-y-auto px-4 py-2 no-scrollbar"
                    data-lenis-prevent="true"
                >
                    <AnimatePresence mode="wait">
                        {/* 1. Show Loading Skeleton Screen */}
                        {isLoading && activeList.length === 0 ? (
                            <motion.div
                                key="loading"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="space-y-1 py-2"
                            >
                                {[...Array(5)].map((_, i) => (
                                    <div key={i} className="flex items-center gap-3 px-4 py-3 animate-pulse">
                                        <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-slate-800/60 shrink-0" />
                                        <div className="flex-1 min-w-0 space-y-2">
                                            <div className="h-3.5 rounded-full bg-slate-100 dark:bg-slate-800/60 w-[45%]" />
                                            <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800/60 w-[30%]" />
                                        </div>
                                    </div>
                                ))}
                            </motion.div>
                        ) : activeList.length > 0 ? (
                            <motion.div
                                key="list"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="space-y-3 py-2"
                            >
                                {/* Horizontal Online Users Banner when not searching */}
                                {!isSearching && onlineContacts.length > 0 && (
                                    <div className="pb-3 border-b border-slate-100 dark:border-slate-800/50 mb-2">
                                        <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-2 mb-3">
                                            Online Now
                                        </h3>
                                        <div className="flex gap-4 overflow-x-auto no-scrollbar py-1 px-2">
                                            {onlineContacts.map((user) => {
                                                const uid = user._id || user.id;
                                                const name = user.firstName || user.name || "User";
                                                return (
                                                    <div
                                                        key={uid}
                                                        onClick={() => handleUserSelect(uid)}
                                                        className="flex flex-col items-center gap-1.5 cursor-pointer hover:scale-105 transition-all text-center group shrink-0"
                                                    >
                                                        <div className="relative">
                                                            <UserAvatar
                                                                src={user.avatar || user.avatarUrl}
                                                                name={name}
                                                                size="md"
                                                                shape="circle"
                                                                className="ring-2 ring-emerald-500/20"
                                                            />
                                                            <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-900" />
                                                        </div>
                                                        <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 max-w-[64px] truncate group-hover:text-blue-500 transition-colors">
                                                            {name}
                                                        </span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}

                                {/* Category Title Headers for Recents vs Suggestions */}
                                {!isSearching && (
                                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-2">
                                        Recent & Suggested Contacts
                                    </h3>
                                )}

                                {/* Main Results List */}
                                <div className="space-y-1">
                                    {activeList.map((user, idx) => {
                                        const isActiveSelection = idx === activeIndex;
                                        const isUserSelecting = selectedUserId === user._id || isCreatingChat;
                                        const isOnline = isUserOnline(user._id);
                                        const presence = getPresence(user._id);
                                        const isAway = presence?.status === 'away';

                                        return (
                                            <div
                                                key={user._id}
                                                data-index={idx}
                                                onClick={() => handleUserSelect(user._id)}
                                                className={cn(
                                                    "flex items-center gap-3 px-4 py-3 rounded-2xl transition-all cursor-pointer relative group",
                                                    isActiveSelection
                                                        ? "bg-blue-50 dark:bg-slate-800/80 scale-[1.01]"
                                                        : "hover:bg-slate-50/80 dark:hover:bg-slate-800/30",
                                                    isUserSelecting && "opacity-60 pointer-events-none"
                                                )}
                                            >
                                                {/* Avatar */}
                                                <div className="relative shrink-0">
                                                    <UserAvatar
                                                        src={user.avatar}
                                                        name={user.name}
                                                        size="md"
                                                        shape="circle"
                                                    />
                                                    {isOnline && (
                                                        <span className={cn(
                                                            "absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-slate-900 z-10",
                                                            isAway ? "bg-amber-400" : "bg-emerald-500"
                                                        )} />
                                                    )}
                                                </div>

                                                {/* Details */}
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-1.5">
                                                        <h4 className="font-bold text-[14px] text-slate-800 dark:text-slate-200 truncate">
                                                            {user.name}
                                                        </h4>
                                                        {user.isRecentChat && (
                                                            <span className="text-[10px] font-bold px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-full shrink-0">
                                                                Recent
                                                            </span>
                                                        )}
                                                        {user.roles && user.roles.length > 0 && user.roles[0] !== 'STUDENT' && (
                                                            <span className="text-[9px] font-black tracking-wide uppercase px-1.5 py-0.5 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-md shrink-0">
                                                                {user.roles[0]}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="text-[12px] text-slate-400 dark:text-slate-500 truncate mt-0.5">
                                                        {user.username ? `@${user.username}` : "Tap to chat"}
                                                    </p>
                                                </div>

                                                {/* Selected Status / Loading / Action Arrow */}
                                                <div className="shrink-0">
                                                    {selectedUserId === user._id ? (
                                                        <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />
                                                    ) : (
                                                        <ArrowRight className="w-4 h-4 text-slate-300 dark:text-slate-600 group-hover:text-blue-500 group-hover:translate-x-0.5 transition-all" />
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </motion.div>
                        ) : (
                            /* 3. Empty Search / Result Screen */
                            <motion.div
                                key="empty"
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0 }}
                                className="flex flex-col items-center justify-center py-20 px-6 text-center space-y-4"
                            >
                                <div className="w-16 h-16 rounded-full bg-slate-50 dark:bg-slate-850 flex items-center justify-center text-slate-400 border border-slate-100 dark:border-slate-800/80 shadow-inner">
                                    <MessageSquare size={28} />
                                </div>
                                <div className="space-y-1 max-w-[280px]">
                                    <h4 className="font-bold text-[16px] text-slate-800 dark:text-slate-200">No users found</h4>
                                    <p className="text-[13px] text-slate-400 dark:text-slate-500">We couldn't find anyone matching "{searchQuery}"</p>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </motion.div>
        </div>,
        document.body
    );
}
