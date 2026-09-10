import React, { useEffect, useState } from "react";
import { X, Loader2, UserX, Shield } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import apiClient from "@/lib/api-client";
import { BlockedUser } from "@/types/settings";

interface BlockedUsersModalProps {
    isOpen: boolean;
    onClose: () => void;
    newBlockUsername: string;
    setNewBlockUsername: (username: string) => void;
    blockedList: BlockedUser[];
    setBlockedList: React.Dispatch<React.SetStateAction<BlockedUser[]>> | ((list: BlockedUser[]) => void);
    triggerChange: () => void;
}

export function BlockedUsersModal({
    isOpen,
    onClose,
    newBlockUsername,
    setNewBlockUsername,
    blockedList,
    setBlockedList,
    triggerChange
}: BlockedUsersModalProps) {
    const [loading, setLoading] = useState(false);
    const [actionLoading, setActionLoading] = useState(false);

    useEffect(() => {
        if (!isOpen) return;
        const fetchBlocked = async () => {
            setLoading(true);
            try {
                const res = await apiClient.get('/users/blocked');
                if (Array.isArray(res.data)) {
                    setBlockedList(res.data.map((u: any) => ({
                        id: u.id || u._id || String(u),
                        username: u.username || u.name || "user",
                        name: u.name || u.username || "User",
                        avatar: u.avatar || null,
                        date: u.blockedAt ? new Date(u.blockedAt).toLocaleDateString() : "Active"
                    })));
                }
            } catch {
                // silent
            } finally {
                setLoading(false);
            }
        };
        fetchBlocked();
    }, [isOpen, setBlockedList]);

    const handleBlock = async () => {
        const clean = newBlockUsername.trim().replace(/^@/, '');
        if (!clean) {
            toast.error("Please enter a valid username or user ID");
            return;
        }
        setActionLoading(true);
        try {
            const res = await apiClient.post(`/users/block/${encodeURIComponent(clean)}`);
            const blockedUser = res.data?.user || { id: res.data?.id || Math.random().toString(), username: clean };
            
            setBlockedList([
                ...blockedList.filter(u => u.id !== blockedUser.id),
                { 
                    id: blockedUser.id, 
                    username: blockedUser.username || clean, 
                    name: blockedUser.name || blockedUser.username || clean,
                    avatar: blockedUser.avatar || null,
                    date: "Today" 
                }
            ]);
            toast.success(`User @${clean} has been blocked`);
            setNewBlockUsername("");
            triggerChange();
        } catch (error: any) {
            toast.error(error?.response?.data?.message || `Failed to block @${clean}`);
        } finally {
            setActionLoading(false);
        }
    };

    const handleUnblock = async (user: { id: string; username: string }) => {
        try {
            await apiClient.post(`/users/unblock/${encodeURIComponent(user.id)}`);
            setBlockedList(blockedList.filter(u => u.id !== user.id));
            toast.success(`User @${user.username} unblocked`);
            triggerChange();
        } catch (error: any) {
            toast.error(error?.response?.data?.message || `Failed to unblock @${user.username}`);
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 bg-slate-900/50 dark:bg-black/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
                    <motion.div 
                        initial={{ scale: 0.95, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.95, opacity: 0 }}
                        transition={{ duration: 0.15 }}
                        className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-6 w-full max-w-md shadow-2xl relative space-y-4"
                    >
                        <button 
                            onClick={onClose}
                            className="absolute right-4 top-4 text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer border-none bg-transparent"
                            title="Close"
                        >
                            <X size={18} />
                        </button>
                        
                        <div>
                            <h3 className="text-base font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
                                <UserX size={18} className="text-red-500" />
                                Blocked Users
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium mt-1">
                                Restricted accounts cannot send messages or view direct job proposals ({blockedList.length} blocked).
                            </p>
                        </div>
                        
                        <div className="flex gap-2">
                            <input 
                                type="text"
                                value={newBlockUsername}
                                onChange={(e) => setNewBlockUsername(e.target.value)}
                                placeholder="Enter username (e.g. johndoe)..."
                                className="flex-1 h-9 px-3.5 rounded-[9px] text-xs font-medium bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-slate-900 dark:text-zinc-100 outline-none w-full focus:border-indigo-500"
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                        e.preventDefault();
                                        handleBlock();
                                    }
                                }}
                            />
                            <button 
                                onClick={handleBlock}
                                disabled={actionLoading}
                                className="h-9 px-4 bg-red-600 hover:bg-red-700 text-white rounded-[9px] text-xs font-bold transition-all cursor-pointer border-none disabled:opacity-50 flex items-center gap-1.5 shrink-0 active:scale-95 shadow-2xs"
                            >
                                {actionLoading ? <Loader2 size={13} className="animate-spin" /> : null}
                                Block
                            </button>
                        </div>

                        <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                            {loading ? (
                                <div className="flex items-center justify-center py-8 text-slate-400">
                                    <Loader2 size={20} className="animate-spin text-indigo-600" />
                                </div>
                            ) : blockedList.length > 0 ? (
                                blockedList.map((user) => (
                                    <div 
                                        key={user.id} 
                                        className="flex items-center justify-between p-3 bg-slate-50 dark:bg-zinc-950/80 border border-slate-100 dark:border-zinc-800/80 rounded-[9px]"
                                    >
                                        <div className="flex items-center gap-2.5 min-w-0">
                                            {user.avatar ? (
                                                <img 
                                                    src={user.avatar} 
                                                    alt={user.username} 
                                                    className="w-8 h-8 rounded-full object-cover shrink-0 border border-slate-200 dark:border-zinc-700" 
                                                />
                                            ) : (
                                                <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-zinc-800 flex items-center justify-center text-xs font-bold text-slate-600 dark:text-zinc-300 shrink-0 uppercase">
                                                    {(user.username || 'U')[0]}
                                                </div>
                                            )}
                                            <div className="flex flex-col min-w-0">
                                                <span className="text-xs font-bold text-slate-900 dark:text-zinc-100 truncate">
                                                    {user.name && user.name !== user.username ? user.name : `@${user.username}`}
                                                </span>
                                                <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-medium">
                                                    @{user.username} {user.date ? `• ${user.date}` : ''}
                                                </span>
                                            </div>
                                        </div>
                                        <button 
                                            onClick={() => handleUnblock(user)}
                                            className="px-3 py-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 rounded-[9px] transition-all cursor-pointer border-none bg-transparent shrink-0 active:scale-95"
                                        >
                                            Unblock
                                        </button>
                                    </div>
                                ))
                            ) : (
                                <div className="text-center py-6 text-xs font-medium text-slate-400 dark:text-zinc-500">
                                    No accounts are currently blocked.
                                </div>
                            )}
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}

