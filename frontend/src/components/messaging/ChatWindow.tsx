"use client";

import React, { useEffect, useState, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useSocket } from "@/context/ChatSocketContext";
import { useSession } from "next-auth/react";
import { Send, Paperclip, ImageIcon, Smile, ArrowLeft, Info, Star, MoreVertical, Briefcase, ShieldCheck, ExternalLink, Mail, BellOff, Bell, User, Check, Archive, Sparkles, Calendar, Layers, CheckCircle2, ArrowRight } from "lucide-react";
import UserAvatar from '@/components/ui/UserAvatar';
import apiClient from "@/lib/api-client";
import { format } from "date-fns";
import { toast } from "sonner";
import EmojiSelector from "@/components/Common/EmojiSelector";
import { isContactInfoBlocked } from "@/utils/messageModeration";
import CreateCustomOfferModal from "./CreateCustomOfferModal";

function parseCustomOffer(content: string) {
    if (!content || typeof content !== 'string') return null;
    try {
        if (content.includes('[CUSTOM_OFFER]')) {
            const jsonPart = content.split(/\[CUSTOM_OFFER\]\s*/)[1];
            if (jsonPart) {
                const parsed = JSON.parse(jsonPart.trim());
                if (parsed && typeof parsed === 'object' && parsed.price) {
                    return parsed;
                }
            }
        }
    } catch (e) {
        console.error("Failed to parse custom offer JSON", e);
    }
    return null;
}

interface Message {
    _id: string;
    conversationId: string;
    senderId: { _id: string, name: string, avatar?: string };
    content: string;
    createdAt: string;
    type: string;
}

interface ChatWindowProps {
    conversationId: string;
    onStartCall?: (type: 'voice' | 'video') => void;
    onBack?: () => void;
    onMessageSent?: (conversationId: string, message: any) => void;
}

export default function ChatWindow({ conversationId, onStartCall, onBack, onMessageSent }: ChatWindowProps) {
    const router = useRouter();
    const pathname = usePathname();
    const { socket } = useSocket();
    const { data: session } = useSession();

    const sessionRoles: string[] = (session?.user as any)?.roles || [];
    const normRoles = sessionRoles.map(r => String(r).toLowerCase());
    const isSellerSide = Boolean(pathname?.startsWith('/seller'));
    const [messages, setMessages] = useState<Message[]>([]);
    const [inputValue, setInputValue] = useState("");
    const [loading, setLoading] = useState(false);
    const [conversation, setConversation] = useState<any>(null);
    const chatContainerRef = useRef<HTMLDivElement>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const [isTyping, setIsTyping] = useState(false);
    const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const [showRegexWarning, setShowRegexWarning] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const emojiTriggerRef = useRef<HTMLButtonElement>(null);
    const [isStarred, setIsStarred] = useState(false);
    const [isArchived, setIsArchived] = useState(false);
    const [isUnread, setIsUnread] = useState(false);
    const [showMenu, setShowMenu] = useState(false);
    const [showInfoPopover, setShowInfoPopover] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const [isOfferModalOpen, setIsOfferModalOpen] = useState(false);

    const menuRef = useRef<HTMLDivElement>(null);
    const infoRef = useRef<HTMLDivElement>(null);

    const syncArchiveState = React.useCallback(() => {
        if (!conversationId) return;
        try {
            const archivedRaw = localStorage.getItem("freelance_archived_chats");
            const archivedList: string[] = archivedRaw ? JSON.parse(archivedRaw) : [];

            const unarchivedRaw = localStorage.getItem("freelance_unarchived_chats");
            const unarchivedList: string[] = unarchivedRaw ? JSON.parse(unarchivedRaw) : [];

            if (unarchivedList.includes(conversationId)) {
                setIsArchived(false);
            } else if (archivedList.includes(conversationId)) {
                setIsArchived(true);
            } else {
                setIsArchived(Boolean(conversation?.freelanceStatus === 'archived' || conversation?.isArchived));
            }
        } catch (e) {
            console.error("Error reading archive state", e);
        }
    }, [conversationId, conversation?.freelanceStatus, conversation?.isArchived]);

    // Sync starred, archived and unread states from localStorage and conversation object
    useEffect(() => {
        if (!conversationId) return;
        try {
            const starredRaw = localStorage.getItem("freelance_starred_chats");
            const starredList: string[] = starredRaw ? JSON.parse(starredRaw) : [];
            setIsStarred(starredList.includes(conversationId) || !!conversation?.isStarred || !!conversation?.isPinned);

            const unreadRaw = localStorage.getItem("freelance_unread_chats");
            const unreadList: string[] = unreadRaw ? JSON.parse(unreadRaw) : [];
            setIsUnread(unreadList.includes(conversationId) || (conversation?.unreadCount || 0) > 0);

            syncArchiveState();
        } catch (e) {
            console.error("Error reading chat flags", e);
        }
    }, [conversationId, conversation, syncArchiveState]);

    useEffect(() => {
        const onArchiveChanged = () => syncArchiveState();
        window.addEventListener("chat-archived-changed", onArchiveChanged);
        return () => window.removeEventListener("chat-archived-changed", onArchiveChanged);
    }, [syncArchiveState]);

    const handleToggleStar = () => {
        if (!conversationId) return;
        const nextState = !isStarred;
        setIsStarred(nextState);
        try {
            const starredRaw = localStorage.getItem("freelance_starred_chats");
            let starredList: string[] = starredRaw ? JSON.parse(starredRaw) : [];
            if (nextState) {
                if (!starredList.includes(conversationId)) starredList.push(conversationId);
            } else {
                starredList = starredList.filter(id => id !== conversationId);
            }
            localStorage.setItem("freelance_starred_chats", JSON.stringify(starredList));
            window.dispatchEvent(new Event("chat-starred-changed"));
            apiClient.patch(`/conversations/${conversationId}`, { isStarred: nextState }).catch(() => { });
        } catch (e) {
            console.error("Error toggling star", e);
        }
        toast.success(nextState ? "Conversation starred" : "Removed from starred");
    };

    const handleToggleArchive = () => {
        if (!conversationId) return;
        const nextState = !isArchived;
        setIsArchived(nextState);
        setShowMenu(false);
        try {
            const archivedRaw = localStorage.getItem("freelance_archived_chats");
            let archivedList: string[] = archivedRaw ? JSON.parse(archivedRaw) : [];

            const unarchivedRaw = localStorage.getItem("freelance_unarchived_chats");
            let unarchivedList: string[] = unarchivedRaw ? JSON.parse(unarchivedRaw) : [];

            if (nextState) {
                // User wants to ARCHIVE
                if (!archivedList.includes(conversationId)) archivedList.push(conversationId);
                unarchivedList = unarchivedList.filter(id => id !== conversationId);
            } else {
                // User wants to UNARCHIVE
                archivedList = archivedList.filter(id => id !== conversationId);
                if (!unarchivedList.includes(conversationId)) unarchivedList.push(conversationId);
            }

            localStorage.setItem("freelance_archived_chats", JSON.stringify(archivedList));
            localStorage.setItem("freelance_unarchived_chats", JSON.stringify(unarchivedList));
            window.dispatchEvent(new Event("chat-archived-changed"));

            // Update in-memory conversation state so subsequent renders retain the state
            setConversation((prev: any) => prev ? {
                ...prev,
                isArchived: nextState,
                freelanceStatus: nextState ? 'archived' : 'active'
            } : prev);

            // Call backend toggle endpoint (and fallback patch for backwards compatibility)
            apiClient.patch(`/conversations/${conversationId}/toggle-archive`, { isArchived: nextState }).catch(() => {
                apiClient.patch(`/conversations/${conversationId}`, { isArchived: nextState }).catch(() => { });
            });
        } catch (e) {
            console.error("Error toggling archive", e);
        }
        toast.success(nextState ? "Conversation archived" : "Conversation unarchived");
    };

    const handleToggleUnread = () => {
        if (!conversationId) return;
        const nextState = !isUnread;
        setIsUnread(nextState);
        setShowMenu(false);
        try {
            const unreadRaw = localStorage.getItem("freelance_unread_chats");
            let unreadList: string[] = unreadRaw ? JSON.parse(unreadRaw) : [];
            if (nextState) {
                if (!unreadList.includes(conversationId)) unreadList.push(conversationId);
            } else {
                unreadList = unreadList.filter(id => id !== conversationId);
            }
            localStorage.setItem("freelance_unread_chats", JSON.stringify(unreadList));
            window.dispatchEvent(new Event("chat-unread-changed"));
            apiClient.patch(`/conversations/${conversationId}/read`, { unread: nextState }).catch(() => { });
        } catch (e) {
            console.error("Error toggling unread state", e);
        }
        toast.success(nextState ? "Conversation marked as unread" : "Conversation marked as read");
    };

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
                setShowMenu(false);
            }
            if (infoRef.current && !infoRef.current.contains(e.target as Node)) {
                setShowInfoPopover(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleEmojiClick = (emojiData: any) => {
        setInputValue(prev => prev + emojiData.emoji);
    };

    // Auto-resize textarea
    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
            textareaRef.current.style.height = inputValue ? `${Math.min(textareaRef.current.scrollHeight, 120)}px` : 'auto';
        }
    }, [inputValue]);

    const scrollToBottom = (behavior: ScrollBehavior = "smooth") => {
        if (chatContainerRef.current) {
            chatContainerRef.current.scrollTo({
                top: chatContainerRef.current.scrollHeight,
                behavior
            });
        }
    };

    useEffect(() => {
        if (!conversationId) return;

        // Fetch conversation details
        apiClient.get(`/conversations/${conversationId}`)
            .then(res => setConversation(res.data))
            .catch(err => console.error("Failed to fetch conversation details", err));

        // Fetch messages
        setLoading(true);
        apiClient.get(`/messages/${conversationId}?limit=50`)
            .then(res => {
                const msgs = Array.isArray(res.data) ? res.data : (res.data?.messages || []);
                setMessages(msgs);
                setTimeout(() => scrollToBottom("auto"), 50);
            })
            .catch(err => console.error('Failed to fetch messages', err))
            .finally(() => setLoading(false));

        // Join socket room
        socket?.emit('join-conversation', { conversationId });

        return () => {
            socket?.emit('leave-conversation', { conversationId });
        };
    }, [conversationId, socket]);

    useEffect(() => {
        if (!socket) return;

        const handleNewMessage = (msg: Message) => {
            const msgConvId = typeof msg.conversationId === 'object' ? (msg.conversationId as any)?._id : msg.conversationId;
            if (msgConvId === conversationId) {
                setMessages(prev => {
                    if (prev.some(m => m._id === msg._id)) return prev;
                    return [...prev, msg];
                });
                if (onMessageSent) {
                    onMessageSent(conversationId, msg);
                }
                setTimeout(() => scrollToBottom("smooth"), 50);
            }
        };

        socket.on('new-message', handleNewMessage);

        return () => {
            socket.off('new-message', handleNewMessage);
        };
    }, [conversationId, socket]);

    // Handle typing
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const val = e.target.value;
        setInputValue(val);

        if (conversation?.type === 'general_chat' && isContactInfoBlocked(val)) {
            setShowRegexWarning(true);
        } else {
            setShowRegexWarning(false);
        }

        if (!isTyping && socket) {
            setIsTyping(true);
            socket.emit('typing-start', { conversationId });
        }

        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

        typingTimeoutRef.current = setTimeout(() => {
            setIsTyping(false);
            if (socket) socket.emit('typing-stop', { conversationId });
        }, 1000);
    };

    const handleAttachmentClick = () => {
        if (fileInputRef.current) {
            fileInputRef.current.click();
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (conversation?.type === 'general_chat') {
            const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
            if (!allowedTypes.includes(file.type)) {
                toast.error("Attachments in pre-hire chats are limited to images and PDFs only.");
                return;
            }
            if (file.size > 5 * 1024 * 1024) {
                toast.error("File size must be under 5MB in pre-hire chats.");
                return;
            }
        }
        toast.info(`Selected file: ${file.name}. Attachments are restricted to active project Workrooms.`);
    };

    const handleSend = async () => {
        if (!inputValue.trim()) return;

        const content = inputValue;

        // Message Moderation: Comprehensive check for contact details / off-platform links in pre-hire chat (general_chat)
        if (conversation?.type === 'general_chat' && isContactInfoBlocked(content)) {
            setShowRegexWarning(true);
            toast.error("For your security, sharing contact details (emails, phone numbers, WhatsApp, Telegram, or off-platform links) is not allowed before a contract begins.");
            return;
        }

        setInputValue("");
        setShowRegexWarning(false);

        try {
            // Ensure server has marked this conversation active if unarchived
            if (!isArchived && conversation?.freelanceStatus === 'archived') {
                await apiClient.patch(`/conversations/${conversationId}/toggle-archive`, { isArchived: false }).catch(() => { });
                setConversation((prev: any) => prev ? { ...prev, freelanceStatus: 'active', isArchived: false } : prev);
            }

            const { data: newMessage } = await apiClient.post("/messages", {
                conversationId,
                content: content.trim(),
                type: 'text'
            });

            const formattedMessage = {
                ...newMessage,
                senderId: typeof newMessage.senderId === 'string'
                    ? {
                        _id: newMessage.senderId,
                        name: session?.user?.name || "Me",
                        avatar: session?.user?.image || ""
                    }
                    : newMessage.senderId
            };

            setMessages(prev => {
                if (prev.some(m => m._id === formattedMessage._id)) return prev;
                return [...prev, formattedMessage];
            });
            if (onMessageSent) {
                onMessageSent(conversationId, formattedMessage);
            }
            setTimeout(() => scrollToBottom("smooth"), 50);
        } catch (err) {
            console.error("Failed to send message", err);
            toast.error("Failed to send message. Please check your connection.");
            setInputValue(content);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const currentUserId = session?.user ? ((session.user as any).id || (session.user as any)._id || (session.user as any).userId) : undefined;
    const other = conversation?.participants?.find((p: any) => {
        const u = p.userId;
        const uid = typeof u === 'object' ? u?._id?.toString() : u?.toString();
        return uid && currentUserId && uid !== currentUserId.toString();
    });
    const otherParticipant = other?.userId;
    const otherObj = (typeof otherParticipant === 'object' ? otherParticipant : null) as any;
    // otherUserId: the User._id of the other participant (used for profile/hire links)
    const otherUserId = otherObj?._id || otherObj?.id || (typeof otherParticipant === 'string' ? otherParticipant : '');

    const isClientParticipant = otherObj && (
        ((otherObj.roles || []).map((r: string) => r.toLowerCase()).includes('client')) ||
        otherObj.role?.toLowerCase() === 'client'
    );
    // Only show profile link when the other participant is clearly identifiable
    const profileUrl = isClientParticipant
        ? `/profile/client/${otherUserId}`
        : `/profile/seller/${otherUserId}`;

    // hireUrl always uses the User._id of the other participant (seller route looks up by userId)
    const targetFreelancerId = otherUserId;
    const hireUrl = targetFreelancerId ? `/profile/seller/${targetFreelancerId}/hire` : '/marketplace';

    const freelanceOrderObj = typeof conversation?.freelanceOrderId === 'object' ? conversation?.freelanceOrderId : null;
    const otherFirstName = otherObj?.firstName || "";
    const otherLastName = otherObj?.lastName || "";
    const otherFullName = otherFirstName || otherLastName ? `${otherFirstName} ${otherLastName}`.trim() : (otherObj?.name || "");

    const otherCompanyName = isSellerSide
        ? (otherObj?.companyName ||
            otherObj?.employerData?.companyName ||
            otherObj?.clientProfile?.companyName ||
            (conversation as any)?.recipient?.companyName ||
            (conversation as any)?.companyName ||
            freelanceOrderObj?.clientId?.companyName ||
            freelanceOrderObj?.client?.companyName ||
            freelanceOrderObj?.clientProfile?.companyName ||
            "")
        : "";

    const participantDisplayName = isSellerSide
        ? (otherCompanyName || otherFullName || 'Client')
        : (otherFullName || (otherParticipant && typeof otherParticipant === 'object' ? (otherParticipant as any).name : '') || 'Freelancer');
    const displayName = conversation?.type === 'group' ? (conversation.name || 'Group') : participantDisplayName;

    const clientId = otherUserId || '';
    const clientName = displayName || otherFullName || otherCompanyName || 'Client';

    const avatarUrl = isSellerSide
        ? (otherObj?.companyLogo ||
            otherObj?.employerData?.companyLogo ||
            otherObj?.clientProfile?.companyLogo ||
            (conversation as any)?.recipient?.companyLogo ||
            freelanceOrderObj?.clientId?.companyLogo ||
            freelanceOrderObj?.clientProfile?.companyLogo ||
            otherObj?.avatar ||
            otherObj?.profileImage ||
            (conversation as any)?.recipient?.avatar ||
            freelanceOrderObj?.clientId?.avatar ||
            (conversation as any)?.avatar ||
            "")
        : (otherObj?.sellerAvatar ||
            otherObj?.avatar ||
            otherObj?.profileImage ||
            (conversation as any)?.recipient?.avatar ||
            freelanceOrderObj?.clientId?.avatar ||
            (conversation as any)?.avatar ||
            "");

    const myMessagesCount = conversation?.type === 'general_chat'
        ? messages.filter(
            (m) =>
                m.senderId._id === currentUserId &&
                m.type !== 'system' &&
                m.type !== 'call_log'
        ).length
        : 0;

    const isLimitReached = conversation?.type === 'general_chat' && myMessagesCount >= 20;

    const isWorkroom = conversation?.type === 'workroom_chat' || !!conversation?.freelanceOrderId;
    const workroomOrderId = freelanceOrderObj?._id || (typeof conversation?.freelanceOrderId === 'string' ? conversation.freelanceOrderId : null);

    return (
        <div className="flex flex-col h-full min-h-0 bg-white dark:bg-zinc-950 text-slate-900 dark:text-white relative font-plus-jakarta overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200/80 dark:border-zinc-800 bg-white/90 dark:bg-zinc-950/90 backdrop-blur-md sticky top-0 z-10 shrink-0">
                <div className="flex items-center gap-3">
                    {onBack && (
                        <button
                            onClick={onBack}
                            className="p-1.5 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white rounded-lg md:hidden -ml-2 mr-0.5 transition-colors cursor-pointer border-0"
                            title="Back to conversations list"
                        >
                            <ArrowLeft size={18} />
                        </button>
                    )}
                    <UserAvatar
                        src={avatarUrl}
                        name={displayName}
                        size="md"
                        shape="circle"
                        className="w-10 h-10 border border-slate-200/80 dark:border-zinc-800"
                    />
                    <div>
                        <h3 className="font-extrabold text-body-sm text-slate-900 dark:text-white leading-snug">{displayName}</h3>
                        {otherCompanyName && otherFullName && otherCompanyName.toLowerCase() !== otherFullName.toLowerCase() ? (
                            <p className="flex items-center gap-1.5 text-caption text-emerald-600 dark:text-zinc-400 font-medium mt-0.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                                Online
                            </p>
                        ) : (
                            <p className="text-caption text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1.5 mt-0.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                                Online
                            </p>
                        )}
                    </div>
                </div>

                {/* Header Actions */}
                <div className="flex items-center gap-1 text-slate-400 dark:text-zinc-500 relative">
                    <button
                        onClick={() => {
                            setShowInfoPopover(!showInfoPopover);
                            setShowMenu(false);
                        }}
                        className={`p-2 rounded-xl transition-colors cursor-pointer border-0 ${showInfoPopover ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400' : 'hover:bg-slate-100 dark:hover:bg-zinc-800 hover:text-slate-700 dark:hover:text-zinc-200'}`}
                        title="Conversation Info"
                    >
                        <Info size={18} />
                    </button>
                    <button
                        onClick={handleToggleStar}
                        className={`p-2 rounded-xl transition-colors cursor-pointer border-0 ${isStarred ? 'text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30' : 'hover:bg-slate-100 dark:hover:bg-zinc-800 hover:text-slate-700 dark:hover:text-zinc-200'}`}
                        title={isStarred ? "Unstar Conversation" : "Star Conversation"}
                    >
                        <Star size={18} className={isStarred ? "fill-amber-400 text-amber-400" : ""} />
                    </button>
                    <button
                        onClick={() => {
                            setShowMenu(!showMenu);
                            setShowInfoPopover(false);
                        }}
                        className={`p-2 rounded-xl transition-colors cursor-pointer border-0 ${showMenu ? 'bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200' : 'hover:bg-slate-100 dark:hover:bg-zinc-800 hover:text-slate-700 dark:hover:text-zinc-200'}`}
                        title="More Actions"
                    >
                        <MoreVertical size={18} />
                    </button>

                    {/* Info Popover */}
                    {showInfoPopover && (
                        <div
                            ref={infoRef}
                            className="absolute right-0 top-11 w-64 bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-xl shadow-xl p-4 z-50 animate-in fade-in slide-in-from-top-2 text-left"
                        >
                            <div className="flex items-center gap-3 pb-3 border-b border-slate-100 dark:border-zinc-800 mb-3">
                                <UserAvatar src={avatarUrl} name={displayName} size="md" shape="circle" />
                                <div>
                                    <p className="text-body-sm font-bold text-slate-900 dark:text-white">{displayName}</p>
                                    {otherCompanyName && otherFullName && otherCompanyName.toLowerCase() !== otherFullName.toLowerCase() && (
                                        <p className="text-[11px] text-slate-500 dark:text-zinc-400 font-medium">{otherFullName}</p>
                                    )}
                                    <p className="text-caption text-emerald-600 dark:text-emerald-400 font-semibold">Online</p>
                                </div>
                            </div>
                            <div className="space-y-2 text-caption text-slate-600 dark:text-zinc-300 font-medium">
                                <div className="flex justify-between">
                                    <span className="text-slate-400 dark:text-zinc-500">Chat Type:</span>
                                    <span className="font-bold text-slate-800 dark:text-zinc-200 capitalize">{conversation?.type?.replace('_', ' ') || 'General'}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-400 dark:text-zinc-500">Messages:</span>
                                    <span className="font-bold text-slate-800 dark:text-zinc-200 font-mono tabular-nums">{messages.length}</span>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Dropdown Menu */}
                    {showMenu && (
                        <div
                            ref={menuRef}
                            className="absolute right-0 top-11 w-52 bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-xl shadow-xl p-1.5 z-50 animate-in fade-in slide-in-from-top-2 text-left text-xs font-semibold text-slate-700 dark:text-zinc-200 space-y-0.5"
                        >
                            <button
                                type="button"
                                onClick={handleToggleUnread}
                                className="w-full px-3 py-2 rounded-lg text-left flex items-center gap-2.5 hover:bg-slate-50 dark:hover:bg-zinc-800/80 text-slate-700 dark:text-zinc-300 transition-colors cursor-pointer border-0"
                            >
                                <Mail className="w-4 h-4 text-slate-500 dark:text-zinc-400 shrink-0" />
                                <span>{isUnread ? "Mark as Read" : "Mark as Unread"}</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    const nextState = !isMuted;
                                    setIsMuted(nextState);
                                    toast.success(nextState ? "Notifications muted for this chat" : "Notifications unmuted");
                                    setShowMenu(false);
                                }}
                                className="w-full px-3 py-2 rounded-lg text-left flex items-center gap-2.5 hover:bg-slate-50 dark:hover:bg-zinc-800/80 text-slate-700 dark:text-zinc-300 transition-colors cursor-pointer border-0"
                            >
                                {isMuted ? (
                                    <Bell className="w-4 h-4 text-amber-500 shrink-0" />
                                ) : (
                                    <BellOff className="w-4 h-4 text-slate-500 dark:text-zinc-400 shrink-0" />
                                )}
                                <span>{isMuted ? "Unmute Notifications" : "Mute Notifications"}</span>
                            </button>
                            <button
                                type="button"
                                onClick={handleToggleArchive}
                                className="w-full px-3 py-2 rounded-lg text-left flex items-center gap-2.5 hover:bg-slate-50 dark:hover:bg-zinc-800/80 text-slate-700 dark:text-zinc-300 transition-colors cursor-pointer border-0"
                            >
                                <Archive className="w-4 h-4 text-slate-500 dark:text-zinc-400 shrink-0" />
                                <span>{isArchived ? "Unarchive Conversation" : "Archive Conversation"}</span>
                            </button>
                            {isSellerSide && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowMenu(false);
                                        setIsOfferModalOpen(true);
                                    }}
                                    className="w-full px-3 py-2 rounded-lg text-left flex items-center gap-2.5 hover:bg-blue-50 dark:hover:bg-blue-950/50 text-blue-600 dark:text-blue-400 font-bold transition-colors cursor-pointer border-0"
                                >
                                    <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                                    <span>Send Custom Offer</span>
                                </button>
                            )}
                            <a
                                href={profileUrl}
                                onClick={() => setShowMenu(false)}
                                className="w-full px-3 py-2 rounded-lg text-left flex items-center gap-2.5 hover:bg-slate-50 dark:hover:bg-zinc-800/80 text-slate-700 dark:text-zinc-300 transition-colors block no-underline"
                            >
                                <User className="w-4 h-4 text-slate-500 dark:text-zinc-400 shrink-0" />
                                <span>View Profile</span>
                            </a>
                        </div>
                    )}
                </div>
            </div>


            {conversation?.type === 'general_chat' && (
                <div className="mx-6 mt-4 bg-purple-50/70 dark:bg-purple-950/40 border border-purple-200/80 dark:border-purple-900/40 rounded-2xl p-4 flex items-center justify-between shrink-0 shadow-2xs gap-4 font-plus-jakarta">
                    <div className="flex items-center gap-3.5">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                            <ShieldCheck size={20} />
                        </div>
                        <div>
                            <p className="text-body-sm font-extrabold text-purple-900 dark:text-purple-300">Pre-Hire Conversation</p>
                            <p className="text-caption text-slate-600 dark:text-zinc-400 font-medium mt-0.5">
                                {isSellerSide
                                    ? "Client pre-hire inquiry. Up to 20 messages allowed before contract creation."
                                    : "You can exchange up to 20 messages before hiring."}
                            </p>
                        </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="flex-1 max-w-[220px] hidden sm:block mx-6">
                        <div className="flex justify-between items-center text-caption font-bold text-slate-800 dark:text-zinc-200 mb-1.5">
                            <span className="font-mono tabular-nums">{myMessagesCount} / 20 messages used</span>
                        </div>
                        <div className="w-full h-1.5 bg-purple-200/60 dark:bg-purple-900/50 rounded-full overflow-hidden">
                            <div className="bg-purple-600 dark:bg-purple-500 h-full rounded-full transition-all duration-300" style={{ width: `${Math.min(100, (myMessagesCount / 20) * 100)}%` }} />
                        </div>
                    </div>

                    {isSellerSide ? (
                        <button
                            type="button"
                            onClick={() => setIsOfferModalOpen(true)}
                            className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold py-2.5 px-4 rounded-xl text-caption transition-all active:scale-95 whitespace-nowrap shadow-sm cursor-pointer border-0 flex items-center gap-1.5"
                        >
                            <Sparkles size={14} className="shrink-0" />
                            <span>Send Custom Offer</span>
                        </button>
                    ) : (
                        <a
                            href={hireUrl}
                            className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold py-2.5 px-4 rounded-xl text-caption transition-all active:scale-95 whitespace-nowrap shadow-sm no-underline flex items-center gap-1.5"
                        >
                            <Briefcase size={14} className="shrink-0" />
                            <span>Hire Expert</span>
                        </a>
                    )}
                </div>
            )}

            {conversation?.type === 'workroom_chat' && conversation?.freelanceOrderId && (
                <div className="mx-6 mt-4 bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-900/40 rounded-2xl p-4 flex items-center justify-between shrink-0 shadow-2xs gap-4">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-[#0066FF] text-white flex items-center justify-center shrink-0">
                            <Briefcase size={18} />
                        </div>
                        <div>
                            <p className="text-body-sm font-extrabold text-blue-900 dark:text-blue-300">Active Project Workspace</p>
                            <p className="text-caption text-blue-600/90 dark:text-blue-400 font-medium mt-0.5">This chat is linked to your active freelance contract.</p>
                        </div>
                    </div>
                    <a
                        href={`/workroom/${conversation.freelanceOrderId}`}
                        className="bg-[#0066FF] hover:bg-[#0052CC] text-white font-bold py-2 px-4 rounded-xl text-caption transition-all active:scale-95 whitespace-nowrap shadow-2xs no-underline"
                    >
                        Go to Workroom
                    </a>
                </div>
            )}

            {/* Messages Area */}
            <div ref={chatContainerRef} data-lenis-prevent className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-6 py-3 space-y-2 bg-white dark:bg-zinc-950">
                {loading && <div className="text-center text-slate-400 dark:text-zinc-500 text-caption font-medium py-4">Loading messages...</div>}

                {messages.map((msg, idx) => {
                    const isMe = msg.senderId._id === session?.user?.id;
                    const showAvatar = idx === 0 || messages[idx - 1].senderId._id !== msg.senderId._id;
                    const showDateDivider = idx === 0 || (() => {
                        const prevDate = new Date(messages[idx - 1].createdAt).toDateString();
                        const currDate = new Date(msg.createdAt).toDateString();
                        return prevDate !== currDate;
                    })();

                    return (
                        <div key={msg._id} className="space-y-1.5">
                            {showDateDivider && (
                                <div className="flex items-center justify-center my-3 shrink-0 gap-3">
                                    <div className="h-px bg-slate-100 dark:bg-zinc-800 flex-1" />
                                    <span className="bg-slate-100/70 dark:bg-zinc-900 text-slate-500 dark:text-zinc-400 text-caption font-semibold px-3 py-0.5 rounded-full select-none border border-slate-200/60 dark:border-zinc-800">
                                        {(() => {
                                            const msgDate = new Date(msg.createdAt);
                                            const today = new Date();
                                            if (msgDate.toDateString() === today.toDateString()) return "Today";
                                            const yesterday = new Date();
                                            yesterday.setDate(yesterday.getDate() - 1);
                                            if (msgDate.toDateString() === yesterday.toDateString()) return "Yesterday";
                                            return msgDate.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
                                        })()}
                                    </span>
                                    <div className="h-px bg-slate-100 dark:bg-zinc-800 flex-1" />
                                </div>
                            )}
                            <div className={`flex gap-2.5 items-end ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                                {!isMe && (
                                    showAvatar ? (
                                        (() => {
                                            const senderName =
                                                msg.senderId?.name ||
                                                `${msg.senderId?.firstName || ''} ${msg.senderId?.lastName || ''}`.trim() ||
                                                msg.senderId?.username ||
                                                displayName ||
                                                'User';
                                            const senderAvatar =
                                                msg.senderId?.avatar ||
                                                (msg.senderId as any)?.image ||
                                                (msg.senderId as any)?.companyLogo ||
                                                avatarUrl ||
                                                null;
                                            return (
                                                <UserAvatar
                                                    src={senderAvatar}
                                                    name={senderName}
                                                    size="sm"
                                                    shape="circle"
                                                    className="border border-slate-200 dark:border-zinc-800 shadow-2xs self-end mb-0.5 shrink-0"
                                                />
                                            );
                                        })()
                                    ) : <div className="w-8 shrink-0" />
                                )}

                                <div className={`max-w-[75%] group flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                                    <div className={`px-3.5 py-1 text-body-sm leading-relaxed relative group/bubble transition-all break-words ${isMe
                                        ? 'bg-[#0066FF] text-white rounded-2xl rounded-br-none shadow-2xs font-medium'
                                        : 'bg-slate-100 dark:bg-zinc-900 text-slate-900 dark:text-white rounded-2xl rounded-tl-none border border-slate-200/80 dark:border-zinc-800 shadow-2xs font-medium'
                                        }`}>
                                        <div className="flex flex-col items-start break-words w-full min-w-[65px]">
                                            <span className="whitespace-pre-wrap break-words inline-block max-w-full" style={{ wordBreak: 'break-word' }}>{msg.content}</span>
                                            <div className={`self-end flex items-center gap-1 mt-0.5 -mb-0.5 text-[10px] font-medium select-none ${isMe ? 'text-white/80' : 'text-slate-400 dark:text-zinc-500'}`}>
                                                {msg.createdAt ? format(new Date(msg.createdAt), 'h:mm a') : ""}
                                                {isMe && <Check size={12} className="shrink-0" strokeWidth={2.5} />}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })}
                <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="p-4 bg-white dark:bg-zinc-950 border-t border-slate-200/80 dark:border-zinc-800 shrink-0">
                {isLimitReached ? (
                    <div className="bg-slate-50 dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl p-4 text-center">
                        <p className="text-body-sm text-slate-600 dark:text-zinc-300 font-medium mb-3">
                            🔒 <strong>Pre-Hire Chat Limit Reached</strong>: Discussing project details is capped at 20 messages before a contract begins.
                        </p>
                        {isSellerSide ? (
                            <button
                                type="button"
                                onClick={() => setIsOfferModalOpen(true)}
                                className="inline-flex items-center justify-center h-10 px-5 rounded-xl bg-[#0066FF] hover:bg-[#0052CC] text-white text-caption font-extrabold uppercase tracking-wider transition-all shadow-2xs active:scale-95 border-0 cursor-pointer gap-2"
                            >
                                <Sparkles size={15} />
                                <span>Send Custom Contract Offer</span>
                            </button>
                        ) : (
                            <a
                                href={hireUrl}
                                className="inline-flex items-center justify-center h-10 px-5 rounded-xl bg-[#0066FF] hover:bg-[#0052CC] text-white text-caption font-extrabold uppercase tracking-wider transition-all shadow-2xs active:scale-95 no-underline"
                            >
                                Hire Me / Fund Escrow
                            </a>
                        )}
                    </div>
                ) : (
                    <>
                        {showRegexWarning && (
                            <div className="mb-2 px-3.5 py-2 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/40 rounded-xl text-caption text-amber-800 dark:text-amber-300 font-medium leading-relaxed flex items-start gap-2 animate-in fade-in slide-in-from-bottom-1 shadow-2xs">
                                <span className="text-amber-600 text-sm shrink-0">⚠️</span>
                                <div>
                                    <p className="font-extrabold text-amber-900 dark:text-amber-200 text-caption">Security &amp; Moderation Notice</p>
                                    <p className="text-caption text-amber-700 dark:text-amber-400 mt-0.5">
                                        For your security, keep communication and payments within FreelanceHub. Off-platform work and sharing contact details are not covered by escrow or dispute protection.
                                    </p>
                                </div>
                            </div>
                        )}
                        <div className="flex flex-col gap-2">
                            {/* Keep conversations professional and respectful */}
                            <div className="flex items-center justify-center gap-1.5 text-caption text-slate-400 dark:text-zinc-500 font-semibold leading-none mb-0.5">
                                <span>🔒</span>
                                <span>Keep conversations professional and respectful.</span>
                            </div>
                            <div className="flex items-center gap-2 bg-slate-50 dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 px-4 py-1.5 rounded-2xl focus-within:bg-white dark:focus-within:bg-zinc-950 focus-within:border-[#0066FF] transition-all shadow-2xs">
                                <button
                                    onClick={handleAttachmentClick}
                                    disabled={conversation?.type === 'general_chat'}
                                    className="p-2 text-slate-400 dark:text-zinc-500 hover:text-[#0066FF] dark:hover:text-blue-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer border-0 bg-transparent"
                                    title={conversation?.type === 'general_chat' ? "File sharing is disabled in pre-hire chat" : "Attach file"}
                                >
                                    <Paperclip size={18} />
                                </button>
                                {isSellerSide && (
                                    <button
                                        type="button"
                                        onClick={() => setIsOfferModalOpen(true)}
                                        className="px-2.5 py-1.5 rounded-xl text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-all cursor-pointer border border-blue-200/60 dark:border-blue-900/60 flex items-center gap-1.5 shrink-0"
                                        title="Create and send a custom contract offer"
                                    >
                                        <Sparkles size={14} className="text-blue-600 dark:text-blue-400" />
                                        <span className="hidden sm:inline">Send Offer</span>
                                    </button>
                                )}
                                <textarea
                                    ref={textareaRef}
                                    rows={1}
                                    value={inputValue}
                                    onChange={handleInputChange}
                                    onKeyDown={handleKeyDown}
                                    placeholder="Type your message..."
                                    className="flex-1 bg-transparent border-none outline-none text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-500 py-2 text-body-sm resize-none max-h-28 overflow-y-auto leading-relaxed"
                                />
                                <button
                                    ref={emojiTriggerRef}
                                    onClick={() => setShowEmojiPicker(prev => !prev)}
                                    className="p-2 text-slate-400 dark:text-zinc-500 hover:text-amber-500 transition-colors cursor-pointer border-0 bg-transparent"
                                >
                                    <Smile size={18} />
                                </button>
                                <EmojiSelector
                                    isOpen={showEmojiPicker}
                                    onClose={() => setShowEmojiPicker(false)}
                                    onEmojiClick={handleEmojiClick}
                                    triggerRef={emojiTriggerRef}
                                />
                                <button
                                    onClick={handleSend}
                                    disabled={!inputValue.trim()}
                                    className="p-2.5 bg-[#0066FF] hover:bg-[#0052CC] text-white rounded-full disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-2xs active:scale-95 shrink-0 flex items-center justify-center cursor-pointer border-0"
                                >
                                    <Send size={15} className="ml-0.5 text-white fill-white" />
                                </button>
                            </div>
                        </div>
                        <input
                            type="file"
                            ref={fileInputRef}
                            onChange={handleFileChange}
                            className="hidden"
                            accept="image/*,application/pdf"
                        />
                    </>
                )}
            </div>

            {/* Custom Offer Modal for Sellers/Freelancers */}
            <CreateCustomOfferModal
                isOpen={isOfferModalOpen}
                onClose={() => setIsOfferModalOpen(false)}
                conversationId={conversationId}
                clientId={clientId}
                clientName={clientName}
                onOfferSent={(newMsg) => {
                    setMessages(prev => {
                        if (prev.some(m => m._id === newMsg._id)) return prev;
                        return [...prev, newMsg];
                    });
                    if (onMessageSent) onMessageSent(conversationId, newMsg);
                    setTimeout(() => scrollToBottom("smooth"), 50);
                }}
            />
        </div>
    );
}
