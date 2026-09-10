
import { create } from "zustand";
import { persist } from "zustand/middleware";
import apiClient from "@/lib/api-client";
import { toast } from "sonner";
import { uploadFile } from "@/lib/upload-utils";
import { generateId } from "@/lib/utils";
import { appendMessageToChat, updateMessageInChat, clearChatMessages, getMessageFromCache, removeMessageFromChat } from "./useChatMessages";

const pendingFileMap = new Map<string, Record<number, any>>();

export interface Hashtag {
    name: string;
    count: number;
}

export interface User {
    _id: string;
    name: string;
    username?: string;
    firstName?: string;
    lastName?: string;
    email: string;
    avatar?: string;
    isAI?: boolean;
}

export interface Message {
    _id: string;
    conversationId: string;
    senderId: User | string;
    content: string;
    attachments?: string[];
    replyTo?: Message | string | null;
    createdAt: string;
    updatedAt: string;
    status?: string; // 'sending', 'sent', etc.
    readBy?: { userId: any; readAt: string }[];
    starredBy?: string[];
    isStarred?: boolean;
    type?: string;
    reactions?: { userId: any; emoji: string }[];
    isForwarded?: boolean;
    isEncrypted?: boolean;
    isDecrypted?: boolean;
    plaintext?: string;
    initializationVector?: string;
    encryptionKeyId?: string;
    doodleUrl?: string;
    canvasWidth?: number;
    canvasHeight?: number;
    doodleScrollOffset?: number;
    postId?: string;
    courseId?: string;
    jobId?: any;
    gigId?: any;
    strokes?: any[];
    errorMessage?: string;
    isLimitError?: boolean;
}

export interface Conversation {
    _id: string;
    id?: string;
    name?: string;
    type?: string;
    isGroup?: boolean; // mapped from type
    participants: { userId: User; role: string; unreadCount?: number; mutedUntil?: string }[];
    lastMessage?: Message;
    unreadCount?: number;
    createdAt?: string;
    updatedAt?: string;
    lastMessageAt?: string;
    avatar?: string;
    description?: string;
    communityId?: { _id: string; name: string; avatar?: string };
    status?: string;
    createdBy?: string;
    pinnedMessages: (string | Message)[];
    isPinnedForMe?: boolean;
    /** Set when conversation is linked to a FreelanceOrder (WORKROOM_CHAT). */
    freelanceOrderId?: string;
    /**
     * Lifecycle status for freelance-linked conversations.
     * 'archived' = old GENERAL_CHAT after order activation (read-only).
     * 'moved_to_workroom' = the new WORKROOM_CHAT created on activation.
     */
    freelanceStatus?: 'active' | 'hired' | 'moved_to_workroom' | 'archived';
}

interface ChatState {
    chats: Conversation[];
    users: User[];
    hashtags: Hashtag[];
    singleChat: {
        chat: Conversation;
        messages: Message[];
    } | null;

    isChatsLoading: boolean;
    hashtagPosts: any[];
    isHashtagPostsLoading: boolean;
    isUsersLoading: boolean;
    isHashtagsLoading: boolean;
    isCreatingChat: boolean;
    isSingleChatLoading: boolean;
    isSendingMsg: boolean;
    isAddingParticipants: boolean;

    // Pagination
    hasMoreChats: boolean;
    chatPage: number;
    isFetchingMoreChats: boolean;
    currentFilter: 'all' | 'groups' | 'unread' | 'favorites';
    setFilter: (filter: 'all' | 'groups' | 'unread' | 'favorites') => void;
    globalMarkReadAt?: number;
    _lastChatsFetch: number;

    fetchAllUsers: () => void;
    fetchChats: (filter?: 'all' | 'groups' | 'unread' | 'favorites', decryptConversationFn?: (conv: Conversation) => Promise<Conversation>) => void;
    fetchMoreChats: (decryptConversationFn?: (conv: Conversation) => Promise<Conversation>) => Promise<void>;
    createChat: (participantId: string) => Promise<Conversation | null>;
    fetchSingleChat: (chatId: string) => void;
    sendMessage: (payload: {
        conversationId: string;
        content?: string;
        attachments?: string[];
        replyTo?: string;
        isForwarded?: boolean;
        isEncrypted?: boolean;
        plaintext?: string;
        initializationVector?: string;
        encryptionKeyId?: string;
        type?: string;
        doodleUrl?: string;
        canvasWidth?: number;
        canvasHeight?: number;
        postId?: string;
        courseId?: string;
        jobId?: string;
        gigId?: string;
        file?: File;
    }) => Promise<void>;

    addNewChat: (newChat: Conversation) => void;
    updateChatLastMessage: (chatId: string, lastMessage: Message) => void;
    addNewMessage: (chatId: string, message: Message) => void;
    searchUsers: (query: string) => Promise<User[]>;
    searchHashtags: (query: string) => Promise<Hashtag[]>;
    searchPostsByHashtag: (query: string) => Promise<any[]>;
    createGroupChat: (name: string, participantIds: string[]) => Promise<Conversation | null>;
    addParticipants: (conversationId: string, userIds: string[]) => Promise<Conversation | null>;
    removeParticipant: (conversationId: string, userId: string) => Promise<Conversation | null>;
    fetchContactList: () => Promise<void>;

    incrementUnread: (chatId: string, currentUserId: string) => void;
    markChatAsRead: (chatId: string) => void;
    markAllChatsAsRead: () => Promise<void>;
    markMessagesAsReadGlobally: (chatId: string, userId: string, readAt: string) => void;
    pendingReadReceipts: Set<string>;
    starMessages: (messageIds: string[]) => Promise<void>;
    unstarMessages: (messageIds: string[]) => Promise<void>;
    deleteMessages: (messageIds: string[]) => Promise<void>;
    deleteMessage: (messageId: string, mode: 'me' | 'everyone') => void;
    muteChat: (chatId: string, duration: number) => Promise<void>;
    unmuteChat: (chatId: string) => Promise<void>;
    updateDisappearingMessages: (chatId: string, enabled: boolean, duration: number) => Promise<void>;
    updateConversation: (chatId: string, payload: { name?: string; avatar?: string; description?: string }) => Promise<Conversation | null>;
    joinGroup: (chatId: string) => Promise<Conversation | null>;
    leaveGroup: (chatId: string) => Promise<boolean>;
    deleteConversation: (chatId: string) => Promise<void>;
    acceptInvite: (chatId: string) => Promise<void>;
    rejectInvite: (chatId: string) => Promise<void>;
    clearChat: (chatId: string) => Promise<void>;
    blockUser: (userId: string) => Promise<void>;
    unblockUser: (userId: string) => Promise<void>;
    reportEntity: (payload: { reportedEntityType: string; reportedEntityId: string; reason: string; description: string }) => Promise<void>;
    blockedUsers: string[];
    fetchBlockedUsers: () => Promise<void>;
    togglePin: (chatId: string) => Promise<void>;

    reactToMessage: (conversationId: string, messageId: string, emoji: string, userId: string) => Promise<void>;
    reactToMessageOptimistic: (conversationId: string, messageId: string, emoji: string, userId: string) => void;
    removeReaction: (conversationId: string, messageId: string, emoji: string, userId: string) => Promise<void>;
    removeReactionOptimistic: (conversationId: string, messageId: string, emoji: string, userId: string) => void;
    updateMessageReaction: (conversationId: string, messageId: string, reactions: any[]) => void;

    pinMessage: (conversationId: string, messageId: string) => Promise<void>;
    unpinMessage: (conversationId: string, messageId: string) => Promise<void>;
    updatePinnedMessages: (conversationId: string, pinnedMessages: (string | Message)[]) => void;
    updatePinnedMessage: (conversationId: string, messageId: string | null) => void;
    isNewMessageModalOpen: boolean;
    setNewMessageModalOpen: (open: boolean) => void;
    finalizeMessageSend: (
        conversationId: string,
        messageId: string,
        finalAttachments: any[],
        originalMsg: Message
    ) => Promise<void>;
}

const sortConversations = (conversations: Conversation[]) => {
    return [...conversations].sort((a: any, b: any) => {
        // 1. Primary: Message presence (WhatsApp style: chats with messages come before empty ones)
        const hasA = !!(a.lastMessageAt || a.lastMessage);
        const hasB = !!(b.lastMessageAt || b.lastMessage);
        if (hasA && !hasB) return -1;
        if (!hasA && hasB) return 1;

        if (hasA) {
            // 2. Tertiary: Recency of the last message (match UI display)
            const timeA = new Date(a.lastMessage?.createdAt || a.updatedAt || a.lastMessageAt || 0).getTime();
            const timeB = new Date(b.lastMessage?.createdAt || b.updatedAt || b.lastMessageAt || 0).getTime();
            return timeB - timeA;
        } else {
            // 3. Quaternary: Conversation creation time (latest created empty chats first)
            const timeA = new Date(a.createdAt || 0).getTime();
            const timeB = new Date(b.createdAt || 0).getTime();
            return timeB - timeA;
        }
    });
};

export const useChat = create<ChatState>()(
    persist(
        (set, get) => ({
    chats: [],
    users: [],
    hashtags: [],
    singleChat: null,
    hashtagPosts: [],

    isChatsLoading: false,
    isUsersLoading: false,
    isHashtagsLoading: false,
    isHashtagPostsLoading: false,
    isCreatingChat: false,
    isSingleChatLoading: false,
    isSendingMsg: false,
    isAddingParticipants: false,
    blockedUsers: [],
    pendingReadReceipts: new Set<string>(),
    isNewMessageModalOpen: false,
    setNewMessageModalOpen: (open) => set({ isNewMessageModalOpen: open }),

    hasMoreChats: true,
    chatPage: 1,
    isFetchingMoreChats: false,
    currentFilter: 'all',
    globalMarkReadAt: 0,
    _lastChatsFetch: 0,

    setFilter: (filter) => {
        if (get().currentFilter === filter) return;
        set({ currentFilter: filter, chats: [], chatPage: 1, hasMoreChats: true });
        get().fetchChats(filter);
    },

    fetchAllUsers: async () => {
        set({ isUsersLoading: true });
        try {
            const { data } = await apiClient.get<User[]>("/users");
            set({ users: data });
        } catch (error: any) {
            console.error("Failed to fetch users", error);
        } finally {
            set({ isUsersLoading: false });
        }
    },

    fetchChats: async (filterOverride?: 'all' | 'groups' | 'unread' | 'favorites', decryptConversationFn?: (conv: Conversation) => Promise<Conversation>) => {
        const currentFilter = filterOverride || get().currentFilter;
        set({ isChatsLoading: true, chatPage: 1, hasMoreChats: true });
        try {
            const { data } = await apiClient.get<{ conversations: Conversation[], hasMore: boolean }>(`/conversations?page=1&limit=20&filter=${currentFilter}&scope=freelance`);
            
            // Check if we recently marked all as read
            const { globalMarkReadAt } = get();
            const recentlyMarkedRead = globalMarkReadAt && (Date.now() - globalMarkReadAt < 5000);
            
            let processedConversations = data.conversations;
            if (recentlyMarkedRead) {
                processedConversations = processedConversations.map(c => {
                    const newC = { ...c, unreadCount: 0 };
                    if (newC.participants) {
                        newC.participants = newC.participants.map((p: any) => ({ ...p, unreadCount: 0 }));
                    }
                    return newC;
                });
            }
            
            if (decryptConversationFn) {
                processedConversations = await Promise.all(
                    processedConversations.map(c => decryptConversationFn(c))
                );
            } else {
                console.warn('[E2EE] fetchChats called without decryptConversationFn — lastMessage may be ciphertext');
            }
            
            const sortedData = sortConversations(processedConversations);
            set({ chats: sortedData, hasMoreChats: data.hasMore, _lastChatsFetch: Date.now() });
        } catch (error: any) {
            console.warn("Failed to fetch chats", error);
        } finally {
            set({ isChatsLoading: false });
        }
    },

    fetchMoreChats: async (decryptConversationFn?: (conv: Conversation) => Promise<Conversation>) => {
        const { chatPage, hasMoreChats, isFetchingMoreChats, currentFilter } = get();
        if (!hasMoreChats || isFetchingMoreChats) return;

        set({ isFetchingMoreChats: true });
        const nextPage = chatPage + 1;
        try {
            const { data } = await apiClient.get<{ conversations: Conversation[], hasMore: boolean }>(`/conversations?page=${nextPage}&limit=20&filter=${currentFilter}&scope=freelance`);

            let processedConversations = data.conversations;
            if (decryptConversationFn) {
                processedConversations = await Promise.all(
                    processedConversations.map(c => decryptConversationFn(c))
                );
            } else {
                console.warn('[E2EE] fetchMoreChats called without decryptConversationFn — lastMessage may be ciphertext');
            }

            set((state) => {
                // Filter out duplicates just in case
                const newVisibleChats = processedConversations.filter(
                    (newChat) => !state.chats.some((existingChat) => existingChat._id === newChat._id)
                );

                // Append new chats to the end to prevent list jumping while scrolling.
                // We only sort the newly fetched items among themselves.
                const finalChats = [...state.chats, ...sortConversations(newVisibleChats)];

                return {
                    chats: finalChats,
                    chatPage: nextPage,
                    hasMoreChats: data.hasMore
                };
            });
        } catch (error: any) {
            console.error("Failed to fetch more chats", error);
        } finally {
            set({ isFetchingMoreChats: false });
        }
    },

    togglePin: async (chatId: string) => {
        try {
            const { data } = await apiClient.patch<Conversation>(`/conversations/${chatId}/toggle-pin`, {});

            set((state) => {
                const updatedChats = state.chats.map(c => c._id === chatId ? data : c);
                const sorted = sortConversations(updatedChats);
                const newSingleChat = state.singleChat && state.singleChat.chat._id?.toString() === chatId?.toString()
                    ? { ...state.singleChat, chat: data }
                    : state.singleChat;

                return { chats: sorted, singleChat: newSingleChat };
            });

            if (get().currentFilter === 'favorites') {
                get().fetchChats();
            }

            toast.success("Pin status updated");
        } catch (error: any) {
            console.error("Failed to toggle pin", error);
            toast.error("Failed to update pin status");
        }
    },

    createChat: async (participantId: string) => {
        set({ isCreatingChat: true });
        try {
            const { data } = await apiClient.post("/conversations", {
                type: 'general_chat',
                participantIds: [participantId]
            });
            const newChat = data;
            get().addNewChat(newChat);
            return newChat;
        } catch (error: any) {
            console.error("Failed to create chat", error);
            return null;
        } finally {
            set({ isCreatingChat: false });
        }
    },

    fetchSingleChat: async (chatId: string) => {
        if (!chatId || chatId === "undefined" || chatId === "null") {
            return;
        }

        const state = get();

        // Skip if already loading
        if (state.isSingleChatLoading) {
            return;
        }

        // Instantly show cached chat data while the fresh fetch is in-flight
        const existingChat = state.chats.find(c => c._id === chatId);
        if (existingChat) {
            set({
                singleChat: {
                    chat: existingChat,
                    messages: state.singleChat?.chat?._id === chatId ? state.singleChat.messages : []
                },
                isSingleChatLoading: false
            });
            console.log(`[Chat] Showing cached chat for ${chatId}, fetching fresh data...`);
        } else if (state.singleChat?.chat?._id !== chatId) {
            // No cache — show loading state
            set({ isSingleChatLoading: true, singleChat: null });
        }

        const fetchWithRetry = async (url: string, retries = 2): Promise<any> => {
            try {
                return await apiClient.get(url);
            } catch (err: any) {
                if (retries > 0 && !err.response) {
                    console.warn(`[Chat] Network error fetching ${url}, retrying... (${retries} left)`);
                    await new Promise(r => setTimeout(r, 1000));
                    return fetchWithRetry(url, retries - 1);
                }
                throw err;
            }
        };

        try {
            // Always fetch fresh conversation metadata so status/createdBy are never stale
            const chatRes = await fetchWithRetry(`/conversations/${chatId}`);

            set((state) => {
                const currentMessages = state.singleChat?.chat?._id === chatId ? state.singleChat.messages : [];
                return {
                    singleChat: {
                        chat: chatRes.data,
                        messages: currentMessages
                    }
                };
            });

            // Also update the chat in the list with fresh data (so status is correct in list too)
            set((state) => ({
                chats: state.chats.map(c => c._id === chatId ? { ...c, ...chatRes.data } : c)
            }));

            console.log(`[Chat] Successfully loaded fresh chat metadata for ${chatId}`);
        } catch (error: any) {
            console.error(`[Chat] Failed to fetch chat details for ${chatId}:`, {
                message: error.message,
                status: error.response?.status,
                code: error.code,
                url: error.config?.url
            });
        } finally {
            set({ isSingleChatLoading: false });
        }
    },



    sendMessage: async (payload) => {
        set({ isSendingMsg: true });
        const { 
            conversationId, 
            content, 
            plaintext,
            attachments, 
            replyTo, 
            isForwarded, 
            type, 
            doodleUrl, 
            canvasWidth, 
            canvasHeight, 
            doodleScrollOffset,
            postId,
            courseId,
            jobId,
            gigId,
            file,
            strokes
        } = payload as any;


        // 1. Determine if E2EE is applicable (Direct messages)
        const currentChat = get().chats.find(c => c._id === conversationId);
        const isDirect = currentChat?.type === 'direct';

        // Optimistic move to top instantly when sending
        const optimisticId = `optimistic-${generateId()}`;
        const nowStr = new Date().toISOString();
        const optimisticMsg: Message = {
            _id: optimisticId,
            conversationId,
            senderId: 'me',
            content: plaintext || content || '',
            attachments: attachments || [],
            replyTo: replyTo || null,
            status: 'sending',
            reactions: [],
            isForwarded: isForwarded || false,
            isEncrypted: payload.isEncrypted,
            isDecrypted: payload.isEncrypted ? true : undefined,
            initializationVector: payload.initializationVector,
            encryptionKeyId: payload.encryptionKeyId,
            type: type || 'text',
            doodleUrl: doodleUrl,
            canvasWidth: canvasWidth,
            canvasHeight: canvasHeight,
            doodleScrollOffset: doodleScrollOffset,
            postId: postId,
            courseId: courseId,
            jobId: jobId,
            gigId: gigId,
            strokes: strokes,
            createdAt: nowStr,
            updatedAt: nowStr,
        };

        appendMessageToChat(conversationId, optimisticMsg);
        get().updateChatLastMessage(conversationId, optimisticMsg);

        try {
            let finalDoodleUrl = doodleUrl;
            if (file) {
                try {
                    const uploadRes = await uploadFile(file, { folder: 'doodles' });
                    finalDoodleUrl = uploadRes.secure_url;
                } catch (uploadErr) {
                    console.error("Failed to upload doodle image", uploadErr);
                    toast.error("Failed to upload doodle image");
                    // Optionally remove the optimistic message here, but let's just abort the POST
                    return;
                }
            }

            const { data } = await apiClient.post("/messages", {
                conversationId,
                content: content || '',
                attachments: attachments || [],
                replyTo: replyTo || null,
                isForwarded: isForwarded || false,
                isEncrypted: payload.isEncrypted || false,
                initializationVector: payload.initializationVector || null,
                encryptionKeyId: payload.encryptionKeyId || null,
                type: type || 'text',
                doodleUrl: finalDoodleUrl || null,
                canvasWidth: canvasWidth || null,
                canvasHeight: canvasHeight || null,
                doodleScrollOffset: doodleScrollOffset || 0,
                postId: postId || null,
                courseId: courseId || null,
                jobId: jobId || null,
                gigId: gigId || null,
                strokes: strokes || null
            });

            console.info("useChat API response for sent doodle message:", {    
                messageId: data._id,
                canvasWidth: data.canvasWidth,
                canvasHeight: data.canvasHeight,
                doodleScrollOffset: data.doodleScrollOffset
            });

            const finalSavedMessage = {
                ...data,
                content: plaintext || data.content,
                isDecrypted: payload.isEncrypted ? true : undefined
            };
            updateMessageInChat(conversationId, optimisticId, { ...finalSavedMessage, status: 'sent', doodleUrl: finalDoodleUrl, strokes: strokes });
            get().updateChatLastMessage(conversationId, finalSavedMessage);
        } catch (error: any) {
            console.error("Failed to send message", {
                status: error.response?.status,
                data: error.response?.data,
                message: error.message
            });
            const errMsg = error.response?.data?.message || "Message failed to send. Please try again.";
            const isLimit = errMsg.toLowerCase().includes("limit reached") || errMsg.toLowerCase().includes("message limit");
            updateMessageInChat(conversationId, optimisticId, { 
                status: 'error',
                errorMessage: errMsg,
                isLimitError: isLimit 
            });
            toast.error(errMsg);
            throw error;
        } finally {
            set({ isSendingMsg: false });
        }
    },


            finalizeMessageSend: async (conversationId: string, messageId: string, finalAttachments: any[], originalMsg: Message) => {
                try {
                    // Revoke any temporary blob URLs created for optimistic preview
                    finalAttachments.forEach((att: any) => {
                        if (att.url?.startsWith?.('blob:')) URL.revokeObjectURL(att.url);
                    });

                    // Extract just clean data objects for the backend
                    const backendAttachments = finalAttachments.map((att: any) => ({
                        url: att.url,
                        fileName: att.fileName,
                        fileSize: att.fileSize,
                        mimeType: att.mimeType,
                        width: att.width,
                        height: att.height,
                        type: att.type,
                        storageProvider: att.storageProvider
                    }));

                    const { data } = await apiClient.post("/messages", {
                        conversationId,
                        content: originalMsg.content || '',
                        attachments: backendAttachments,
                        replyTo: originalMsg.replyTo ? (typeof originalMsg.replyTo === 'object' ? (originalMsg.replyTo as any)._id : originalMsg.replyTo) : null,
                        isForwarded: originalMsg.isForwarded || false,
                        isEncrypted: originalMsg.isEncrypted || false,
                        initializationVector: originalMsg.initializationVector || null,
                        encryptionKeyId: originalMsg.encryptionKeyId || null,
                        type: originalMsg.type || 'text',
                        doodleUrl: originalMsg.doodleUrl || null,
                        canvasWidth: originalMsg.canvasWidth || null,
                        canvasHeight: originalMsg.canvasHeight || null,
                        doodleScrollOffset: originalMsg.doodleScrollOffset || 0,
                        postId: originalMsg.postId || null,
                        courseId: originalMsg.courseId || null,
                        jobId: originalMsg.jobId || null,
                        gigId: originalMsg.gigId || null,
                        strokes: originalMsg.strokes || null
                    });

                    // For encrypted messages, preserve client-side decrypted content
                    // and only update server fields (_id, timestamps, status, etc.)
                    const serverUpdates: any = { ...data, status: 'sent' };
                    if (data.isEncrypted) {
                        delete serverUpdates.content;
                    }
                    updateMessageInChat(conversationId, messageId, serverUpdates);
                    get().updateChatLastMessage(conversationId, data);
                } catch (error: any) {
                    console.error("Failed to finalize send of message", error);
                    updateMessageInChat(conversationId, messageId, { status: 'error' });
                    toast.error(error.response?.data?.message || "Message failed to send. Please try again.");
                }
            },

            retryAttachmentUpload: async (messageId: string, attachmentIndex: number) => {
                const fileMap = pendingFileMap.get(messageId);
                if (!fileMap || !fileMap[attachmentIndex]) {
                    toast.error("File not found for retry.");
                    return;
                }

                const file = fileMap[attachmentIndex];
                const singleChat = get().singleChat;
                if (!singleChat) return;

                const conversationId = singleChat.chat._id;

                // Reset attachment state in cache to uploading
                const currentMsg = getMessageFromCache(conversationId, messageId);
                if (currentMsg) {
                    const newAttachments = [...(currentMsg.attachments || [])] as any[];
                    if (newAttachments[attachmentIndex]) {
                        newAttachments[attachmentIndex] = {
                            ...newAttachments[attachmentIndex],
                            isUploading: true,
                            failed: false,
                            progress: 0
                        };
                    }
                    updateMessageInChat(conversationId, messageId, { attachments: newAttachments });
                }

                try {
                    const { uploadChatAttachment, compressImageIfNeeded } = await import("@/lib/upload-utils");

                    let processedFile = file;
                    try {
                        processedFile = await compressImageIfNeeded(file);
                    } catch (compressErr: any) {
                        toast.error(compressErr.message || "Failed to compress image");
                        const msg = getMessageFromCache(conversationId, messageId);
                        if (msg) {
                            const newAtts = [...(msg.attachments || [])] as any[];
                            if (newAtts[attachmentIndex]) {
                                newAtts[attachmentIndex] = {
                                    ...newAtts[attachmentIndex],
                                    isUploading: false,
                                    failed: true,
                                    progress: 0,
                                    errorMsg: compressErr.message
                                };
                            }
                            updateMessageInChat(conversationId, messageId, { attachments: newAtts });
                        }
                        return;
                    }

                    const data = await uploadChatAttachment(processedFile, conversationId, undefined, (progress) => {
                        const msg = getMessageFromCache(conversationId, messageId);
                        if (msg) {
                            const newAtts = [...(msg.attachments || [])] as any[];
                            if (newAtts[attachmentIndex]) {
                                newAtts[attachmentIndex] = { ...newAtts[attachmentIndex], progress, isUploading: true };
                            }
                            updateMessageInChat(conversationId, messageId, { attachments: newAtts });
                        }
                    });

                    const attachmentData = {
                        url: data.url,
                        fileName: data.fileName || processedFile.name,
                        fileSize: data.fileSize || processedFile.size,
                        mimeType: data.mimeType || processedFile.type,
                        width: data.width,
                        height: data.height,
                        type: (processedFile.type.startsWith('image/') || /\.(jpg|jpeg|png|gif|webp|bmp|svg|avif|heic|heif|ico)$/i.test(processedFile.name)) ? 'image' : 'file',
                        storageProvider: data.storageProvider || 'cloudinary',
                        progress: 100,
                        isUploading: false,
                        failed: false
                    };

                    const updatedMsg = getMessageFromCache(conversationId, messageId);
                    if (updatedMsg) {
                        const newAtts = [...(updatedMsg.attachments || [])] as any[];
                        newAtts[attachmentIndex] = attachmentData;
                        updateMessageInChat(conversationId, messageId, { attachments: newAtts });

                        // Remove from pending file map
                        delete fileMap[attachmentIndex];
                        if (Object.keys(fileMap).length === 0) {
                            pendingFileMap.delete(messageId);
                        }

                        // Check if all attachments are now successfully uploaded
                        const allDone = newAtts.every((att: any) => !att.isUploading && !att.failed);
                        if (allDone) {
                            await get().finalizeMessageSend(conversationId, messageId, newAtts, updatedMsg);
                        }
                    }
                } catch (err: any) {
                    console.error("Retry failed:", err);
                    toast.error("Retry failed: " + (err.response?.data?.message || err.message));
                    const msg = getMessageFromCache(conversationId, messageId);
                    if (msg) {
                        const newAtts = [...(msg.attachments || [])] as any[];
                        if (newAtts[attachmentIndex]) {
                            newAtts[attachmentIndex] = {
                                ...newAtts[attachmentIndex],
                                isUploading: false,
                                failed: true,
                                progress: 0,
                                errorMsg: err.response?.data?.message || err.message
                            };
                        }
                        updateMessageInChat(conversationId, messageId, { attachments: newAtts });
                    }
                }
            },

            cancelAttachmentUpload: async (messageId: string, attachmentIndex: number) => {
                const fileMap = pendingFileMap.get(messageId);
                if (fileMap) {
                    delete fileMap[attachmentIndex];
                    if (Object.keys(fileMap).length === 0) {
                        pendingFileMap.delete(messageId);
                    }
                }

                const singleChat = get().singleChat;
                if (!singleChat) return;
                const conversationId = singleChat.chat._id;

                const currentMsg = getMessageFromCache(conversationId, messageId);
                if (currentMsg) {
                    const oldAttachments = currentMsg.attachments || [];
                    const newAttachments = oldAttachments.filter((_, idx) => idx !== attachmentIndex);

                    if (fileMap) {
                        const newFileMap: { [key: number]: File } = {};
                        let targetIdx = 0;
                        oldAttachments.forEach((_, idx) => {
                            if (idx !== attachmentIndex) {
                                if (fileMap[idx]) {
                                    newFileMap[targetIdx] = fileMap[idx];
                                }
                                targetIdx++;
                            }
                        });
                        pendingFileMap.set(messageId, newFileMap);
                    }

                    if (newAttachments.length === 0 && (!currentMsg.content || currentMsg.content.trim() === '')) {
                        removeMessageFromChat(conversationId, messageId);
                        return;
                    }

                    updateMessageInChat(conversationId, messageId, { attachments: newAttachments });

                    const allDone = newAttachments.every((att: any) => !att.isUploading && !att.failed);
                    if (allDone) {
                        await get().finalizeMessageSend(conversationId, messageId, newAttachments, currentMsg);
                    }
                }
            },


    addNewChat: (newChat) => {
        set((state) => {
            const existingIndex = state.chats.findIndex(c => c._id === newChat._id);
            let newChats = [...state.chats];

            if (existingIndex !== -1) {
                newChats[existingIndex] = { ...newChats[existingIndex], ...newChat };
            } else {
                newChats = [newChat, ...newChats];
            }

            const sorted = sortConversations(newChats);

            const newSingleChat = state.singleChat && state.singleChat.chat._id?.toString() === newChat._id?.toString()
                ? { ...state.singleChat, chat: { ...state.singleChat.chat, ...newChat } }
                : state.singleChat;

            return { chats: sorted, singleChat: newSingleChat };
        });
    },

    updateChatLastMessage: (chatId, lastMessage) => {
        set((state) => {
            const chat = state.chats.find(c => c._id === chatId);
            if (!chat) return state;
            const updatedChat = { 
                ...chat, 
                lastMessage, 
                lastMessageAt: lastMessage.createdAt || new Date().toISOString() 
            };
            const otherChats = state.chats.filter(c => c._id !== chatId);
            const sorted = sortConversations([updatedChat, ...otherChats]);
            return {
                chats: sorted
            };
        });
    },

    addNewMessage: async (chatId, message) => {
        const state = get();
        const openChatId = state.singleChat?.chat._id?.toString?.() ?? state.singleChat?.chat._id;

        if (openChatId === chatId) {
            set((state) => {
                const existingMessages = state.singleChat!.messages;
                const isDuplicate = existingMessages.some((m) => m._id === message._id);
                if (isDuplicate) return state;
                return {
                    singleChat: {
                        ...state.singleChat!,
                        messages: [...existingMessages, message],
                    },
                };
            });
        }

        const chatExists = state.chats.some(c => c._id?.toString() === chatId);
        if (chatExists) {
            // Do NOT overwrite a decrypted/plain-text lastMessage with an encrypted one.
            // This happens when the socket echoes back the sender's own encrypted message —
            // sendMessage() already stored plain text as lastMessage; we must not clobber it.
            const existingLastMsg = state.chats.find(c => c._id?.toString() === chatId)?.lastMessage;
            const wouldOverwriteWithCiphertext =
                message.isEncrypted &&
                existingLastMsg &&
                (existingLastMsg.isDecrypted === true || !existingLastMsg.isEncrypted);

            if (!wouldOverwriteWithCiphertext) {
                state.updateChatLastMessage(chatId, message);
            }
        } else {
            // New conversation (e.g. first message / accepted chat)
            // Fetch it and set unreadCount = 1 so badges show immediately
            try {
                const { data } = await apiClient.get<Conversation>(`/conversations/${chatId}`);
                if (data) {
                    // Mark as having 1 unread since this is a brand-new incoming message
                    const chatWithUnread = { ...data, unreadCount: 1, lastMessage: message };
                    set((state) => ({
                        chats: [chatWithUnread, ...state.chats.filter(c => c._id !== data._id)]
                    }));
                }
            } catch (err) {
                console.error("Failed to fetch new conversation for incoming message", err);
                state.fetchChats();
            }
        }
    },

    incrementUnread: (chatId: string, currentUserId: string) => {
        set((state) => ({
            chats: state.chats.map((c) => {
                if (c._id !== chatId) return c;
                let baseCount = c.unreadCount;
                if (baseCount === undefined) {
                    const me = c.participants?.find((p: any) =>
                        p.userId?._id?.toString() === currentUserId ||
                        p.userId?.toString() === currentUserId
                    );
                    baseCount = me?.unreadCount || 0;
                }
                return { ...c, unreadCount: (baseCount || 0) + 1 };
            })
        }));
    },

    markChatAsRead: async (chatId: string) => {
        if (!chatId || chatId === 'undefined' || chatId === 'null') return;

        // Prevent concurrent calls for the same chatId
        const { pendingReadReceipts } = get();
        if (pendingReadReceipts.has(chatId)) return;

        set((state) => {
            const nextPending = new Set(state.pendingReadReceipts);
            nextPending.add(chatId);
            return {
                pendingReadReceipts: nextPending,
                chats: state.chats.map((c) =>
                    c._id === chatId ? { ...c, unreadCount: 0 } : c
                )
            };
        });

        try {
            await apiClient.patch(`/conversations/${chatId}/read`, {});
        } catch (error) {
            console.error('Failed to mark chat as read', error);
        } finally {
            set((state) => {
                const nextPending = new Set(state.pendingReadReceipts);
                nextPending.delete(chatId);
                return { pendingReadReceipts: nextPending };
            });
        }
    },

    markAllChatsAsRead: async () => {
        const state = get();
        
        const newChats = state.chats.map((c) => {
            const newC = { ...c, unreadCount: 0 };
            if (newC.participants) {
                newC.participants = newC.participants.map((p: any) => ({ ...p, unreadCount: 0 }));
            }
            return newC;
        });

        // Always update state and call the API to prevent race conditions 
        // where chats might be empty when this is called
        set({ chats: newChats, globalMarkReadAt: Date.now() });
        try {
            await apiClient.patch('/conversations/read/all', {});
        } catch (err) {
            console.error("Failed to mark all chats as read:", err);
        }
    },

    markMessagesAsReadGlobally: (chatId, userId, readAt) => {
        set((state) => {
            const newSingleChat = state.singleChat && state.singleChat.chat._id?.toString() === chatId
                ? {
                    ...state.singleChat,
                    messages: state.singleChat.messages.map((m) => {
                        const mSenderId = typeof m.senderId === 'string' ? m.senderId : m.senderId?._id;
                        const alreadyRead = m.readBy?.some(r => (typeof r.userId === 'string' ? r.userId : r.userId._id) === userId);
                        if (alreadyRead || mSenderId === userId) return m;
                        return {
                            ...m,
                            readBy: [...(m.readBy || []), { userId, readAt }]
                        };
                    })
                }
                : state.singleChat;
            return { singleChat: newSingleChat };
        });
    },

    searchUsers: async (query: string) => {
        if (!query.trim()) {
            set({ users: [] });
            return [];
        }
        set({ isUsersLoading: true });
        try {
            const { data } = await apiClient.get<User[]>(`/users/search?q=${query}`);
            set({ users: data });
            return data;
        } catch (error: any) {
            console.error("Failed to search users", error);
            set({ users: [] });
            return [];
        } finally {
            set({ isUsersLoading: false });
        }
    },

    searchHashtags: async (query: string) => {
        const normalized = query.startsWith('#') ? query.slice(1) : query;
        if (!normalized.trim()) {
            set({ hashtags: [] });
            return [];
        }
        set({ isHashtagsLoading: true });
        try {
            const { data } = await apiClient.get<Hashtag[]>(`/posts/hashtags?q=${normalized}`);
            set({ hashtags: data });
            return data;
        } catch (error: any) {
            console.error("Failed to search hashtags", error);
            set({ hashtags: [] });
            return [];
        } finally {
            set({ isHashtagsLoading: false });
        }
    },

    searchPostsByHashtag: async (query: string) => {
        const normalized = query.startsWith('#') ? query.slice(1) : query;
        if (!normalized.trim()) {
            set({ hashtagPosts: [] });
            return [];
        }
        set({ isHashtagPostsLoading: true });
        try {
            const { data } = await apiClient.get<any[]>(`/posts/search-by-hashtag?q=${normalized}`);
            set({ hashtagPosts: data });
            return data;
        } catch (error: any) {
            console.error("Failed to search posts by hashtag", error);
            set({ hashtagPosts: [] });
            return [];
        } finally {
            set({ isHashtagPostsLoading: false });
        }
    },

    createGroupChat: async (name: string, participantIds: string[]) => {
        set({ isCreatingChat: true });
        try {
            const { data } = await apiClient.post("/conversations", {
                type: "group",
                name,
                participantIds,
                moduleScope: 'freelance',
            });
            get().addNewChat(data);
            return data;
        } catch (error: any) {
            console.error("Failed to create group chat", error);
            toast.error("Failed to create group. Please try again.");
            return null;
        } finally {
            set({ isCreatingChat: false });
        }
    },

    fetchContactList: async () => {
        return get().fetchAllUsers();
    },

    addParticipants: async (conversationId: string, userIds: string[]) => {
        set({ isAddingParticipants: true });
        try {
            const { data } = await apiClient.patch<Conversation>(
                `/conversations/${conversationId}/participants`,
                { userIds }
            );
            if (get().singleChat?.chat._id === conversationId) {
                set((state) => ({
                    singleChat: state.singleChat
                        ? { ...state.singleChat, chat: data }
                        : null,
                }));
            }
            return data;
        } catch (error: any) {
            console.error("Failed to add participants", error);
            toast.error("Failed to add participants. Please try again.");
            return null;
        } finally {
            set({ isAddingParticipants: false });
        }
    },

    removeParticipant: async (conversationId: string, userId: string) => {
        try {
            const { data } = await apiClient.delete<Conversation>(
                `/conversations/${conversationId}/participants/${userId}`
            );
            if (get().singleChat?.chat._id === conversationId) {
                set((state) => ({
                    singleChat: state.singleChat
                        ? { ...state.singleChat, chat: data }
                        : null,
                }));
            }
            toast.success("Participant removed");
            return data;
        } catch (error: any) {
            console.error("Failed to remove participant", error);
            toast.error("Failed to remove participant. Please try again.");
            return null;
        }
    },

    starMessages: async (messageIds: string[]) => {
        try {
            await apiClient.patch("/messages/bulk/star", { messageIds });
            set((state) => {
                if (!state.singleChat) return state;
                return {
                    singleChat: {
                        ...state.singleChat,
                        messages: state.singleChat.messages.map(m =>
                            messageIds.includes(m._id) ? { ...m, isStarred: true } : m
                        )
                    }
                };
            });
            toast.success("Messages starred");
        } catch (error) {
            console.error("Failed to star messages", error);
            toast.error("Failed to star messages");
        }
    },

    unstarMessages: async (messageIds: string[]) => {
        try {
            await apiClient.patch("/messages/bulk/unstar", { messageIds });
            set((state) => {
                if (!state.singleChat) return state;
                return {
                    singleChat: {
                        ...state.singleChat,
                        messages: state.singleChat.messages.map(m =>
                            messageIds.includes(m._id) ? { ...m, isStarred: false } : m
                        )
                    }
                };
            });
            toast.success("Stars removed");
        } catch (error) {
            console.error("Failed to unstar messages", error);
            toast.error("Failed to unstar messages");
        }
    },

    deleteMessages: async (messageIds: string[]) => {
        try {
            await apiClient.post("/messages/bulk-delete", { messageIds });
            
            set((state) => {
                if (!state.singleChat) return state;
                const chatId = state.singleChat.chat._id;
                
                // Also update the paginated messages state immediately
                import("@/hooks/chat/useChatMessages").then(({ removeMessageFromChat }) => {
                    messageIds.forEach(id => removeMessageFromChat(chatId.toString(), id));
                });

                const newChats = state.chats.map(c => c._id === chatId ? {
                    ...c,
                    pinnedMessages: (c.pinnedMessages || []).filter((m: any) => !messageIds.includes(typeof m === 'object' ? (m._id || m.id) : m))
                } : c);

                return {
                    chats: newChats,
                    singleChat: {
                        ...state.singleChat,
                        messages: state.singleChat.messages.filter(m => !messageIds.includes(m._id)),
                        chat: {
                            ...state.singleChat.chat,
                            pinnedMessages: (state.singleChat.chat.pinnedMessages || []).filter((m: any) => !messageIds.includes(typeof m === 'object' ? (m._id || m.id) : m))
                        }
                    }
                };
            });
            toast.success("Messages deleted");
        } catch (error) {
            console.error("Failed to delete messages", error);
            toast.error("Failed to delete messages");
        }
    },

    clearChat: async (chatId: string) => {
        try {
            await apiClient.delete(`/messages/conversation/${chatId}/clear`);
            clearChatMessages(chatId);
            set((state) => {
                const newChats = state.chats.map(c => c._id === chatId ? { ...c, pinnedMessages: [] } : c);
                
                if (!state.singleChat || state.singleChat.chat._id?.toString() !== chatId?.toString()) {
                    return { chats: newChats };
                }
                return {
                    chats: newChats,
                    singleChat: {
                        ...state.singleChat,
                        messages: [],
                        chat: {
                            ...state.singleChat.chat,
                            pinnedMessages: []
                        }
                    }
                };
            });
            toast.success("Chat cleared");
        } catch (error) {
            console.error("Failed to clear chat", error);
            toast.error("Failed to clear chat");
        }
    },

    muteChat: async (chatId: string, duration: number) => {
        try {
            const { data } = await apiClient.patch<{ conversation: Conversation } | any>(`/conversations/${chatId}/mute`, { duration });
            if (!data) throw new Error("Conversation not found");
            const updatedConv = data.conversation || data;

            set((state) => {
                const preservePopulated = (oldChat: any, newChat: any) => {
                    if (!oldChat?.participants || !newChat?.participants) return newChat;
                    const mergedParticipants = newChat.participants.map((newP: any) => {
                        const oldP = oldChat.participants.find((p: any) => 
                            (p.userId?._id?.toString() || p.userId?.toString()) === (newP.userId?._id?.toString() || newP.userId?.toString())
                        );
                        if (oldP && typeof oldP.userId === 'object') {
                            return { ...newP, userId: oldP.userId };
                        }
                        return newP;
                    });
                    return { ...newChat, participants: mergedParticipants };
                };

                const newChats = state.chats.map(c => c._id === chatId ? { ...c, ...preservePopulated(c, updatedConv) } : c);
                const newSingleChat = state.singleChat && state.singleChat.chat._id?.toString() === chatId?.toString()
                    ? { ...state.singleChat, chat: { ...state.singleChat.chat, ...preservePopulated(state.singleChat.chat, updatedConv) } }
                    : state.singleChat;
                return { chats: newChats, singleChat: newSingleChat };
            });

            toast.success("Chat notifications muted");
        } catch (error) {
            console.error("Failed to mute chat", error);
            toast.error("Failed to mute chat");
        }
    },
    unmuteChat: async (chatId: string) => {
        try {
            const { data } = await apiClient.patch<{ conversation: Conversation } | any>(`/conversations/${chatId}/unmute`, {});
            if (!data) throw new Error("Conversation not found");
            const updatedConv = data.conversation || data;

            set((state) => {
                const preservePopulated = (oldChat: any, newChat: any) => {
                    if (!oldChat?.participants || !newChat?.participants) return newChat;
                    const mergedParticipants = newChat.participants.map((newP: any) => {
                        const oldP = oldChat.participants.find((p: any) => 
                            (p.userId?._id?.toString() || p.userId?.toString()) === (newP.userId?._id?.toString() || newP.userId?.toString())
                        );
                        if (oldP && typeof oldP.userId === 'object') {
                            return { ...newP, userId: oldP.userId };
                        }
                        return newP;
                    });
                    return { ...newChat, participants: mergedParticipants };
                };

                const newChats = state.chats.map(c => c._id === chatId ? { ...c, ...preservePopulated(c, updatedConv) } : c);
                const newSingleChat = state.singleChat && state.singleChat.chat._id?.toString() === chatId?.toString()
                    ? { ...state.singleChat, chat: { ...state.singleChat.chat, ...preservePopulated(state.singleChat.chat, updatedConv) } }
                    : state.singleChat;
                return { chats: newChats, singleChat: newSingleChat };
            });

            toast.success("Chat notifications unmuted");
        } catch (error) {
            console.error("Failed to unmute chat", error);
            toast.error("Failed to unmute chat");
        }
    },

    updateDisappearingMessages: async (chatId: string, enabled: boolean, duration: number) => {
        set((state) => {
            const updateChatObj = (c: any) => ({
                ...c,
                settings: {
                    ...(c?.settings || {}),
                    disappearingMessages: { enabled, duration }
                }
            });
            const newChats = state.chats.map((c) => (c._id === chatId ? updateChatObj(c) : c));
            const newSingleChat = state.singleChat && state.singleChat.chat._id?.toString() === chatId?.toString()
                ? { ...state.singleChat, chat: updateChatObj(state.singleChat.chat) }
                : state.singleChat;
            return { chats: newChats, singleChat: newSingleChat };
        });

        try {
            const { data } = await apiClient.patch(`/conversations/${chatId}/disappearing`, { enabled, duration });
            if (data) {
                set((state) => {
                    const newChats = state.chats.map((c) => (c._id === chatId ? { ...c, ...data } : c));
                    const newSingleChat = state.singleChat && state.singleChat.chat._id?.toString() === chatId?.toString()
                        ? { ...state.singleChat, chat: { ...state.singleChat.chat, ...data } }
                        : state.singleChat;
                    return { chats: newChats, singleChat: newSingleChat };
                });
            }
            toast.success(`Disappearing messages set to ${enabled ? 'on' : 'off'}`);
        } catch (error) {
            console.error("Failed to update disappearing messages", error);
            toast.error("Failed to update setting");
        }
    },
    updateConversation: async (chatId: string, payload: { name?: string; avatar?: string; description?: string }) => {
        try {
            const { data } = await apiClient.patch<Conversation>(`/conversations/${chatId}`, payload);
            set((state) => {
                const newChats = state.chats.map((c) => (c._id === chatId ? { ...c, ...data } : c));
                const newSingleChat = state.singleChat && state.singleChat.chat._id?.toString() === chatId?.toString()
                    ? { ...state.singleChat, chat: { ...state.singleChat.chat, ...data } }
                    : state.singleChat;
                return { chats: newChats, singleChat: newSingleChat };
            });
            return data;
        } catch (error: any) {
            console.error("Failed to update conversation", error);
            toast.error(error.response?.data?.message || "Failed to update internal group. Please try again.");
            return null;
        }
    },
    joinGroup: async (chatId: string) => {
        try {
            const { data } = await apiClient.post<Conversation>(`/conversations/${chatId}/join`);
            get().addNewChat(data);
            if (get().singleChat?.chat._id === chatId) {
                set((state) => ({
                    singleChat: state.singleChat ? { ...state.singleChat, chat: data } : null,
                }));
            }
            toast.success("Joined group successfully");
            return data;
        } catch (error: any) {
            console.error("Failed to join group", error);
            toast.error(error.response?.data?.message || "Failed to join group.");
            return null;
        }
    },

    acceptInvite: async (chatId: string) => {
        try {
            const { data } = await apiClient.patch(`/conversations/${chatId}/accept`, {});
            set((state) => ({
                singleChat: state.singleChat?.chat._id === chatId
                    ? { ...state.singleChat, chat: data }
                    : state.singleChat,
                chats: state.chats.map((c) => c._id === chatId ? data : c)
            }));
            toast.success("Chat invitation accepted");
        } catch (error: any) {
            toast.error(error.response?.data?.message || "Failed to accept invite");
        }
    },

    rejectInvite: async (chatId: string) => {
        try {
            await apiClient.patch(`/conversations/${chatId}/reject`, {});
            set((state) => ({
                singleChat: state.singleChat?.chat._id === chatId ? null : state.singleChat,
                chats: state.chats.filter((c) => c._id !== chatId)
            }));
            toast.success("Chat invitation rejected");
        } catch (error: any) {
            toast.error(error.response?.data?.message || "Failed to reject invite");
        }
    },
    blockUser: async (userId: string) => {
        try {
            const { data } = await apiClient.post<any[]>(`/users/block/${userId}`);
            const formatted = Array.isArray(data) ? data.map((id: any) => (typeof id === 'object' ? id._id || id.id || id : id).toString()) : [];
            set({ blockedUsers: formatted });
            toast.success("User blocked");
        } catch (error: any) {
            toast.error(error.response?.data?.message || "Failed to block user");
        }
    },
    leaveGroup: async (chatId: string) => {
        try {
            await apiClient.patch(`/conversations/${chatId}/leave`, {});
            set((state) => ({
                singleChat: state.singleChat?.chat._id?.toString() === chatId?.toString() ? null : state.singleChat,
                chats: state.chats.filter((c) => c._id?.toString() !== chatId?.toString())
            }));
            toast.success("Left group successfully");
            return true;
        } catch (error: any) {
            console.error("Failed to leave group", error);
            toast.error(error.response?.data?.message || "Failed to leave group.");
            return false;
        }
    },
    deleteConversation: async (chatId: string) => {
        try {
            await apiClient.delete(`/conversations/${chatId}`);
            clearChatMessages(chatId);
            set((state) => ({
                singleChat: state.singleChat?.chat._id?.toString() === chatId?.toString() ? null : state.singleChat,
                chats: state.chats.filter((c) => c._id?.toString() !== chatId?.toString())
            }));
            toast.success("Chat deleted");
        } catch (error: any) {
            console.error("Failed to delete chat", error);
            toast.error(error.response?.data?.message || "Failed to delete chat");
        }
    },
    unblockUser: async (userId: string) => {
        try {
            const { data } = await apiClient.post<any[]>(`/users/unblock/${userId}`);
            const formatted = Array.isArray(data) ? data.map((id: any) => (typeof id === 'object' ? id._id || id.id || id : id).toString()) : [];
            set({ blockedUsers: formatted });
            toast.success("User unblocked");
        } catch (error: any) {
            toast.error(error.response?.data?.message || "Failed to unblock user");
        }
    },
    fetchBlockedUsers: async () => {
        try {
            const { data } = await apiClient.get<any[]>("/users/blocked");
            const formatted = Array.isArray(data) ? data.map((id: any) => (typeof id === 'object' ? id._id || id.id || id : id).toString()) : [];
            set({ blockedUsers: formatted });
        } catch (error) {
            console.error("Failed to fetch blocked users", error);
        }
    },
    reportEntity: async (payload) => {
        try {
            await apiClient.post("/reports", payload);
            toast.success("Report submitted successfully");
        } catch (error: any) {
            toast.error(error.response?.data?.message || "Failed to submit report");
        }
    },
    reactToMessage: async (conversationId: string, messageId: string, emoji: string, userId: string) => {
        try {
            // Optimistic update
            const msg = getMessageFromCache(conversationId, messageId) || get().singleChat?.messages.find(m => m._id?.toString() === messageId?.toString());
            if (msg) {
                const isDirect = get().singleChat?.chat?.type === 'direct';
                let reactions;
                if (isDirect) {
                    reactions = [{ userId, emoji }];
                } else {
                    reactions = (msg.reactions || []).filter(r => {
                        const rUid = typeof r.userId === 'string' ? r.userId : (r.userId?._id?.toString() || r.userId?.toString());
                        return rUid?.toString() !== userId.toString();
                    });
                    reactions.push({ userId, emoji });
                }
                get().updateMessageReaction(conversationId, messageId, reactions);
            }
            await apiClient.post(`/messages/${messageId}/reactions`, { emoji });
        } catch (error: any) {
            console.error("Failed to react to message", error);
        }
    },
    reactToMessageOptimistic: (conversationId: string, messageId: string, emoji: string, userId: string) => {
        const msg = getMessageFromCache(conversationId, messageId) || get().singleChat?.messages.find(m => m._id?.toString() === messageId?.toString());
        if (msg) {
            const isDirect = get().singleChat?.chat?.type === 'direct';
            let reactions;
            if (isDirect) {
                reactions = [{ userId, emoji }];
            } else {
                reactions = (msg.reactions || []).filter(r => {
                    const rUid = typeof r.userId === 'string' ? r.userId : (r.userId?._id?.toString() || r.userId?.toString());
                    return rUid?.toString() !== userId.toString();
                });
                reactions.push({ userId, emoji });
            }
            get().updateMessageReaction(conversationId, messageId, reactions);
        }
    },
    removeReaction: async (conversationId: string, messageId: string, emoji: string, userId: string) => {
        try {
            const msg = getMessageFromCache(conversationId, messageId) || get().singleChat?.messages.find(m => m._id?.toString() === messageId?.toString());
            if (msg) {
                const reactions = (msg.reactions || []).filter(r => {
                    const rUid = typeof r.userId === 'string' ? r.userId : (r.userId?._id?.toString() || r.userId?.toString());
                    return !(rUid?.toString() === userId.toString() && r.emoji === emoji);
                });
                get().updateMessageReaction(conversationId, messageId, reactions);
            }
            await apiClient.delete(`/messages/${messageId}/reactions`, { data: { emoji } });
        } catch (error: any) {
            console.error("Failed to remove reaction", error);
        }
    },
    deleteMessage: (messageId: string, mode: 'me' | 'everyone') => {
        // Emit socket event to backend - backend performs DB action + broadcasts
        // Import socket lazily or use reference?
        // Since useChat context doesn't HAVE the socket, we might need to emit from component
        // OR we can make a convention that the component calls socket.emit directly.
        // Actually, many actions here use apiClient. 
        // For deletion, let's use a standard pattern.
    },
    removeReactionOptimistic: (conversationId: string, messageId: string, emoji: string, userId: string) => {
        const msg = getMessageFromCache(conversationId, messageId) || get().singleChat?.messages.find(m => m._id?.toString() === messageId?.toString());
        if (msg) {
            const reactions = (msg.reactions || []).filter(r => {
                const rUid = typeof r.userId === 'string' ? r.userId : (r.userId?._id?.toString() || r.userId?.toString());
                return !(rUid?.toString() === userId.toString() && r.emoji === emoji);
            });
            get().updateMessageReaction(conversationId, messageId, reactions);
        }
    },
    updateMessageReaction: (conversationId: string, messageId: string, reactions: any[]) => {
        set((state) => {
            // Sync with paginated list regardless of active chat
            updateMessageInChat(conversationId, messageId, { reactions });

            if (!state.singleChat || state.singleChat.chat._id?.toString() !== conversationId?.toString()) {
                return state;
            }

            const updatedMessages = state.singleChat.messages.map(msg => {
                if (msg._id?.toString() === messageId?.toString()) {
                    return { ...msg, reactions };
                }
                return msg;
            });
            return { singleChat: { ...state.singleChat, messages: updatedMessages } };
        });
    },

    pinMessage: async (conversationId: string, messageId: string) => {
        try {
            const { data } = await apiClient.post(`/conversations/${conversationId}/pin/${messageId}`);
            set((state) => {
                const updatedChats = state.chats.map((c) => (c._id === conversationId ? data : c));
                const newSingleChat = state.singleChat && state.singleChat.chat._id?.toString() === conversationId?.toString()
                    ? { ...state.singleChat, chat: data }
                    : state.singleChat;
                return { chats: updatedChats, singleChat: newSingleChat };
            });
            toast.success("Message pinned");
        } catch (error: any) {
            console.error("Failed to pin message", error);
            toast.error("Failed to pin message");
        }
    },

    unpinMessage: async (conversationId: string, messageId: string) => {
        try {
            const { data } = await apiClient.delete(`/conversations/${conversationId}/pin/${messageId}`);
            set((state) => {
                const updatedChats = state.chats.map((c) => (c._id === conversationId ? data : c));
                const newSingleChat = state.singleChat && state.singleChat.chat._id?.toString() === conversationId?.toString()
                    ? { ...state.singleChat, chat: data }
                    : state.singleChat;
                return { chats: updatedChats, singleChat: newSingleChat };
            });
            toast.success("Message unpinned");
        } catch (error: any) {
            console.error("Failed to unpin message", error);
            toast.error("Failed to unpin message");
        }
    },

    updatePinnedMessages: (conversationId: string, pinnedMessages: (string | Message)[]) => {
        set((state) => {
            if (state.singleChat && state.singleChat.chat._id?.toString() === conversationId?.toString()) {
                return {
                    singleChat: {
                        ...state.singleChat,
                        chat: { ...state.singleChat.chat, pinnedMessages }
                    }
                };
            }
            return state;
        });
    },

    updatePinnedMessage: (conversationId: string, messageId: string | null) => {
        set((state) => {
            const chat = state.singleChat?.chat;
            if (!chat || chat._id !== conversationId) return state;

            let newPinnedMessages = [...(chat.pinnedMessages || [])];
            if (messageId === null) {
                newPinnedMessages = [];
            } else {
                const idStr = messageId;
                if (!newPinnedMessages.some(m => (typeof m === 'string' ? m : m._id) === idStr)) {
                    newPinnedMessages.push(idStr);
                }
            }

            return {
                singleChat: {
                    ...state.singleChat!,
                    chat: { ...chat, pinnedMessages: newPinnedMessages }
                }
            };
        });
    }
}),
{
    name: 'chat-storage',
    partialize: (state) => ({
        chats: state.chats,
        _lastChatsFetch: state._lastChatsFetch,
    }),
})
);
