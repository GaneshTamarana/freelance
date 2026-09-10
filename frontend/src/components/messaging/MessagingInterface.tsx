"use client";

import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import ConversationList from "./ConversationList";
import ChatWindow from "./ChatWindow";
import { useSocket } from "@/context/ChatSocketContext";
import apiClient from "@/lib/api-client";
import { MessageSquarePlus, MessageSquare, Briefcase, Info, X, Plus, SquarePen, MoreVertical } from "lucide-react";
import { toast } from "sonner";

// Tabs shown in the freelance messages inbox
type InboxTab = "general" | "workroom";

interface MessagingInterfaceProps {
    subtitle?: string;
    role?: "client" | "seller";
}

export default function MessagingInterface({ subtitle, role: propRole }: MessagingInterfaceProps) {
    const pathname = usePathname();
    const role = propRole || (pathname?.startsWith("/seller") ? "seller" : pathname?.startsWith("/client") ? "client" : undefined);
    const { socket } = useSocket();
    const router = useRouter();
    const [activeTab, setActiveTab] = useState<InboxTab>("general");
    const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);

    const handleSelectConversation = (id: string | null) => {
        if (!id) {
            setSelectedConversationId(null);
            return;
        }
        setSelectedConversationId(id);
    };

    // Separate lists per type — fetched independently so pagination can differ
    const [generalConvs, setGeneralConvs] = useState<any[]>([]);
    const [workroomConvs, setWorkroomConvs] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    // Smart default tab initialization tracker
    const hasInitializedTabRef = useRef(false);

    // First-visit tooltip state
    const [showTooltip, setShowTooltip] = useState(false);

    useEffect(() => {
        if (typeof window !== "undefined") {
            const hasSeen = localStorage.getItem("has_seen_inbox_tab_tooltip");
            if (!hasSeen) {
                setShowTooltip(true);
            }
        }
    }, []);

    const dismissTooltip = () => {
        setShowTooltip(false);
        if (typeof window !== "undefined") {
            localStorage.setItem("has_seen_inbox_tab_tooltip", "true");
        }
    };

    const searchParams = useSearchParams();
    const targetRecipientId = searchParams?.get('recipientId') || searchParams?.get('userId');

    const fetchConversations = useCallback(async () => {
        setLoading(true);
        try {
            const roleParam = role ? `&role=${role}` : '';
            const [generalRes, workroomRes] = await Promise.all([
                apiClient.get(`/conversations?type=general_chat&scope=freelance${roleParam}&limit=50`).catch(err => {
                    console.warn('[MessagingInterface] General chat fetch error:', err?.message || err);
                    return { data: [] };
                }),
                apiClient.get(`/conversations?type=workroom_chat&scope=freelance${roleParam}&limit=50`).catch(err => {
                    console.warn('[MessagingInterface] Workroom chat fetch error:', err?.message || err);
                    return { data: [] };
                }),
            ]);
            const genList = generalRes?.data?.conversations || generalRes?.data || [];
            const workList = workroomRes?.data?.conversations || workroomRes?.data || [];
            setGeneralConvs(Array.isArray(genList) ? genList : []);
            setWorkroomConvs(Array.isArray(workList) ? workList : []);

            // Smart default tab selection on initial load
            if (!hasInitializedTabRef.current) {
                hasInitializedTabRef.current = true;

                if (targetRecipientId) {
                    const matchInGen = genList.find((c: any) =>
                        c.recipient?._id === targetRecipientId ||
                        c.recipient?.id === targetRecipientId ||
                        c.participants?.some((p: any) => (p._id || p.id || p) === targetRecipientId)
                    );
                    const matchInWork = workList.find((c: any) =>
                        c.recipient?._id === targetRecipientId ||
                        c.recipient?.id === targetRecipientId ||
                        c.participants?.some((p: any) => (p._id || p.id || p) === targetRecipientId)
                    );
                    if (matchInGen) {
                        setActiveTab("general");
                        setSelectedConversationId(matchInGen._id || matchInGen.id);
                    } else if (matchInWork) {
                        setActiveTab("workroom");
                        setSelectedConversationId(matchInWork._id || matchInWork.id);
                    }
                } else {
                    const genUnreadCount = genList.reduce((n: number, c: any) => n + (c.unreadCount || 0), 0);
                    const workUnreadCount = workList.reduce((n: number, c: any) => n + (c.unreadCount || 0), 0);

                    if (workUnreadCount > 0) {
                        setActiveTab("workroom");
                    } else if (genUnreadCount > 0) {
                        setActiveTab("general");
                    }
                }
            }
        } catch (err) {
            console.error("[MessagingInterface] Failed to fetch conversations", err);
        } finally {
            setLoading(false);
        }
    }, [targetRecipientId, role]);

    const handleMessageSent = useCallback((convId: string, newMessage: any) => {
        const updateList = (prev: any[]) => {
            const index = prev.findIndex(c => c._id === convId);
            if (index === -1) return prev;
            const updated = [...prev];
            const target = { ...updated[index] };
            target.lastMessage = {
                content: newMessage.content,
                createdAt: newMessage.createdAt || new Date().toISOString(),
                senderId: typeof newMessage.senderId === 'object' ? newMessage.senderId._id : newMessage.senderId
            };
            target.updatedAt = new Date().toISOString();
            updated.splice(index, 1);
            return [target, ...updated];
        };

        setGeneralConvs(prev => updateList(prev));
        setWorkroomConvs(prev => updateList(prev));
    }, []);

    useEffect(() => {
        fetchConversations();
    }, [fetchConversations]);

    useEffect(() => {
        if (!socket) return;

        const handleIncomingSocketMessage = (msg: any) => {
            if (!msg) return;
            const convId = typeof msg.conversationId === 'object' ? msg.conversationId?._id : msg.conversationId;
            if (convId) {
                handleMessageSent(convId, msg);
            }
        };

        socket.on("new-message", handleIncomingSocketMessage);
        socket.on("conversation_updated", () => {
            fetchConversations();
        });

        return () => {
            socket.off("new-message", handleIncomingSocketMessage);
            socket.off("conversation_updated");
        };
    }, [socket, handleMessageSent, fetchConversations]);

    const allConvs = useMemo(() => generalConvs, [generalConvs]);
    const totalUnreadCount = useMemo(() => allConvs.reduce((n, c) => n + (c.unreadCount || 0), 0), [allConvs]);

    return (
        <div className="flex h-full min-h-0 w-full bg-transparent gap-5 relative z-10 font-plus-jakarta overflow-hidden">
            {/* Sidebar Container */}
            <div className={`w-[360px] lg:w-[380px] bg-white dark:bg-zinc-950 rounded-md border border-slate-200/80 dark:border-zinc-800 shadow-xl flex flex-col shrink-0 overflow-hidden ${selectedConversationId ? 'hidden md:flex' : 'flex'}`}>
                
                {/* Header (Title & Action Buttons) */}
                <div className="p-4 pb-2 flex items-start justify-between gap-3 shrink-0 bg-white dark:bg-zinc-950 border-b border-slate-100 dark:border-zinc-800/80">
                    <div className="flex flex-col min-w-0">
                        <h2 className="text-xl font-semibold text-slate-900 dark:text-white tracking-tight leading-snug">
                            Messages
                        </h2>
                        {totalUnreadCount > 0 ? (
                            <p className="text-xs font-bold text-[#0066FF] dark:text-[#3385FF] mt-0.5">
                                {totalUnreadCount} unread
                            </p>
                        ) : null}
                    </div>
                </div>

                <ConversationList
                    conversations={allConvs}
                    selectedId={selectedConversationId}
                    onSelect={handleSelectConversation}
                    loading={loading}
                />
            </div>

            {/* Main Content */}
            <div className={`flex-1 bg-white dark:bg-zinc-950 rounded-3xl border border-slate-200/80 dark:border-zinc-800 shadow-2xs flex flex-col overflow-hidden ${!selectedConversationId ? 'hidden md:flex' : 'flex'}`}>
                {selectedConversationId ? (
                    <ChatWindow
                        conversationId={selectedConversationId}
                        onBack={() => handleSelectConversation(null)}
                        onMessageSent={handleMessageSent}
                    />
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-slate-50/50 dark:bg-zinc-900/30">
                        <div className="w-20 h-20 bg-indigo-50 dark:bg-indigo-950/40 rounded-full flex items-center justify-center mb-5 text-indigo-600 dark:text-indigo-400 shadow-2xs border border-indigo-100/80 dark:border-indigo-900/40">
                            <MessageSquarePlus size={40} />
                        </div>
                        <h3 className="text-body-reg sm:text-heading-h4 font-extrabold text-slate-900 dark:text-white mb-2">
                            {activeTab === "workroom" ? "Your Workroom Chats" : "Your Messages"}
                        </h3>
                        <p className="text-slate-500 dark:text-zinc-400 max-w-sm font-medium text-caption leading-relaxed">
                            {activeTab === "workroom"
                                ? "Select a workroom conversation to continue on an active project."
                                : "Select a conversation from the sidebar to start chatting."}
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
