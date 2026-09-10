"use client";

import React, { useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useVoicePlaybackStore } from "@/hooks/useVoicePlaybackStore";
import { cn } from "@/lib/utils";
import { useSession } from "next-auth/react";

export default function TypingIndicator({ chatId, isGroup = false }: { chatId: string; isGroup?: boolean }) {
    const { data: session } = useSession();
    const currentUserId = (session?.user as any)?.id || (session?.user as any)?._id;
    const typingUsersMap = useVoicePlaybackStore((s) => s.typingUsers);
    
    const usersInChat = useMemo(() => {
        const chatMap = typingUsersMap.get(chatId);
        if (!chatMap) return [];
        return Array.from(chatMap.entries())
            .filter(([userId]) => userId !== currentUserId?.toString())
            .map(([userId, info]) => ({
                userId,
                ...info
            }));
    }, [typingUsersMap, chatId, currentUserId]);

    if (usersInChat.length === 0) return null;

    const names = usersInChat.map(u => u.name);
    let statusText = "";
    if (names.length === 1) {
        statusText = `${names[0]} is typing...`;
    } else if (names.length === 2) {
        statusText = `${names[0]} and ${names[1]} are typing...`;
    } else if (names.length > 2) {
        statusText = `${names[0]} and ${names.length - 1} others are typing...`;
    }

    return (
        <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col gap-1.5 ml-2 mb-4 mt-2 self-start"
        >
            <div className="flex items-end gap-2.5">
                {isGroup && (
                    <div className="flex -space-x-2 mr-0.5">
                        {usersInChat.slice(0, 3).map((user, i) => (
                            <div 
                                key={user.userId} 
                                style={{ zIndex: usersInChat.length - i }}
                                className="w-[28px] h-[28px] rounded-[10px] border-2 border-white bg-slate-100 overflow-hidden shrink-0 shadow-sm flex items-center justify-center transform transition-transform hover:scale-110"
                            >
                                {user.avatar ? (
                                    <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                ) : (
                                    <span className="text-[10px] font-bold text-slate-500 uppercase">
                                        {user.name.charAt(0)}
                                    </span>
                                )}
                            </div>
                        ))}
                    </div>
                )}
                
                <div className={cn(
                    "bg-white border border-slate-100 shadow-sm text-slate-400 px-4 py-2.5 rounded-[18px] rounded-bl-[4px] flex items-center gap-1.5 min-h-[38px] max-w-fit",
                    !isGroup && "ml-1"
                )}>
                    <div 
                        className="w-[6px] h-[6px] rounded-full bg-slate-500"
                        style={{ animation: 'typing-dot-bounce 0.8s infinite ease-in-out', animationDelay: '0ms' }}
                    />
                    <div 
                        className="w-[6px] h-[6px] rounded-full bg-slate-500"
                        style={{ animation: 'typing-dot-bounce 0.8s infinite ease-in-out', animationDelay: '150ms' }}
                    />
                    <div 
                        className="w-[6px] h-[6px] rounded-full bg-slate-500"
                        style={{ animation: 'typing-dot-bounce 0.8s infinite ease-in-out', animationDelay: '300ms' }}
                    />
                </div>
            </div>
            {usersInChat.length > 1 && (
                <span className="text-[11px] text-slate-400/80 font-bold ml-[40px] uppercase tracking-wider animate-in fade-in slide-in-from-left-2 duration-300">
                    {statusText}
                </span>
            )}
        </motion.div>
    );
}
