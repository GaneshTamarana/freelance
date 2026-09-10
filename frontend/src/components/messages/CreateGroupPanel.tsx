"use client";

import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useChat } from "@/hooks/chat/useChat";
import { useSession } from "next-auth/react";
import { useDebounceValue } from "usehooks-ts";
import { motion, AnimatePresence } from "framer-motion";
import { Search, X, ArrowLeft, Users, Loader2, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useChatSocket } from "@/context/ChatSocketContext";

interface SelectedUser {
    _id: string;
    name: string;
    avatar?: string;
    email?: string;
}

interface CreateGroupPanelProps {
    initialParticipants?: SelectedUser[];
    onClose?: () => void;
    embedded?: boolean;
}

export default function CreateGroupPanel({ initialParticipants = [], onClose, embedded = false }: CreateGroupPanelProps) {
    const router = useRouter();
    const { data: session } = useSession();
    const { isUserOnline } = useChatSocket();
    const { searchUsers, users, isUsersLoading, isCreatingChat, createGroupChat } = useChat();

    const isSelfUser = useCallback((user: any) => {
        if (!session?.user || !user) return false;
        const su = session.user as any;
        const myIds = [su.id, su._id, su.userId, su.sub].filter(Boolean).map(String);
        const uIds = [user._id, user.id, user.userId].filter(Boolean).map(String);

        if (uIds.some((id) => myIds.includes(id))) return true;
        if (su.email && user.email && su.email.toLowerCase() === user.email.toLowerCase()) return true;
        return false;
    }, [session]);

    const [query, setQuery] = useState("");
    const [debouncedQuery] = useDebounceValue(query, 300);
    const [selected, setSelected] = useState<SelectedUser[]>(() =>
        initialParticipants.filter((u) => !isSelfUser(u))
    );
    const [groupName, setGroupName] = useState("");
    const [step, setStep] = useState<"select" | "name">("select"); // "select" users first, then name the group
    const inputRef = useRef<HTMLInputElement>(null);

    const filteredUsers = useMemo(() => {
        return (users || []).filter((u: any) => !isSelfUser(u));
    }, [users, isSelfUser]);

    // Fetch search results when debounced query changes
    useEffect(() => {
        searchUsers(debouncedQuery);
    }, [debouncedQuery, searchUsers]);

    const isSelected = (id: string) => selected.some(u => u._id === id);

    const toggleUser = (user: any) => {
        const full = [user.firstName, user.lastName].filter(Boolean).join(" ") || user.name || "User";
        if (isSelected(user._id)) {
            setSelected(prev => prev.filter(u => u._id !== user._id));
        } else {
            setSelected(prev => [...prev, { _id: user._id, name: full, avatar: user.avatar, email: user.email }]);
        }
    };

    const removeSelected = (id: string) => setSelected(prev => prev.filter(u => u._id !== id));

    const handleNext = () => {
        if (selected.length === 0) return;
        setStep("name");
        setTimeout(() => inputRef.current?.focus(), 100);
    };

    const handleCreate = async () => {
        if (!groupName.trim() || selected.length === 0) return;
        const chat = await createGroupChat(groupName.trim(), selected.map(u => u._id));
        if (chat) router.push(`/dashboard/messages/${chat._id}`);
    };

    return (
        <div className="flex flex-col h-full bg-white dark:bg-black">
            {/* ── Header ── */}
            <div className="flex items-center gap-3 px-5 py-3.5 border-b border-gray-100 dark:border-gray-800 bg-white/90 dark:bg-black/90 backdrop-blur-md sticky top-0 z-10">
                <button
                    onClick={() => step === "name" ? setStep("select") : router.push("/dashboard/messages")}
                    className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                    <ArrowLeft size={18} className="text-slate-600 dark:text-slate-300" />
                </button>
                <div className="flex-1">
                    <h2 className="font-bold text-slate-900 dark:text-white text-[15px]">
                        {step === "select" ? "New Group" : "Name the Group"}
                    </h2>
                    {step === "select" && selected.length > 0 && (
                        <p className="text-[11px] text-slate-400">{selected.length} selected</p>
                    )}
                </div>
                {step === "select" ? (
                    <button
                        onClick={handleNext}
                        disabled={selected.length === 0}
                        className={cn(
                            "px-4 py-1.5 rounded-full text-[13px] font-semibold transition-all",
                            selected.length > 0
                                ? "bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
                                : "bg-slate-100 text-slate-400 cursor-not-allowed"
                        )}
                    >
                        Next
                    </button>
                ) : (
                    <button
                        onClick={handleCreate}
                        disabled={!groupName.trim() || isCreatingChat}
                        className={cn(
                            "px-4 py-1.5 rounded-full text-[13px] font-semibold transition-all flex items-center gap-1.5",
                            groupName.trim() && !isCreatingChat
                                ? "bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
                                : "bg-slate-100 text-slate-400 cursor-not-allowed"
                        )}
                    >
                        {isCreatingChat ? <Loader2 size={13} className="animate-spin" /> : null}
                        Create
                    </button>
                )}
            </div>

            <AnimatePresence mode="wait">

                {/* ── Step 1: Select Users ── */}
                {step === "select" && (
                    <motion.div
                        key="select"
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        transition={{ duration: 0.2 }}
                        className="flex flex-col flex-1 overflow-hidden"
                    >
                        {/* Selected chips */}
                        <AnimatePresence>
                            {selected.length > 0 && (
                                <motion.div
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: "auto", opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    transition={{ duration: 0.2 }}
                                    className="flex flex-wrap gap-2 px-5 py-2.5 border-b border-gray-100 dark:border-gray-800"
                                >
                                    {selected.map(u => (
                                        <motion.div
                                            key={u._id}
                                            initial={{ scale: 0.8, opacity: 0 }}
                                            animate={{ scale: 1, opacity: 1 }}
                                            exit={{ scale: 0.8, opacity: 0 }}
                                            className="flex items-center gap-2 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 pl-2 pr-2 py-1.5 rounded-full text-[12px] font-medium border border-blue-100 dark:border-blue-900/50"
                                        >
                                            <div className="w-5 h-5 rounded-full bg-blue-200 dark:bg-blue-800 flex items-center justify-center overflow-hidden shrink-0">
                                                {u.avatar
                                                    ? <img src={u.avatar} alt={u.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                                    : <span className="text-[9px] font-bold">{u.name.charAt(0).toUpperCase()}</span>
                                                }
                                            </div>
                                            <span className="truncate max-w-[120px] whitespace-nowrap">{u.name.split(" ")[0]}</span>
                                            <button onClick={() => removeSelected(u._id)} className="cursor-pointer hover:text-blue-900 dark:hover:text-blue-100 transition-colors shrink-0 flex items-center justify-center ml-0.5">
                                                <X size={13} strokeWidth={2.5} />
                                            </button>
                                        </motion.div>
                                    ))}
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {/* Search bar */}
                        <div className="px-5 py-2.5 border-b border-gray-100 dark:border-gray-800">
                            <div className="relative">
                                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                                <input
                                    type="text"
                                    placeholder="Search people to add…"
                                    value={query}
                                    onChange={e => setQuery(e.target.value)}
                                    className="w-full pl-9 pr-4 py-2.5 bg-slate-100 dark:bg-slate-800/60 rounded-full text-[13px] text-slate-700 dark:text-slate-200 placeholder-slate-400 outline-none focus:ring-2 focus:ring-blue-500/40 transition-all"
                                    autoFocus
                                />
                            </div>
                        </div>

                        {/* Results */}
                        <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-800" data-lenis-prevent="true">
                            {!query.trim() ? (
                                <div className="flex flex-col items-center justify-center py-16 px-6 text-slate-300 dark:text-slate-600 gap-3 text-center">
                                    <Users size={40} className="opacity-50" />
                                    <p className="text-sm text-slate-400">Search for people to add to the group</p>
                                </div>
                            ) : isUsersLoading || query !== debouncedQuery ? (
                                <div className="space-y-1 p-2">
                                    {[...Array(4)].map((_, i) => (
                                        <div key={i} className="flex items-center gap-3 px-3 py-3 rounded-xl">
                                            <div className="w-12 h-12 rounded-2xl animate-shimmer shrink-0" />
                                            <div className="flex-1 space-y-2">
                                                <div className="h-3.5 rounded-full animate-shimmer" style={{ width: `${50 + i * 12}%` }} />
                                                <div className="h-2.5 rounded-full animate-shimmer" style={{ width: `${35 + i * 8}%` }} />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : filteredUsers.length === 0 ? (
                                <div className="flex flex-col items-center justify-center py-16 text-slate-400 gap-2">
                                    <Search size={24} className="opacity-40" />
                                    <p className="text-sm">No people found for "{query}"</p>
                                </div>
                            ) : (
                                <div className="py-2">
                                    {filteredUsers.map((user: any, i) => {
                                        const full = [user.firstName, user.lastName].filter(Boolean).join(" ") || user.name || "User";
                                        const sel = isSelected(user._id);
                                        return (
                                            <motion.div
                                                key={user._id}
                                                initial={{ opacity: 0, x: -10 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                transition={{ delay: i * 0.04 }}
                                                onClick={() => toggleUser(user)}
                                                className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors mx-2 rounded-2xl"
                                            >
                                                <div className="relative w-12 h-12 shrink-0">
                                                    <div className="w-full h-full rounded-2xl bg-linear-to-br from-slate-200 to-slate-300 dark:from-slate-700 dark:to-slate-600 flex items-center justify-center overflow-hidden ring-2 ring-white dark:ring-slate-900">
                                                        {user.avatar
                                                            ? <img src={user.avatar} alt={full} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                                            : <span className="text-base font-bold text-slate-500 dark:text-slate-300">{full.charAt(0).toUpperCase()}</span>
                                                        }
                                                    </div>
                                                    {isUserOnline(user._id) && (
                                                        <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-900 z-20" />
                                                    )}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <h4 className="font-bold text-[14px] text-slate-900 dark:text-white truncate">{full}</h4>
                                                    <p className="text-[12px] text-slate-400 truncate mt-0.5">{user.username ? `@${user.username}` : ""}</p>
                                                </div>
                                                {/* Selection indicator */}
                                                <div className={cn(
                                                    "w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-all",
                                                    sel
                                                        ? "border-blue-600 bg-blue-600"
                                                        : "border-slate-300 dark:border-slate-600"
                                                )}>
                                                    {sel && <CheckCircle2 size={14} className="text-white fill-white" />}
                                                </div>
                                            </motion.div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </motion.div>
                )}

                {/* ── Step 2: Name the Group ── */}
                {step === "name" && (
                    <motion.div
                        key="name"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        transition={{ duration: 0.2 }}
                        className="flex flex-col flex-1 overflow-y-auto"
                        data-lenis-prevent="true"
                    >
                        {/* Selected avatars preview */}
                        <div className="px-6 py-8 flex flex-col items-center gap-5">
                            {/* Overlapping avatar stack */}
                            <div className="flex -space-x-3">
                                {selected.slice(0, 5).map((u, i) => (
                                    <div
                                        key={u._id}
                                        className="w-12 h-12 rounded-2xl border-2 border-white dark:border-black bg-slate-50 flex items-center justify-center overflow-hidden shrink-0"
                                        style={{ zIndex: selected.length - i }}
                                    >
                                        {u.avatar
                                            ? <img src={u.avatar} alt={u.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                            : <span className="text-sm font-bold text-slate-500">{u.name.charAt(0).toUpperCase()}</span>
                                        }
                                    </div>
                                ))}
                                {selected.length > 5 && (
                                    <div className="w-12 h-12 rounded-2xl border-2 border-white dark:border-black bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-[11px] font-bold text-slate-500 dark:text-slate-300">
                                        +{selected.length - 5}
                                    </div>
                                )}
                            </div>
                            <p className="text-[13px] text-slate-500 dark:text-slate-400 text-center">
                                {selected.map(u => u.name.split(" ")[0]).join(", ")}
                            </p>
                        </div>

                        {/* Group name input */}
                        <div className="px-5">
                            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2 block">
                                Group Name
                            </label>
                            <input
                                ref={inputRef}
                                type="text"
                                placeholder="e.g. Project Alpha, Study Group…"
                                value={groupName}
                                onChange={e => setGroupName(e.target.value)}
                                onKeyDown={e => { if (e.key === "Enter" && groupName.trim()) handleCreate(); }}
                                maxLength={50}
                                className="w-full px-4 py-3.5 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-2xl text-[14px] text-slate-800 dark:text-slate-100 placeholder-slate-400 outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-400 transition-all"
                            />
                            <p className="text-[11px] text-slate-400 mt-1.5 text-right">{groupName.length}/50</p>
                        </div>

                        {/* Create button */}
                        <div className="px-5 mt-4">
                            <button
                                onClick={handleCreate}
                                disabled={!groupName.trim() || isCreatingChat}
                                className={cn(
                                    "w-full py-4 rounded-2xl font-semibold text-[14px] flex items-center justify-center gap-2 transition-all",
                                    groupName.trim() && !isCreatingChat
                                        ? "bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                                        : "bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed"
                                )}
                            >
                                {isCreatingChat ? <Loader2 size={16} className="animate-spin" /> : <Users size={16} />}
                                {isCreatingChat ? "Creating…" : "Create Group"}
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
