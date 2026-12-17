"use client";

import { createContext, useContext, useEffect, useRef, useState, useCallback, useMemo, startTransition } from "react";
import { io, Socket } from "socket.io-client";
import { useSession } from "next-auth/react";
import { useChat } from "@/hooks/chat/useChat";

import { appendMessageToChat } from "@/hooks/chat/useChatMessages";
import { useCommunity } from "@/hooks/chat/useCommunity";
import { useMeetingsStore } from "@/stores/useMeetingsStore";
import { useActivityStore } from "@/stores/useActivityStore";
import { useE2EE } from "@/providers/e2ee/E2EEProvider";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CheckCircle2, Users } from "lucide-react";
import { useVoicePlaybackStore } from "@/hooks/useVoicePlaybackStore";

export interface PresenceInfo {
    status: 'online' | 'away' | 'offline';
    lastSeen: number | null; // epoch ms
}

interface ChatSocketContextType {
    socket: Socket | null;
    isConnected: boolean;
    /** Returns true if the given userId is currently online (or away) */
    isUserOnline: (userId: string) => boolean;
    /** Returns full presence info (status + lastSeen) for a given userId */
    getPresence: (userId: string) => PresenceInfo;
    joinConversation: (conversationId: string) => void;
    leaveConversation: (conversationId: string) => void;
    sendSocketMessage: (payload: {
        conversationId: string;
        content: string;
        attachments?: string[];
        replyTo?: string;
    }) => void;
    enableAudio: () => Promise<void>;
}

const ChatSocketContext = createContext<ChatSocketContextType>({
    socket: null,
    isConnected: false,
    isUserOnline: () => false,
    getPresence: () => ({ status: 'offline', lastSeen: null }),
    joinConversation: () => { },
    leaveConversation: () => { },
    sendSocketMessage: () => { },
    enableAudio: async () => { },
});

export const useChatSocket = () => useContext(ChatSocketContext);

/**
 * Backward-compatible alias — existing consumers that imported `useSocket`
 * from SocketProvider can now import it from here instead.
 */
export const useSocket = useChatSocket;

const getRecipientId = (chatId: string, currentUserId: string): string | undefined => {
    const chats = useChat.getState().chats;
    let chat = chats.find(c => c._id === chatId);
    if (!chat && useChat.getState().singleChat?.chat?._id === chatId) {
        chat = useChat.getState().singleChat?.chat;
    }
    if (chat && chat.type === 'direct') {
        const otherParticipant = chat.participants.find(p => {
            const u = p.userId as any;
            const pId = typeof u === 'object' ? u?._id?.toString() : u?.toString();
            return pId !== currentUserId;
        });
        if (otherParticipant) {
            const u = otherParticipant.userId as any;
            return typeof u === 'object' ? u?._id?.toString() : u?.toString();
        }
    }
    return undefined;
};

export const ChatSocketProvider = ({ children }: { children: React.ReactNode }) => {
    const { data: session } = useSession();
    const [socket, setSocket] = useState<Socket | null>(null);
    const [isConnected, setIsConnected] = useState(false);
    const socketRef = useRef<Socket | null>(null);
    const initializedUserIdRef = useRef<string | null>(null);
    const router = useRouter();


    // Track enriched presence info: userId -> PresenceInfo
    const [presenceMap, setPresenceMap] = useState<Map<string, PresenceInfo>>(new Map());
    const { decryptMessageForChat } = useE2EE();
    const audioCtxRef = useRef<AudioContext | null>(null);
    const typingTimeoutsRef = useRef<Map<string, NodeJS.Timeout>>(new Map());

    // Grab store actions (stable references from Zustand)
    const addNewMessage = useChat((s) => s.addNewMessage);
    const updateChatLastMessage = useChat((s) => s.updateChatLastMessage);
    const incrementUnread = useChat((s) => s.incrementUnread);
    const markMessagesAsReadGlobally = useChat((s) => s.markMessagesAsReadGlobally);

    const addMeetingFromSocket = useMeetingsStore((s) => s.addMeetingFromSocket);
    const updateMeetingFromSocket = useMeetingsStore((s) => s.updateMeetingFromSocket);
    const removeMeetingFromSocket = useMeetingsStore((s) => s.removeMeetingFromSocket);
    const addNotificationFromSocket = useMeetingsStore((s) => s.addNotificationFromSocket);

    // Activity feed store — previously handled by SocketProvider
    const addActivityFromSocket = useActivityStore((s) => s.addActivityFromSocket);
    const setUnreadCountFromSocket = useActivityStore((s) => s.setUnreadCountFromSocket);

    // Community store actions
    const addOrUpdateCommunity = useCommunity((s) => s.addOrUpdateCommunity);
    const removeCommunity = useCommunity((s) => s.removeCommunity);
    const addGroupToCommunityLocal = useCommunity((s) => s.addGroupToCommunityLocal);
    const updateGroupLastMessage = useCommunity((s) => s.updateGroupLastMessage);

    const setTyping = useVoicePlaybackStore((s) => s.setTyping);
    const removeTyping = useVoicePlaybackStore((s) => s.removeTyping);

    // BUG 5 Fix: Active chat ID for presence tracking
    const activeChatId = useChat(s => s.singleChat?.chat?._id);

    const playChatSound = useCallback((type: 'pop' | 'message') => {
        if (typeof window === 'undefined') return;
        const enabled = localStorage.getItem('chat_sounds_enabled') !== 'false';
        if (!enabled) return;

        // Mute if voice note is playing
        if (useVoicePlaybackStore.getState().isPlaying) return;

        if (!audioCtxRef.current) return;
        if (audioCtxRef.current.state === 'suspended') {
            audioCtxRef.current.resume();
        }

        const ctx = audioCtxRef.current;
        const oscillator = ctx.createOscillator();
        const gainNode = ctx.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(ctx.destination);

        oscillator.type = 'sine';
        let duration = 0.1;

        if (type === 'pop') {
            oscillator.frequency.setValueAtTime(450, ctx.currentTime);
            oscillator.frequency.exponentialRampToValueAtTime(150, ctx.currentTime + duration);
            gainNode.gain.setValueAtTime(0.5, ctx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
        } else {
            duration = 0.15;
            oscillator.frequency.setValueAtTime(800, ctx.currentTime);
            oscillator.frequency.exponentialRampToValueAtTime(400, ctx.currentTime + duration);
            gainNode.gain.setValueAtTime(0.4, ctx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
        }

        oscillator.start(ctx.currentTime);
        oscillator.stop(ctx.currentTime + duration);
    }, []);

    const enableAudio = useCallback(async () => {
        try {
            if (!audioCtxRef.current) {
                audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
            }
            if (audioCtxRef.current.state === 'suspended') {
                await audioCtxRef.current.resume();
            }
        } catch (err) {
            console.warn("Could not enable AudioContext:", err);
        }
    }, []);

    useEffect(() => {
        if (!session?.accessToken) return;

        // Resolve socket URL: connect directly to the backend on local dev to bypass
        // the Turbopack/Next.js dev proxy (which cannot sustain long-lived WS connections).
        // In production, use same-origin so NGINX routes the WebSocket upgrade correctly.
        const envUrl = process.env.NEXT_PUBLIC_API_URL;
        const isLocalDev = !envUrl || envUrl.includes('localhost') || envUrl.includes('127.0.0.1');
        const isProdDomain = typeof window !== 'undefined'
            && !window.location.hostname.includes('localhost')
            && !window.location.hostname.includes('127.0.0.1');

        let socketUrl: string;
        if (!isLocalDev || isProdDomain) {
            // Production: same-origin, NGINX handles the WS upgrade.
            socketUrl = typeof window !== 'undefined'
                ? `${window.location.protocol}//${window.location.host}`
                : (envUrl || 'http://localhost:3000');
        } else {
            // Local dev: skip Next.js proxy, connect directly to the NestJS backend.
            socketUrl = (envUrl || 'http://127.0.0.1:4000')
                .replace(/\/api\/v1\/?$/, '')
                .replace(/\/api\/?$/, '');
        }

        const newSocket = io(socketUrl, {
            auth: { token: session.accessToken },
            query: {
                userId: (session.user as any).id || (session.user as any)._id
            },
            reconnection: true,
            reconnectionAttempts: 10,
            reconnectionDelay: 2000,
            reconnectionDelayMax: 10000,
            timeout: 10000,
            transports: ['websocket'],
            withCredentials: true,
        });

        socketRef.current = newSocket;
        setSocket(newSocket);

        newSocket.on("connect", () => {
            console.log("[Socket.IO] Connected:", newSocket.id);
            setIsConnected(true);
        });

        newSocket.on("disconnect", (reason) => {
            console.log("[Socket.IO] Disconnected:", reason);
            setIsConnected(false);
        });

        newSocket.on("connect_error", (err) => {
            console.warn("[Socket.IO] Connection error:", err.message, err);
        });

        // ── Presence tracking ──────────────────────────────────────────────────
        // Backend now sends enriched objects: { userId, status, lastSeen }
        newSocket.on("presence-initial", (entries: Array<{ userId: string; status: string; lastSeen: string | null }>) => {
            startTransition(() => {
                setPresenceMap(() => {
                    const map = new Map<string, PresenceInfo>();
                    // Handle both legacy (string[]) and new (object[]) formats
                    if (Array.isArray(entries)) {
                        for (const entry of entries) {
                            if (typeof entry === 'string') {
                                // Legacy: plain userId string
                                map.set(entry, { status: 'online', lastSeen: null });
                            } else if (entry && entry.userId) {
                                const status = (entry.status as PresenceInfo['status']) || 'online';
                                const lastSeen = entry.lastSeen ? parseInt(entry.lastSeen, 10) : null;
                                map.set(entry.userId, { status, lastSeen });
                            }
                        }
                    }
                    return map;
                });
            });
        });

        // The backend emits { userId, status: 'online' | 'away' | 'offline', lastSeen } whenever status changes.
        newSocket.on("presence-update", ({ userId, status, lastSeen }: { userId: string; status: string; lastSeen?: string }) => {
            startTransition(() => {
                setPresenceMap((prev) => {
                    const next = new Map(prev);
                    if (status === 'offline') {
                        next.delete(userId);
                    } else {
                        const s = (status as PresenceInfo['status']) || 'online';
                        const ls = lastSeen ? parseInt(lastSeen, 10) : (prev.get(userId)?.lastSeen ?? null);
                        next.set(userId, { status: s, lastSeen: ls });
                    }
                    return next;
                });
            });
        });

        // ── Heartbeat: ping every 30s so the server knows we're still alive ────
        const heartbeatInterval = setInterval(() => {
            if (newSocket.connected) {
                newSocket.emit('presence:heartbeat');
            }
        }, 30_000);

        // (Active Chat Presence Heartbeat moved to a separate useEffect)
        const handleVisibilityChange = () => {
            if (!newSocket.connected) return;
            const s = document.hidden ? 'away' : 'active';
            newSocket.emit('presence:status', { status: s });
        };
        document.addEventListener('visibilitychange', handleVisibilityChange);

        // ── Global new-message listener ────────────────────────────────────────
        newSocket.on("new-message", async (message: any) => {
            const chatId =
                message.conversationId?._id?.toString?.() ??
                message.conversationId?.toString?.() ??
                message.conversationId;

            if (!chatId) return;

            // Defensive block guard: drop message if sender is in blockedUsers or deletedFor contains current user
            const currentUserId = typeof session?.user?.id === 'string' ? session.user.id : (session?.user as any)?._id;
            const senderIdStr = (message.senderId?._id || message.senderId?.id || message.senderId)?.toString();
            const blockedUsersList = useChat.getState().blockedUsers || [];
            const isSenderBlocked = senderIdStr && blockedUsersList.some((id: any) => id?.toString() === senderIdStr);
            const isDeletedForMe = currentUserId && message.deletedFor?.some((id: any) => (id?._id || id?.id || id)?.toString() === currentUserId.toString());

            if (isSenderBlocked || isDeletedForMe) {
                return;
            }

            // Decrypt message if encrypted — but ONLY for messages from OTHER users.
            // For our OWN messages, the sender already stored the plain text via sendMessage()
            // and we don't want to overwrite it with a stale decryption attempt.
            const myIdForDecrypt = currentUserId;
            const senderIdForDecrypt = message.senderId?._id || message.senderId;
            const isOwnMessage = myIdForDecrypt && senderIdForDecrypt && senderIdForDecrypt.toString() === myIdForDecrypt.toString();

            if (!isOwnMessage && message.isEncrypted && message.content && message.initializationVector) {
                const senderId = senderIdForDecrypt;
                const recipientId = myIdForDecrypt ? getRecipientId(chatId, myIdForDecrypt) : undefined;
                try {
                    const decrypted = await decryptMessageForChat(chatId, message.content, message.initializationVector, senderId, recipientId);
                    if (decrypted) {
                        message.content = decrypted;
                        message.isDecrypted = true;
                    } else {
                        message.content = "[Encrypted Message]";
                    }
                } catch (e) {
                    console.error("Socket decryption failed", e);
                    message.content = "[Decryption Failed]";
                }
            }

            const myId = typeof session?.user?.id === 'string' ? session.user.id : (session?.user as any)?._id;
            const senderId = message.senderId?._id || message.senderId;
            const currentPath = window.location.pathname;
            const activeChatId = useChat.getState().singleChat?.chat?._id;
            const isViewingThisChat =
                currentPath.includes(`/dashboard/messages/${chatId}`) ||
                (activeChatId && activeChatId.toString() === chatId.toString());
            const isOwnMsg = myId && senderId && senderId.toString() === myId.toString();

            // Check if chat already exists in store BEFORE addNewMessage runs
            const chatExistedBefore = useChat.getState().chats.some(c => c._id?.toString() === chatId);

            // addNewMessage is async — it may need to fetch a new conversation from the API
            await addNewMessage(chatId, message);

            // Push message into the paginated chat message list (useChatMessages)
            appendMessageToChat(chatId, message);

            // Only call updateChatLastMessage if the chat already existed AND it's not our own message.
            // For own messages, sendMessage() already updated lastMessage with plain text — we must
            // NOT overwrite it here with the raw encrypted content echoed from the server.
            if (chatExistedBefore && !isOwnMsg) {
                updateChatLastMessage(chatId, message);
            }

            updateGroupLastMessage(chatId, message);

            // Increment unread if message not from us and we aren't viewing the chat
            if (senderId && senderId !== myId) {
                if (!isViewingThisChat) {
                    // Only call incrementUnread for chats that already existed.
                    // New chats get unreadCount=1 directly from addNewMessage.
                    if (chatExistedBefore && myId) {
                        incrementUnread(chatId, myId);
                    }

                    // SHOW IMMEDIATE NOTIFICATION
                    import("sonner").then(({ toast }) => {
                        const sender = message.senderId;
                        let senderName = "Someone";
                        if (sender && typeof sender === "object") {
                            const full = [sender.firstName, sender.lastName].filter(Boolean).join(" ");
                            senderName = full || sender.name || sender.username || "Someone";
                        }

                        let description = "Sent an attachment";
                        if (message.type === "voice" || message.type === "VOICE") {
                            description = "🎙 Voice message";
                        } else if (message.content) {
                            description = message.content;
                        } else if (message.attachments?.length > 0) {
                            description = "📎 Sent an attachment";
                        }

                        toast(senderName, {
                            description,
                            action: {
                                label: "View",
                                onClick: () => window.location.href = `/dashboard/messages/${chatId}`
                            }
                        });
                    });

                } else {
                    // Chat is open: clear backend counter so it doesn't stay unread on next mount
                    useChat.getState().markChatAsRead(chatId);
                }
                // Play notification sound if not from us
                playChatSound('message');
            }
        });

        newSocket.on("typing:start", ({ conversationId, userId }: { conversationId: string; userId: string }) => {
            if (!conversationId || !userId) return;
            const myId = typeof session?.user?.id === 'string' ? session.user.id : (session?.user as any)?._id;
            if (userId === myId?.toString()) return;

            const state = useChat.getState();
            // Robust lookup across global chats and active chat
            let chat = state.chats.find(c => c._id?.toString() === conversationId);
            if (!chat && state.singleChat?.chat?._id?.toString() === conversationId) {
                chat = state.singleChat.chat as any;
            }

            if (!chat) return;

            const participant = chat.participants?.find(p => {
                const pid = p.userId?._id?.toString() || p.userId?.toString() || p.userId;
                return pid === userId;
            });

            const user = participant?.userId || null;
            if (!user) return;

            // Extract display info with fallbacks
            const name = typeof user === 'object'
                ? ([user.firstName, user.lastName].filter(Boolean).join(" ") || user.name || user.username || "Someone")
                : "Someone";
            const avatar = typeof user === 'object' ? user.avatar : undefined;

            const key = `${conversationId}:${userId}`;

            // Check if user was already typing (for safety timeout refresh)
            const wasTyping = typingTimeoutsRef.current.has(key);

            if (wasTyping) {
                clearTimeout(typingTimeoutsRef.current.get(key));
            } else {
                // First-time typing for this user session - play sound!
                playChatSound('pop');
            }

            setTyping(conversationId, userId, { name, avatar, timestamp: Date.now() });

            const timeout = setTimeout(() => {
                removeTyping(conversationId, userId);
                typingTimeoutsRef.current.delete(key);
            }, 8000); // 8 second safety timeout

            typingTimeoutsRef.current.set(key, timeout);
        });

        newSocket.on("typing:stop", ({ conversationId, userId }: { conversationId: string; userId: string }) => {
            const myId = typeof session?.user?.id === 'string' ? session.user.id : (session?.user as any)?._id;
            if (userId === myId?.toString()) return;

            const key = `${conversationId}:${userId}`;
            if (typingTimeoutsRef.current.has(key)) {
                clearTimeout(typingTimeoutsRef.current.get(key));
                typingTimeoutsRef.current.delete(key);
            }
            removeTyping(conversationId, userId);
        });


        newSocket.on("messages-read", ({ conversationId, userId, readAt }: { conversationId: string, userId: string, readAt: string }) => {
            markMessagesAsReadGlobally(conversationId, userId, readAt);
        });

        newSocket.on("message:reaction", ({ conversationId, messageId, reactions }: { conversationId: string, messageId: string, reactions: any[] }) => {
            useChat.getState().updateMessageReaction(conversationId, messageId, reactions);
        });

        newSocket.on("message:pin", ({ conversationId, messageId }: { conversationId: string, messageId: string }) => {
            const state = useChat.getState();
            if (state.singleChat && state.singleChat.chat._id?.toString() === conversationId?.toString()) {
                const currentPinned = state.singleChat.chat.pinnedMessages || [];
                const exists = currentPinned.some(p => (typeof p === 'string' ? p : p._id) === messageId);
                if (!exists) {
                    const fullMsg = state.singleChat.messages.find(m => m._id === messageId);
                    const updatedPinned = [...currentPinned, fullMsg || messageId];
                    state.updatePinnedMessages(conversationId, updatedPinned);
                }
            }
        });

        newSocket.on("message:unpin", ({ conversationId, messageId }: { conversationId: string, messageId: string }) => {
            const state = useChat.getState();
            if (state.singleChat && state.singleChat.chat._id?.toString() === conversationId?.toString()) {
                const currentPinned = state.singleChat.chat.pinnedMessages || [];
                const updatedPinned = currentPinned.filter(p => (typeof p === 'string' ? p : p._id) !== messageId);
                state.updatePinnedMessages(conversationId, updatedPinned);
            }
        });

        newSocket.on("message:deleted", ({ messageId, conversationId, mode }: { messageId: string, conversationId?: string, mode: 'me' | 'everyone' }) => {
            console.log("[ChatSocketContext] Received message:deleted event:", { messageId, conversationId, mode });
            // For 'Delete for me', the server might not send conversationId back if it's sent to user room
            // In that case, we can try to find it in singleChat.
            const targetChatId = conversationId || useChat.getState().singleChat?.chat?._id;
            console.log("[ChatSocketContext] targetChatId for deletion:", targetChatId);
            if (targetChatId) {
                import("@/hooks/chat/useChatMessages").then(({ removeMessageFromChat }) => {
                    removeMessageFromChat(targetChatId.toString(), messageId);
                });
            }

            useChat.setState((state) => {
                if (!state.singleChat) return state;
                const currentPinned = state.singleChat.chat.pinnedMessages || [];
                const updatedPinned = currentPinned.filter((m: any) => {
                    const idStr = typeof m === 'object' ? (m._id || m.id)?.toString() : m?.toString();
                    return idStr !== messageId?.toString();
                });
                return {
                    singleChat: {
                        ...state.singleChat,
                        chat: {
                            ...state.singleChat.chat,
                            pinnedMessages: updatedPinned
                        },
                        messages: state.singleChat.messages.filter((m) => m._id?.toString() !== messageId?.toString())
                    }
                };
            });
        });

        newSocket.on("messages:deleted", ({ messageIds, conversationId }: { messageIds: string[], conversationId: string }) => {
            console.log("[ChatSocketContext] Received messages:deleted event:", { messageIds, conversationId });
            if (conversationId && messageIds && Array.isArray(messageIds)) {
                import("@/hooks/chat/useChatMessages").then(({ removeMessageFromChat }) => {
                    messageIds.forEach(id => removeMessageFromChat(conversationId.toString(), id));
                });
            }

            useChat.setState((state) => {
                if (!state.singleChat) return state;
                const currentPinned = state.singleChat.chat.pinnedMessages || [];
                const updatedPinned = currentPinned.filter((m: any) => {
                    const idStr = typeof m === 'object' ? (m._id || m.id)?.toString() : m?.toString();
                    return !messageIds.some((delId) => delId?.toString() === idStr);
                });
                return {
                    singleChat: {
                        ...state.singleChat,
                        chat: {
                            ...state.singleChat.chat,
                            pinnedMessages: updatedPinned
                        },
                        messages: state.singleChat.messages.filter((m) => !messageIds.includes(m._id?.toString()))
                    }
                };
            });
        });



        // ── Meeting events ─────────────────────────────────────────────────────
        newSocket.on("meeting:scheduled", ({ meeting, notification }: { meeting: any; notification: any }) => {
            addMeetingFromSocket(meeting);
            if (notification) addNotificationFromSocket(notification);
        });

        newSocket.on("meeting:updated", ({ meeting }: { meeting: any }) => {
            updateMeetingFromSocket(meeting);
        });

        newSocket.on("meeting:started", ({ meeting }: { meeting: any }) => {
            updateMeetingFromSocket(meeting);
        });

        newSocket.on("meeting:cancelled", ({ meeting }: { meeting: any }) => {
            removeMeetingFromSocket(meeting._id);
        });

        // ── Community events ───────────────────────────────────────────────────
        newSocket.on("community:created", (community: any) => {
            addOrUpdateCommunity(community);
        });

        newSocket.on("community:updated", (community: any) => {
            addOrUpdateCommunity(community);
        });

        newSocket.on("community:group_added", ({ communityId, groupId }: { communityId: string, groupId: string }) => {
            // we could refetch or just let `updated` handle the main payload
            // if `updated` sends the full populated community, this isn't strictly necessary.
        });

        newSocket.on("community:deleted", ({ communityId }: { communityId: string }) => {
            removeCommunity(communityId);
        });

        newSocket.on("conversation:updated", (conversation: any) => {
            useChat.getState().addNewChat(conversation);
        });

        newSocket.on("conversation:joined", (conversation: any) => {
            // New user added to a group — add it to their chat list
            useChat.getState().addNewChat(conversation);
            const chatName = conversation.name || "a new group";
            toast.success(`You were added to ${chatName}`, {
                icon: <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            });
        });

        newSocket.on("community:joined", (community: any) => {
            // New user added to a community group — add community to their list
            addOrUpdateCommunity(community);
            toast.success(`Welcome to ${community.name} community!`, {
                description: "You've been added by an administrator.",
                icon: <Users className="w-4 h-4 text-blue-500" />
            });
        });

        // ── Activity feed (previously SocketProvider) ──────────────────────
        newSocket.on("activity:new", (activity: any) => {
            addActivityFromSocket(activity);
            if (activity.type !== 'direct_message') {
                const actorName = activity.actorId?.firstName
                    ? `${activity.actorId.firstName} ${activity.actorId.lastName || ''}`.trim()
                    : activity.actorId?.name || activity.actorId?.username || 'FreelanceHub';
                toast(actorName, {
                    description: activity.content || `New ${activity.type.replace(/_/g, ' ')}`,
                    icon: '🔔'
                });
            }
        });

        newSocket.on("activity:unread_count", ({ count }: { count: number }) => {
            setUnreadCountFromSocket(count);
        });

        return () => {
            clearInterval(heartbeatInterval);
            newSocket.off("connect");
            newSocket.off("disconnect");
            newSocket.off("connect_error");
            newSocket.off("presence-initial");
            newSocket.off("presence-update");
            newSocket.off("new-message");
            newSocket.off("meeting:scheduled");
            newSocket.off("meeting:updated");
            newSocket.off("meeting:started");
            newSocket.off("meeting:cancelled");
            newSocket.off("community:created");
            newSocket.off("community:updated");
            newSocket.off("community:group_added");
            newSocket.off("community:deleted");
            newSocket.off("conversation:updated");
            newSocket.off("conversation:joined");
            newSocket.off("community:joined");
            newSocket.off("typing:start");
            newSocket.off("typing:stop");
            newSocket.off("message:deleted");
            newSocket.off("reconnect");
            newSocket.off("activity:new");
            newSocket.off("activity:unread_count");
            newSocket.disconnect();
            socketRef.current = null;
            document.removeEventListener('visibilitychange', handleVisibilityChange);

            // Clear typing timeouts
            typingTimeoutsRef.current.forEach(clearTimeout);
            typingTimeoutsRef.current.clear();

            // Close AudioContext
            if (audioCtxRef.current) {
                audioCtxRef.current.close().catch(console.error);
                audioCtxRef.current = null;
            }
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [session?.accessToken, (session?.user as any)?.id]);

    // ── Secondary Stable Room Subscription Hook ───────────────────────────
    useEffect(() => {
        if (!socket || !isConnected || !activeChatId) return;

        console.log(`[Socket.IO] Switching room to: ${activeChatId}`);
        socket.emit('join-conversation', { conversationId: activeChatId });

        // Maintain room presence via background heartbeat sync
        const chatHeartbeat = setInterval(() => {
            if (socket.connected) {
                socket.emit('heartbeat:conversation', { conversationId: activeChatId });
            }
        }, 20_000);

        return () => {
            clearInterval(chatHeartbeat);
            if (socket.connected) {
                socket.emit('leave-conversation', { conversationId: activeChatId });
            }
        };
    }, [socket, isConnected, activeChatId]);

    /** Join a Socket.IO room for a conversation */
    const joinConversation = useCallback((conversationId: string) => {
        socketRef.current?.emit("join-conversation", { conversationId });
    }, []);

    /** Leave a Socket.IO room */
    const leaveConversation = useCallback((conversationId: string) => {
        socketRef.current?.emit("leave-conversation", { conversationId });
    }, []);

    /**
     * Send a message via Socket.IO directly (no HTTP round-trip).
     * The gateway persists the message and broadcasts new-message to the room.
     */
    const sendSocketMessage = useCallback(
        (payload: {
            conversationId: string;
            content: string;
            attachments?: string[];
            replyTo?: string;
        }) => {
            if (!socketRef.current?.connected) {
                console.warn("[Socket.IO] Not connected — message not sent");
                return;
            }
            socketRef.current.emit("send-message", payload);
        },
        []
    );

    /** Returns true if the given user is 'online' or 'away' (has an active connection) */
    const isUserOnline = useCallback(
        (userId: string) => presenceMap.has(userId),
        [presenceMap]
    );

    /** Returns the full presence info for a user */
    const getPresence = useCallback(
        (userId: string): PresenceInfo => presenceMap.get(userId) ?? { status: 'offline', lastSeen: null },
        [presenceMap]
    );

    const contextValue = useMemo(() => ({
        socket,
        isConnected,
        isUserOnline,
        getPresence,
        joinConversation,
        leaveConversation,
        sendSocketMessage,
        enableAudio
    }), [socket, isConnected, isUserOnline, getPresence, joinConversation, leaveConversation, sendSocketMessage, enableAudio]);

    return (
        <ChatSocketContext.Provider
            value={contextValue}
        >
            {children}
        </ChatSocketContext.Provider>
    );
};
