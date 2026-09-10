"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import apiClient from "@/lib/api-client";
import { Message, useChat } from "./useChat";
import { useSession } from "next-auth/react";

const PAGE_LIMIT = 30;

interface PaginatedResponse {
    messages: Message[];
    nextCursor: string | null;
    hasMore: boolean;
}

interface UseChatMessagesState {
    messages: Message[];
    isLoading: boolean;
    isFetchingOlder: boolean;
    hasMore: boolean;
    nextCursor: string | null;
    error: string | null;
}

interface UseChatMessagesReturn extends UseChatMessagesState {
    fetchOlderMessages: () => Promise<boolean>;
    prependMessages: (newMessages: Message[]) => void;
    appendMessage: (message: Message) => void;
    updateMessage: (messageId: string, updates: Partial<Message>) => void;
    removeMessage: (messageId: string) => void;
    reset: () => void;
}

/**
 * Cache: holds paginated messages per chatId so switching chats
 * doesn't re-fetch already-loaded history.
 */
const messageCache = new Map<string, {
    messages: Message[];
    nextCursor: string | null;
    hasMore: boolean;
}>();

// ─── Global message listeners ───────────────────────────────────────────────
// This allows the socket context (which lives outside the hook consumer) to
// push new messages directly into the currently-active paginated message state.
type MessageListener = (message: Message) => void;
type UpdateListener = (messageId: string, updates: Partial<Message>) => void;
type RemoveListener = (messageId: string) => void;

interface GlobalListenerRegistry {
    appendListeners: Map<string, Set<MessageListener>>;
    updateListeners: Map<string, Set<UpdateListener>>;
    removeListeners: Map<string, Set<RemoveListener>>;
    clearListeners: Map<string, Set<() => void>>;
}

const globalRegistry: GlobalListenerRegistry = {
    appendListeners: new Map(),
    updateListeners: new Map(),
    removeListeners: new Map(),
    clearListeners: new Map(),
};

export function getMessageFromCache(chatId: string, messageId: string): Message | undefined {
    const cleanChatId = chatId?.toString() || "";
    const cached = messageCache.get(cleanChatId);
    return cached?.messages.find((m) => m._id?.toString() === messageId?.toString());
}

/**
 * Emit a new real-time message to the active chat message hook.
 * Called from socket context and sendMessage optimistic flow.
 *
 * Handles optimistic → real message replacement:
 * If the message is NOT optimistic (has a real _id) and an optimistic
 * placeholder exists with same content, replace it instead of appending a duplicate.
 */
export function appendMessageToChat(chatId: string, message: Message) {
    const cleanChatId = chatId?.toString() || "";
    const isOptimistic = message._id?.startsWith('optimistic-');

    const listeners = globalRegistry.appendListeners.get(cleanChatId);
    if (listeners) {
        listeners.forEach((fn) => fn(message));
    } else {
        // Not currently viewed — just update cache if exists
        const cached = messageCache.get(cleanChatId);
        if (cached) {
            const isDup = cached.messages.some((m) => m._id?.toString() === message._id?.toString());
            if (!isDup) {
                if (!isOptimistic) {
                    // Try to replace the optimistic placeholder
                    // Messages stored oldest-first, so newest optimistic is at the END
                    const optimisticIdx = cached.messages.findLastIndex((m: any) => {
                        if (!m._id.startsWith('optimistic-')) return false;
                        if (message.type && message.type !== 'text') {
                            return m.type === message.type;
                        }
                        return m.content === message.content;
                    });
                    if (optimisticIdx !== -1) {
                        const updated = [...cached.messages];
                        updated[optimisticIdx] = message;
                        messageCache.set(cleanChatId, { ...cached, messages: updated });
                        return;
                    }
                }
                // Append new messages to END (newest-last ordering)
                messageCache.set(cleanChatId, {
                    ...cached,
                    messages: [...cached.messages, message],
                });
            }
        }
    }
}

/**
 * Emit a message update to all active listeners.
 */
export function updateMessageInChat(chatId: string, messageId: string, updates: Partial<Message>) {
    const cleanChatId = chatId?.toString() || "";
    const listeners = globalRegistry.updateListeners.get(cleanChatId);
    if (listeners) {
        listeners.forEach((fn) => fn(messageId, updates));
    }
    // Also update cache
    const cached = messageCache.get(cleanChatId);
    if (cached) {
        messageCache.set(cleanChatId, {
            ...cached,
            messages: cached.messages.map((m) =>
                m._id?.toString() === messageId?.toString() ? { ...m, ...updates } : m
            ),
        });
    }
}

/**
 * Remove a message from active chat.
 */
export function removeMessageFromChat(chatId: string, messageId: string) {
    const cleanChatId = chatId?.toString() || "";
    const listeners = globalRegistry.removeListeners.get(cleanChatId);
    if (listeners) {
        listeners.forEach((fn) => fn(messageId));
    }
    // Also update cache
    const cached = messageCache.get(cleanChatId);
    if (cached) {
        messageCache.set(cleanChatId, {
            ...cached,
            messages: cached.messages.filter((m) => m._id?.toString() !== messageId?.toString()),
        });
    }
}

/**
 * Clear all messages from a chat.
 */
export function clearChatMessages(chatId: string) {
    const cleanChatId = chatId?.toString() || "";
    const listeners = globalRegistry.clearListeners.get(cleanChatId);
    if (listeners) {
        listeners.forEach((fn) => fn());
    }
    // Also clear cache
    messageCache.delete(cleanChatId);
}

// ─────────────────────────────────────────────────────────────────────────────

const getRecipientId = (chatId: string, currentUserId: string, chats: any[], singleChat: any): string | undefined => {
    let chat = chats.find(c => c._id === chatId);
    if (!chat && singleChat?.chat?._id === chatId) {
        chat = singleChat.chat;
    }
    if (chat && chat.type === 'direct') {
        const otherParticipant = chat.participants.find((p: any) => {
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

import { useE2EE } from "@/providers/e2ee/E2EEProvider";

export function useChatMessages(chatId: string | null): UseChatMessagesReturn {
    const cleanChatId = chatId?.toString() || null;
    const { decryptMessageForChat, isInitialized } = useE2EE();
    const { data: session } = useSession();
    const chats = useChat(s => s.chats);
    const singleChat = useChat(s => s.singleChat);
    const currentUserId = session?.user ? ((session.user as any).id || (session.user as any)._id || (session.user as any).userId) : null;
    const [state, setState] = useState<UseChatMessagesState>({
        messages: [],
        isLoading: false,
        isFetchingOlder: false,
        hasMore: false,
        nextCursor: null,
        error: null,
    });

    const decryptSingleMessage = useCallback(async (msg: any, chatId: string, recipientId: string | undefined) => {
        let updatedMsg = { ...msg };
        
        if (updatedMsg.isEncrypted && updatedMsg.content && updatedMsg.initializationVector && !updatedMsg.isDecrypted) {
            const senderId = typeof updatedMsg.senderId === 'string' ? updatedMsg.senderId : updatedMsg.senderId?._id;
            try {
                const decrypted = await decryptMessageForChat(chatId, updatedMsg.content, updatedMsg.initializationVector, senderId, recipientId);
                const success = decrypted && decrypted !== "[Decryption Failed]";
                if (success) {
                    updatedMsg.content = decrypted;
                    updatedMsg.isDecrypted = true;
                } else {
                    updatedMsg.content = "[Decryption Failed]";
                }
            } catch (e) {
                console.error("[useChatMessages] Decryption failed", e);
                updatedMsg.content = "[Decryption Failed]";
            }
        }
        
        // Decrypt replyTo message if it exists and is encrypted
        if (updatedMsg.replyTo && typeof updatedMsg.replyTo === 'object' && updatedMsg.replyTo.isEncrypted && updatedMsg.replyTo.content && updatedMsg.replyTo.initializationVector && !updatedMsg.replyTo.isDecrypted) {
            const replySenderId = typeof updatedMsg.replyTo.senderId === 'string' ? updatedMsg.replyTo.senderId : updatedMsg.replyTo.senderId?._id;
            try {
                const replyDecrypted = await decryptMessageForChat(chatId, updatedMsg.replyTo.content, updatedMsg.replyTo.initializationVector, replySenderId, recipientId);
                const replySuccess = replyDecrypted && replyDecrypted !== "[Decryption Failed]";
                updatedMsg.replyTo = {
                    ...updatedMsg.replyTo,
                    content: replySuccess ? replyDecrypted : "[Decryption Failed]",
                    isDecrypted: replySuccess ? true : undefined
                };
            } catch (e) {
                console.error("[useChatMessages] Reply decryption failed", e);
                updatedMsg.replyTo = {
                    ...updatedMsg.replyTo,
                    content: "[Decryption Failed]"
                };
            }
        }
        
        return updatedMsg;
    }, [decryptMessageForChat]);

    // Ref to prevent duplicate in-flight requests
    const inflightRef = useRef(false);
    const chatIdRef = useRef<string | null>(null);

    const reset = useCallback(() => {
        setState({
            messages: [],
            isLoading: false,
            isFetchingOlder: false,
            hasMore: false,
            nextCursor: null,
            error: null,
        });
    }, []);

    /**
     * Append a new realtime message to the bottom.
     * Socket-delivered messages call this.
     * If message is real (not optimistic), attempts to replace an optimistic placeholder.
     */
    const appendMessage = useCallback((message: Message) => {
        setState((s) => {
            const isOptimistic = message._id?.startsWith('optimistic-');
            // For real messages: try to replace an optimistic placeholder with matching content
            // Messages are stored oldest-first, so newest optimistic is near the END
            if (!isOptimistic) {
                const optimisticIdx = [...s.messages].reverse().findIndex((m) => {
                    if (!m._id.startsWith('optimistic-')) return false;
                    if (message.isEncrypted) {
                        return m.isEncrypted;
                    }
                    if (message.type && message.type !== 'text') {
                        return m.type === message.type;
                    }
                    return m.content === message.content;
                });
                const realIdx = optimisticIdx !== -1 ? s.messages.length - 1 - optimisticIdx : -1;
                if (realIdx !== -1) {
                    const updated = [...s.messages];
                    updated[realIdx] = message;
                    if (chatIdRef.current) {
                        const cached = messageCache.get(chatIdRef.current);
                        if (cached) messageCache.set(chatIdRef.current, { ...cached, messages: updated });
                    }
                    return { ...s, messages: updated };
                }
            }
            // Standard dedup + append to END (newest-last ordering)
            const isDuplicate = s.messages.some((m) => m._id?.toString() === message._id?.toString());
            if (isDuplicate) return s;
            const updated = [...s.messages, message];
            if (chatIdRef.current) {
                const cached = messageCache.get(chatIdRef.current);
                if (cached) {
                    messageCache.set(chatIdRef.current, { ...cached, messages: updated });
                }
            }
            return { ...s, messages: updated };
        });
    }, []);

    /**
     * Update a single message in-place (e.g. reactions, edits, status).
     */
    const updateMessage = useCallback((messageId: string, updates: Partial<Message>) => {
        setState((s) => {
            const updated = s.messages.map((m) =>
                m._id?.toString() === messageId?.toString() ? { ...m, ...updates } : m
            );
            if (chatIdRef.current) {
                const cached = messageCache.get(chatIdRef.current);
                if (cached) {
                    messageCache.set(chatIdRef.current, { ...cached, messages: updated });
                }
            }
            return { ...s, messages: updated };
        });
    }, []);

    /**
     * Remove a message from the list (e.g. deletion).
     */
    const removeMessage = useCallback((messageId: string) => {
        setState((s) => {
            const updated = s.messages.filter((m) => m._id?.toString() !== messageId?.toString());
            if (chatIdRef.current) {
                const cached = messageCache.get(chatIdRef.current);
                if (cached) {
                    messageCache.set(chatIdRef.current, { ...cached, messages: updated });
                }
            }
            return { ...s, messages: updated };
        });
    }, []);

    // ── Register / unregister global listeners ────────────────────────────────
    useEffect(() => {
        if (!cleanChatId) return;
        chatIdRef.current = cleanChatId;

        // Append listener
        if (!globalRegistry.appendListeners.has(cleanChatId)) {
            globalRegistry.appendListeners.set(cleanChatId, new Set());
        }
        globalRegistry.appendListeners.get(cleanChatId)!.add(appendMessage);

        // Update listener
        if (!globalRegistry.updateListeners.has(cleanChatId)) {
            globalRegistry.updateListeners.set(cleanChatId, new Set());
        }
        globalRegistry.updateListeners.get(cleanChatId)!.add(updateMessage);

        // Remove listener
        if (!globalRegistry.removeListeners.has(cleanChatId)) {
            globalRegistry.removeListeners.set(cleanChatId, new Set());
        }
        globalRegistry.removeListeners.get(cleanChatId)!.add(removeMessage);

        // Clear listener
        if (!globalRegistry.clearListeners.has(cleanChatId)) {
            globalRegistry.clearListeners.set(cleanChatId, new Set());
        }
        globalRegistry.clearListeners.get(cleanChatId)!.add(reset);

        return () => {
            globalRegistry.appendListeners.get(cleanChatId)?.delete(appendMessage);
            globalRegistry.updateListeners.get(cleanChatId)?.delete(updateMessage);
            globalRegistry.removeListeners.get(cleanChatId)?.delete(removeMessage);
            globalRegistry.clearListeners.get(cleanChatId)?.delete(reset);
        };
    }, [cleanChatId, appendMessage, updateMessage, removeMessage]);

    /**
     * Fetch the initial page of messages (newest PAGE_LIMIT) when chatId changes.
     */
    const fetchInitial = useCallback(async (id: string) => {
        setState((s) => ({ ...s, isLoading: true, error: null }));
        inflightRef.current = true;

        try {
            const { data } = await apiClient.get<PaginatedResponse>(
                `/messages/${id}?limit=${PAGE_LIMIT}&order=desc`
            );

            // Guard: if chat changed while fetching, discard
            if (chatIdRef.current !== id) return;

            // Decrypt messages if needed
            const recipientId = currentUserId ? getRecipientId(id, currentUserId, chats, singleChat) : undefined;
            const decryptedMessages = await Promise.all(data.messages.map(msg => decryptSingleMessage(msg, id, recipientId)));

            // API returns newest-first (order=desc). Reverse so oldest is at index 0 (bottom of chat = newest visible on screen)
            const orderedMessages = [...decryptedMessages].reverse();

            const result = {
                messages: orderedMessages,
                nextCursor: data.nextCursor,
                hasMore: data.hasMore,
            };

            messageCache.set(id, result);

            setState((s) => ({
                ...s,
                ...result,
                isLoading: false,
            }));
        } catch (err: any) {
            if (chatIdRef.current !== id) return;
            setState((s) => ({
                ...s,
                isLoading: false,
                error: err.message || "Failed to load messages",
            }));
        } finally {
            inflightRef.current = false;
        }
    }, []);

    /**
     * Load older messages using the cursor from the oldest loaded message.
     * Preserves scroll position via the returned promise (caller handles DOM).
     */
    const fetchOlderMessages = useCallback(async (): Promise<boolean> => {
        if (!cleanChatId || !state.hasMore || state.isFetchingOlder || inflightRef.current) return false;

        inflightRef.current = true;
        setState((s) => ({ ...s, isFetchingOlder: true }));

        try {
            const { data } = await apiClient.get<PaginatedResponse>(
                `/messages/${cleanChatId}?cursor=${encodeURIComponent(state.nextCursor!)}&limit=${PAGE_LIMIT}&order=desc`
            );

            if (chatIdRef.current !== cleanChatId) return false;

            // Decrypt messages if needed
            const recipientId = currentUserId ? getRecipientId(cleanChatId, currentUserId, chats, singleChat) : undefined;
            const decryptedMessages = await Promise.all(data.messages.map(msg => decryptSingleMessage(msg, cleanChatId, recipientId)));

            // API returns newest-first (order=desc). Reverse to oldest-first before prepending to current messages.
            const orderedOlderMessages = [...decryptedMessages].reverse();

            setState((s) => {
                // Deduplicate: filter out IDs already in state
                const existingIds = new Set(s.messages.map((m) => m._id?.toString()));
                const unique = orderedOlderMessages.filter((m) => !existingIds.has(m._id?.toString()));

                // Prepend older messages to BEGINNING (they're older than current messages)
                const merged = [...unique, ...s.messages];

                // Update cache
                messageCache.set(cleanChatId, {
                    messages: merged,
                    nextCursor: data.nextCursor,
                    hasMore: data.hasMore,
                });

                return {
                    ...s,
                    messages: merged,
                    nextCursor: data.nextCursor,
                    hasMore: data.hasMore,
                    isFetchingOlder: false,
                };
            });
            return true;
        } catch (err: any) {
            if (chatIdRef.current !== cleanChatId) return false;
            setState((s) => ({
                ...s,
                isFetchingOlder: false,
                error: err.message || "Failed to fetch older messages",
            }));
            return false;
        } finally {
            inflightRef.current = false;
        }
    }, [cleanChatId, state.hasMore, state.isFetchingOlder, state.nextCursor, chats, singleChat, currentUserId, decryptSingleMessage]);

    /**
     * Prepend a batch of older messages to the top.
     */
    const prependMessages = useCallback((newMessages: Message[]) => {
        setState((s) => {
            const existingIds = new Set(s.messages.map((m) => m._id?.toString()));
            const unique = newMessages.filter((m) => !existingIds.has(m._id?.toString()));
            // Prepend older messages to the beginning (they precede current messages)
            const merged = [...unique, ...s.messages];
            if (chatIdRef.current) {
                messageCache.set(chatIdRef.current, {
                    messages: merged,
                    nextCursor: s.nextCursor,
                    hasMore: s.hasMore,
                });
            }
            return { ...s, messages: merged };
        });
    }, []);

    // Re-decrypt messages when E2EE initializes or conversation metadata is loaded
    useEffect(() => {
        if (!isInitialized || !cleanChatId) return;

        const chat = chats.find(c => c._id === cleanChatId) || singleChat?.chat;
        if (chat && chat.type === 'direct') {
            const hasParticipants = chat.participants && chat.participants.length > 0;
            if (!hasParticipants) return; // Wait for participants metadata to load
        }

        const recipientId = currentUserId ? getRecipientId(cleanChatId, currentUserId, chats, singleChat) : undefined;
        const undecryptedMsgs = state.messages.filter(msg => {
            const needsMainDecryption = msg.isEncrypted && !msg.isDecrypted && msg.content && msg.initializationVector;
            const needsReplyDecryption = msg.replyTo && typeof msg.replyTo === 'object' && msg.replyTo.isEncrypted && !msg.replyTo.isDecrypted && msg.replyTo.content && msg.replyTo.initializationVector;
            return needsMainDecryption || needsReplyDecryption;
        });
        if (undecryptedMsgs.length === 0) return;

        let isMounted = true;

        const decryptAll = async () => {
            let changed = false;
            const updatedMessages = await Promise.all(state.messages.map(async (msg) => {
                // Determine if we need to decrypt either the main message OR the replyTo message
                const needsMainDecryption = msg.isEncrypted && !msg.isDecrypted && msg.content && msg.initializationVector;
                const needsReplyDecryption = msg.replyTo && typeof msg.replyTo === 'object' && msg.replyTo.isEncrypted && !msg.replyTo.isDecrypted && msg.replyTo.content && msg.replyTo.initializationVector;
                
                if (needsMainDecryption || needsReplyDecryption) {
                    changed = true;
                    return await decryptSingleMessage(msg, cleanChatId, recipientId);
                }
                return msg;
            }));

            if (isMounted && changed) {
                setState(s => ({ ...s, messages: updatedMessages }));
                // Also update cache
                const cached = messageCache.get(cleanChatId);
                if (cached) {
                    messageCache.set(cleanChatId, {
                        ...cached,
                        messages: updatedMessages
                    });
                }
            }
        };

        decryptAll();

        return () => {
            isMounted = false;
        };
    }, [isInitialized, cleanChatId, state.messages, session, decryptMessageForChat, chats, singleChat, currentUserId]);

    // Load messages whenever chatId changes
    useEffect(() => {
        if (!cleanChatId) {
            reset();
            chatIdRef.current = null;
            return;
        }

        chatIdRef.current = cleanChatId;
        
        // Restore from cache if available to skip redundant network calls
        const cached = messageCache.get(cleanChatId);
        if (cached) {
            setState({
                messages: cached.messages,
                nextCursor: cached.nextCursor,
                hasMore: cached.hasMore,
                isLoading: false,
                isFetchingOlder: false,
                error: null,
            });
            return;
        }

        reset();
        fetchInitial(cleanChatId);
    }, [cleanChatId]); // eslint-disable-line react-hooks/exhaustive-deps

    return {
        ...state,
        fetchOlderMessages,
        prependMessages,
        appendMessage,
        updateMessage,
        removeMessage,
        reset,
    };
}
