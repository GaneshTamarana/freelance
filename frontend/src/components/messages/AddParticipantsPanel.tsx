"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    ArrowLeft, Search, X, CheckCircle2, Users, Loader2,
    UserPlus, UserCheck, Globe
} from "lucide-react";
import { useChat } from "@/hooks/chat/useChat";
import { useSocial } from "@/hooks/social/useSocial";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useDebounceValue } from "usehooks-ts";
import { useChatSocket } from "@/context/ChatSocketContext";

interface AddParticipantsPanelProps {
    chatId: string;
    existingParticipantIds: string[];
    onBack: () => void;
    onDone: () => void;
}

interface ContactUser {
    _id: string;
    name: string;
    email?: string;
    username?: string;
    avatar?: string;
    role?: string;
    source?: "follow" | "search";
}

export default function AddParticipantsPanel({
    chatId,
    existingParticipantIds,
    onBack,
    onDone,
}: AddParticipantsPanelProps) {
    const { data: session } = useSession();
    const currentUserId = (session?.user as any)?.id;
    const { isUserOnline } = useChatSocket();

    const {
        isAddingParticipants,
        addParticipants,
        searchUsers,
        users: searchResults,
        isUsersLoading,
    } = useChat();

    const { getContacts } = useSocial();

    const [query, setQuery] = useState("");
    const [debouncedQuery] = useDebounceValue(query, 300);
    const [selected, setSelected] = useState<ContactUser[]>([]);
    const [contacts, setContacts] = useState<ContactUser[]>([]);
    const [isLoadingContacts, setIsLoadingContacts] = useState(false);

    // Load followers+following contacts on mount
    useEffect(() => {
        setIsLoadingContacts(true);
        getContacts().then((data) => {
            const normalised: ContactUser[] = data.map((u: any) => ({
                _id: u._id?.toString?.() ?? u._id,
                name: [u.firstName, u.lastName].filter(Boolean).join(" ") || u.name || "User",
                email: u.email,
                username: u.username,
                avatar: u.avatar,
                source: "follow",
            }));
            setContacts(normalised);
        }).finally(() => setIsLoadingContacts(false));
    }, [getContacts]);

    // Search all users when query changes
    useEffect(() => {
        searchUsers(debouncedQuery);
    }, [debouncedQuery, searchUsers]);

    // Normalise search results
    const searchNormalised: ContactUser[] = searchResults
        .filter((u: any) => (u._id?.toString?.() ?? u._id) !== currentUserId)
        .map((u: any) => ({
            _id: u._id?.toString?.() ?? u._id,
            name: [u.firstName, u.lastName].filter(Boolean).join(" ") || u.name || "User",
            email: u.email,
            username: u.username,
            avatar: u.avatar,
            source: "search" as const,
        }));

    const existingSet = new Set(existingParticipantIds.map(String));
    const isSelected = (id: string) => selected.some((u) => u._id === id);

    const toggleUser = (u: ContactUser) => {
        if (isSelected(u._id)) {
            setSelected((prev) => prev.filter((x) => x._id !== u._id));
        } else {
            setSelected((prev) => [...prev, u]);
        }
    };

    const handleAdd = async () => {
        if (selected.length === 0) return;
        const result = await addParticipants(chatId, selected.map((u) => u._id));
        if (result) {
            toast.success(`${selected.length} participant${selected.length > 1 ? "s" : ""} added!`);
            onDone();
        }
    };

    // What to render in the list
    const isSearching = !!query.trim();
    const displayList = isSearching ? searchNormalised : contacts;
    const loading = isSearching ? isUsersLoading : isLoadingContacts;

    const available = displayList.filter((u) => !existingSet.has(u._id));
    const alreadyIn = displayList.filter((u) => existingSet.has(u._id));

    // ── User row ─────────────────────────────────────────────────────────────
    const UserRow = ({
        user,
        selectable,
        already,
        index,
    }: {
        user: ContactUser;
        selectable: boolean;
        already?: boolean;
        index: number;
    }) => {
        const sel = isSelected(user._id);
        const isSearchResult = user.source === "search";
        return (
            <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.03 }}
                onClick={() => selectable && toggleUser(user)}
                className={cn(
                    "flex items-center gap-3 px-4 py-3 rounded-2xl mx-2 transition-colors",
                    selectable
                        ? "cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40"
                        : "opacity-60 cursor-default"
                )}
            >
                {/* Avatar area */}
                <div className="relative shrink-0">
                    <div className="w-11 h-11 rounded-2xl flex items-center justify-center overflow-hidden ring-2 ring-white dark:ring-slate-900">
                        {user.avatar ? (
                            <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        ) : (
                            <div className="w-full h-full bg-slate-50 flex items-center justify-center">
                                <span className="text-sm font-bold text-slate-500">
                                    {user.name.charAt(0).toUpperCase()}
                                </span>
                            </div>
                        )}
                    </div>
                    {/* Online Indicator */}
                    {isUserOnline(user._id) && (
                        <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-900 z-10" />
                    )}
                    {/* Badge: platform user (not in contacts) */}
                    {isSearchResult && (
                        <span className="absolute -bottom-1 -right-1 w-4.5 h-4.5 rounded-full bg-orange-400 border-2 border-white flex items-center justify-center z-10">
                            <Globe size={9} className="text-white" />
                        </span>
                    )}
                </div>

                {/* Name + email */}
                <div className="flex-1 min-w-0">
                    <p className="font-semibold text-[13.5px] text-slate-900 dark:text-white truncate">
                        {user.name}
                    </p>
                    {user.username && (
                        <p className="text-[11px] text-slate-400 truncate mt-0.5">@{user.username}</p>
                    )}
                    {isSearchResult && !already && (
                        <p className="text-[10px] text-orange-400 font-semibold mt-0.5">
                            Will receive a join request
                        </p>
                    )}
                </div>

                {/* Indicator */}
                {already ? (
                    <span className="flex items-center gap-1 text-[11px] font-semibold text-emerald-500 bg-emerald-50 dark:bg-emerald-950/30 px-2 py-0.5 rounded-full shrink-0">
                        <UserCheck size={11} />
                        In group
                    </span>
                ) : (
                    <div
                        className={cn(
                            "w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-all duration-200",
                            sel
                                ? "border-blue-600 bg-blue-600 scale-110"
                                : "border-slate-300 dark:border-slate-600"
                        )}
                    >
                        {sel && <CheckCircle2 size={13} className="text-white" />}
                    </div>
                )}
            </motion.div>
        );
    };

    return (
        <div className="flex flex-col max-h-[78vh]">
            {/* ── Header ─────────────────────────────────────────────────────── */}
            <div className="flex items-center gap-3 px-4 py-4 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-[#111] shrink-0">
                <button
                    onClick={onBack}
                    className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                >
                    <ArrowLeft size={18} className="text-slate-500 dark:text-slate-400" />
                </button>
                <div className="flex-1 min-w-0">
                    <h2 className="font-semibold text-slate-900 dark:text-white text-[15px]">
                        Add Participants
                    </h2>
                    {selected.length > 0 && (
                        <p className="text-[11px] text-slate-400">{selected.length} selected</p>
                    )}
                </div>
                <button
                    onClick={handleAdd}
                    disabled={selected.length === 0 || isAddingParticipants}
                    className={cn(
                        "flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[12.5px] font-semibold transition-all duration-200",
                        selected.length > 0 && !isAddingParticipants
                            ? "bg-blue-600 text-white hover:bg-blue-700 cursor-pointer shadow-sm"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed"
                    )}
                >
                    {isAddingParticipants ? <Loader2 size={13} className="animate-spin" /> : <UserPlus size={13} />}
                    {isAddingParticipants ? "Adding…" : "Add"}
                </button>
            </div>

            {/* ── Selected chips ──────────────────────────────────────────────── */}
            <AnimatePresence>
                {selected.length > 0 && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="flex flex-wrap gap-2 px-4 py-3 border-b border-slate-100 dark:border-slate-800 overflow-hidden shrink-0"
                    >
                        {selected.map((u) => (
                            <motion.div
                                key={u._id}
                                initial={{ scale: 0.8, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                exit={{ scale: 0.8, opacity: 0 }}
                                className="flex items-center gap-1.5 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 pl-2 pr-1 py-1 rounded-full text-[12px] font-medium"
                            >
                                <div className="w-4 h-4 rounded-lg overflow-hidden flex items-center justify-center bg-blue-200 dark:bg-blue-800 shrink-0">
                                    {u.avatar
                                        ? <img src={u.avatar} alt={u.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                        : <span className="text-[8px] font-bold">{u.name.charAt(0)}</span>
                                    }
                                </div>
                                {u.name.split(" ")[0]}
                                <button onClick={() => toggleUser(u)} className="cursor-pointer hover:text-blue-900 ml-0.5">
                                    <X size={11} />
                                </button>
                            </motion.div>
                        ))}
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ── Search bar ──────────────────────────────────────────────────── */}
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 shrink-0">
                <div className="relative">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                    <input
                        type="text"
                        placeholder="Search people..."
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        className="w-full pl-8 pr-8 py-2 bg-slate-50 dark:bg-slate-800/60 rounded-full text-[13px] text-slate-700 dark:text-slate-200 placeholder-slate-400 outline-none focus:ring-2 focus:ring-blue-500/40 transition-all border border-slate-100 dark:border-slate-700/50"
                        autoFocus
                    />
                    {query && (
                        <button onClick={() => setQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer">
                            <X size={13} />
                        </button>
                    )}
                </div>
                {!isSearching && (
                    <p className="text-[10.5px] text-slate-400 mt-2 px-1">
                        Showing your followers & following. Search to find anyone on FreelanceHub.
                    </p>
                )}
            </div>

            {/* ── Results list ────────────────────────────────────────────────── */}
            <div className="overflow-y-auto flex-1 py-2" data-lenis-prevent="true">
                {loading ? (
                    <div className="space-y-1 px-2">
                        {[...Array(5)].map((_, i) => (
                            <div key={i} className="flex items-center gap-3 px-4 py-3 rounded-2xl">
                                <div className="w-11 h-11 rounded-2xl animate-shimmer shrink-0" />
                                <div className="flex-1 space-y-2">
                                    <div className="h-3 rounded-full animate-shimmer" style={{ width: `${45 + i * 10}%` }} />
                                    <div className="h-2.5 rounded-full animate-shimmer" style={{ width: `${30 + i * 8}%` }} />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <AnimatePresence mode="sync">
                        {/* Available */}
                        {available.length > 0 && (
                            <motion.div key="available-section" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                                <p className="text-[10.5px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 px-6 pt-1 pb-2">
                                    {isSearching ? "Search Results" : "Followers & Following"}
                                </p>
                                {available.map((u, i) => (
                                    <UserRow key={u._id} user={u} selectable={true} index={i} />
                                ))}
                            </motion.div>
                        )}

                        {/* Empty search */}
                        {available.length === 0 && isSearching && (
                            <motion.div key="empty-search" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center justify-center py-14 gap-3 text-slate-400">
                                <Search size={28} className="opacity-30" />
                                <p className="text-sm">No results for &ldquo;{query}&rdquo;</p>
                            </motion.div>
                        )}

                        {/* No contacts */}
                        {available.length === 0 && !isSearching && alreadyIn.length === 0 && (
                            <motion.div key="no-contacts" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center justify-center py-14 gap-3 text-slate-400">
                                <Users size={30} className="opacity-30" />
                                <p className="text-sm text-center px-8">
                                    You have no followers/following yet.{" "}
                                    <span className="text-blue-500">Search above</span> to find anyone on FreelanceHub.
                                </p>
                            </motion.div>
                        )}

                        {/* Already in group */}
                        {alreadyIn.length > 0 && (
                            <motion.div key="already-in-section" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                                <p className="text-[10.5px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 px-6 pt-4 pb-2">
                                    Already in Group
                                </p>
                                {alreadyIn.map((u, i) => (
                                    <UserRow key={u._id} user={u} selectable={false} already index={i} />
                                ))}
                            </motion.div>
                        )}
                    </AnimatePresence>
                )}
            </div>

            {/* ── Bottom CTA ──────────────────────────────────────────────────── */}
            <AnimatePresence>
                {selected.length > 0 && (
                    <motion.div
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: 20, opacity: 0 }}
                        className="px-4 pb-5 pt-3 border-t border-slate-100 dark:border-slate-800 shrink-0"
                    >
                        <button
                            onClick={handleAdd}
                            disabled={isAddingParticipants}
                            className="w-full py-3.5 rounded-2xl bg-linear-to-r from-blue-600 to-violet-600 text-white font-semibold text-[14px] flex items-center justify-center gap-2 hover:opacity-90 transition-opacity cursor-pointer shadow-lg shadow-blue-500/20 disabled:opacity-60"
                        >
                            {isAddingParticipants ? <Loader2 size={16} className="animate-spin" /> : <UserPlus size={16} />}
                            {isAddingParticipants
                                ? "Adding…"
                                : `Add ${selected.length} Participant${selected.length > 1 ? "s" : ""}`}
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
