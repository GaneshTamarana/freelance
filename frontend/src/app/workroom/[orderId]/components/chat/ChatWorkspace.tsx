"use client";

import React, { useState, useEffect, useRef } from "react";
import { Send, Plus, Smile, FileText, Image, Paperclip, X, Loader2 } from "lucide-react";
import MessageBubble from "./MessageBubble";
import { useWorkroomStore } from "../../store/workroomStore";
import { useChatScroll } from "../../hooks/useChatScroll";
import { freelanceApi } from "@/lib/freelance-api";
import { useRouter, useParams } from "next/navigation";
import { useChatMessages } from "@/hooks/chat/useChatMessages";
import { useSession } from "next-auth/react";
import { uploadFile } from "@/lib/upload-utils";
import { EmojiSelector } from "@/components/ui/EmojiSelector";
import apiClient from "@/lib/api-client";
import { toast } from "sonner";

export default function ChatWorkspace() {
    const params = useParams();
    const routeOrderId = (params?.orderId as string) || "";
    const { order, messages: storeMessages, activeMilestoneId } = useWorkroomStore();
    const { data: session } = useSession();
    const currentUserIdStr = ((session?.user as any)?.id || (session?.user as any)?._id || (session?.user as any)?.userId || '').toString();
    const rawClientId = (order as any)?.clientId;
    const rawFreelancerId = (order as any)?.freelancerId;
    const orderClientIdStr = (typeof rawClientId === 'object' ? (rawClientId?._id || rawClientId?.id) : rawClientId || '').toString();
    const orderFreelancerIdStr = (typeof rawFreelancerId === 'object' ? (rawFreelancerId?._id || rawFreelancerId?.id) : rawFreelancerId || '').toString();

    const isClientUser = currentUserIdStr && orderClientIdStr ? currentUserIdStr === orderClientIdStr : !!(order as any)?.isClient;
    const router = useRouter();
    const [conversationId, setConversationId] = useState<string | null>(null);
    const { messages: chatMessages, isLoading: messagesLoading, appendMessage } = useChatMessages(conversationId);

    const [inputValue, setInputValue] = useState("");
    const [isSending, setIsSending] = useState(false);

    // Popup menus and file attachments state
    const [showPlusMenu, setShowPlusMenu] = useState(false);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [pendingAttachments, setPendingAttachments] = useState<Array<{ name: string; url: string; size: string; type: string }>>([]);

    const fileInputRef = useRef<HTMLInputElement>(null);
    const imageInputRef = useRef<HTMLInputElement>(null);
    const emojiTriggerRef = useRef<HTMLButtonElement>(null);
    const menuRef = useRef<HTMLDivElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    // Close popups on click outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setShowPlusMenu(false);
                setShowEmojiPicker(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const cleanStr = (s?: string) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

    // Convert shared chat messages to workroom format with strict deduplication
    const displayMessages = React.useMemo(() => {
        const seenIds = new Set<string>();
        const seenFingerprints = new Set<string>();
        const deduplicatedRaw: typeof chatMessages = [];

        for (const msg of chatMessages) {
            const id = msg._id?.toString() || (msg as any).id?.toString();
            if (id) {
                if (seenIds.has(id)) continue;
                seenIds.add(id);
            }

            // Fingerprint check: senderId + content + 5-second timestamp window
            const sender = msg.senderId && typeof msg.senderId === 'object' ? msg.senderId : null;
            const senderIdStr = (typeof msg.senderId === 'string' ? msg.senderId : (sender as any)?._id || (sender as any)?.id || '').toString();
            const content = (msg.content || (msg as any).text || '').trim();
            const ts = new Date(msg.createdAt || Date.now()).getTime();
            const timeSlot = Math.floor(ts / 5000); // 5s bucket
            const fingerprint = `${senderIdStr}__${content}__${timeSlot}`;

            if (content && seenFingerprints.has(fingerprint)) continue;
            if (content) seenFingerprints.add(fingerprint);

            deduplicatedRaw.push(msg);
        }

        return deduplicatedRaw.map(msg => {
            const sender = msg.senderId && typeof msg.senderId === 'object' ? msg.senderId : null;
            const senderIdStr = (typeof msg.senderId === 'string' ? msg.senderId : (sender as any)?._id || (sender as any)?.id || '').toString();
            let rawAttachments = msg.attachments || (msg as any).files || (msg as any).media || [];

            const textContent = msg.content || (msg as any).text || '';
            const cleanMsgText = cleanStr(textContent);

            // Fallback: only recover attachment objects if the message is an explicit auto-generated attachment notification
            const isAttachmentNotification =
                textContent.startsWith('Sent attachment:') ||
                textContent.startsWith('Shared file:');

            if (rawAttachments.length === 0 && isAttachmentNotification && cleanMsgText.length > 5) {
                if (storeMessages && storeMessages.length > 0) {
                    const matchingStoreMsg = storeMessages.find((sm: any) => {
                        if (!sm.attachments || sm.attachments.length === 0) return false;
                        const cleanSmText = cleanStr(sm.text || sm.content);
                        return cleanSmText && cleanSmText === cleanMsgText;
                    });
                    if (matchingStoreMsg) {
                        rawAttachments = matchingStoreMsg.attachments;
                    }
                }

                if (rawAttachments.length === 0 && order) {
                    const allOrderFiles = [...((order as any).deliveryFiles || []), ...((order as any).sharedFiles || [])];
                    const fileMatch = allOrderFiles.find((f: any) => {
                        const cleanFName = cleanStr(f.name);
                        return cleanFName && cleanFName.length > 3 && cleanMsgText.endsWith(cleanFName);
                    });
                    if (fileMatch) {
                        rawAttachments = [{
                            name: fileMatch.name,
                            url: fileMatch.url,
                            size: fileMatch.size || 'Attachment',
                            type: fileMatch.type || (/\.(jpg|jpeg|png|gif|webp|bmp|svg|avif)$/i.test(fileMatch.name || '') ? 'image/png' : 'file')
                        }];
                    }
                }
            }

            const isClientSender = senderIdStr && orderClientIdStr ? senderIdStr === orderClientIdStr : false;
            const isCurrentUser = !!(senderIdStr && currentUserIdStr && senderIdStr === currentUserIdStr);

            return {
                id: msg._id,
                text: msg.content || (msg as any).text || "",
                senderId: senderIdStr,
                senderName: sender ? `${(sender as any).firstName || ''} ${(sender as any).lastName || ''}`.trim() : 'User',
                avatar: (sender as any)?.avatar,
                timestamp: msg.createdAt || new Date().toISOString(),
                role: (msg as any).role || (isClientSender ? 'client' : 'freelancer'),
                isCurrentUser,
                attachments: rawAttachments.map((att: any, i: number) => {
                    const url = att.url || att.secure_url || att.fileUrl || att.path || '';
                    const name = att.name || att.fileName || att.originalName || url.split('/').pop() || 'File';
                    const type = att.type || att.mimeType || att.fileType || (url.includes('/image/upload/') ? 'image/png' : (/\.(jpg|jpeg|png|gif|webp|bmp|svg|avif)$/i.test(name) ? 'image/png' : 'file'));
                    return {
                        id: att.id || `att-${i}`,
                        name,
                        url,
                        size: att.size || (att.fileSize ? `${(att.fileSize / 1024).toFixed(1)} KB` : 'Attachment'),
                        type
                    };
                }),
                milestoneId: (msg as any).milestoneId
            };
        });
    }, [chatMessages, storeMessages, order, orderClientIdStr, currentUserIdStr]);

    const scrollRef = useChatScroll([displayMessages]);

    useEffect(() => {
        if (!displayMessages || displayMessages.length === 0) return;
        const currentMsgs = useWorkroomStore.getState().messages || [];
        
        const hasLengthDiff = currentMsgs.length !== displayMessages.length;
        const currentLastId = currentMsgs[currentMsgs.length - 1]?.id;
        const newLastId = displayMessages[displayMessages.length - 1]?.id;
        const currentAttCount = currentMsgs.reduce((acc: number, m: any) => acc + (m.attachments?.length || 0), 0);
        const newAttCount = displayMessages.reduce((acc: number, m: any) => acc + (m.attachments?.length || 0), 0);

        if (hasLengthDiff || currentLastId !== newLastId || currentAttCount !== newAttCount) {
            useWorkroomStore.getState().setMessages(displayMessages as any);
        }
    }, [displayMessages]);

    useEffect(() => {
        const initChat = async () => {
            const activeOrderId = routeOrderId || (order as any)?._id;
            if (!activeOrderId) return;

            try {
                const res = await apiClient.get<any>(`/conversations/order/${activeOrderId}`);
                if (res.data && res.data._id) {
                    setConversationId(res.data._id);
                    return; // ✓ found exact dedicated workroom conversation
                }
            } catch (err) {
                console.warn("[ChatWorkspace] Could not look up WORKROOM_CHAT by orderId", err);
            }
        };
        initChat();
    }, [routeOrderId, (order as any)?._id]);

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;
        const fileList = Array.from(files);

        setShowPlusMenu(false);
        setIsUploading(true);
        try {
            toast.info(`Uploading ${fileList.length} file(s)...`);
            const uploadedAttachments = await Promise.all(
                fileList.map(async (file) => {
                    let fileUrl = "";
                    try {
                        const uploaded = await uploadFile(file, { folder: "chat-attachments" });
                        fileUrl = uploaded.secure_url || uploaded.url;
                    } catch {
                        const res = await freelanceApi.uploadDeliveryFile(file);
                        fileUrl = res.url;
                    }
                    return {
                        name: file.name,
                        url: fileUrl,
                        size: `${(file.size / 1024 / 1024).toFixed(2)} MB`,
                        type: file.type || "file"
                    };
                })
            );

            setPendingAttachments(prev => [...prev, ...uploadedAttachments]);
            toast.success(`Attached ${uploadedAttachments.length} file(s)`);
        } catch (err: any) {
            console.error("Failed to upload attachment:", err);
            toast.error(err?.message || "Failed to attach file");
        } finally {
            setIsUploading(false);
            if (e.target) e.target.value = "";
        }
    };

    const handleSend = async () => {
        const text = inputValue.trim();
        if ((!text && pendingAttachments.length === 0) || !order?._id || !conversationId || isSending) return;

        setInputValue("");
        const attachmentsToSend = [...pendingAttachments];
        setPendingAttachments([]);
        setIsSending(true);

        // Keep textarea focused immediately
        textareaRef.current?.focus();

        const role = isClientUser ? 'client' : 'freelancer';

        const optimisticMsg: any = {
            _id: `optimistic-${Date.now()}`,
            content: text,
            senderId: currentUserIdStr,
            createdAt: new Date().toISOString(),
            conversationId,
            milestoneId: activeMilestoneId || undefined,
            role,
            attachments: attachmentsToSend.map((att, idx) => ({
                id: `att-${Date.now()}-${idx}`,
                name: att.name,
                url: att.url,
                size: att.size,
                type: att.type || (att.url.includes('/image/upload/') ? 'image/png' : 'file')
            }))
        };
        appendMessage(optimisticMsg);

        try {
            // Map attachments strictly for backend MessageAttachmentDto validation:
            // Allowed: type ('image'|'file'), storageProvider ('cloudinary'|'firebase'), url, fileName
            // Forbidden: name, size
            const apiAttachments = attachmentsToSend.map(att => {
                const isImg = /\.(jpg|jpeg|png|gif|webp|bmp|svg|avif)$/i.test(att.name || (att as any).fileName || '') || (att.type && att.type.includes('image'));
                return {
                    type: (isImg ? 'image' : 'file') as 'image' | 'file',
                    storageProvider: 'cloudinary' as const,
                    url: att.url,
                    fileName: att.name || (att as any).fileName || 'file'
                };
            });

            if (conversationId) {
                await apiClient.post("/messages", {
                    conversationId,
                    content: text,
                    type: apiAttachments.length > 0 ? 'file' : 'text',
                    attachments: apiAttachments.length > 0 ? apiAttachments : undefined,
                    milestoneId: activeMilestoneId || undefined
                });
            } else if (order?._id) {
                await freelanceApi.sendMessage(order._id, {
                    text: text,
                    role,
                    milestoneId: activeMilestoneId || undefined,
                    attachments: apiAttachments.length > 0 ? apiAttachments : undefined
                } as any);
            }
        } catch (err) {
            console.error("Failed to send message:", err);
        } finally {
            setIsSending(false);
        }
    };

    const counterpartName = order ? (order.isClient ? order.freelancerName : order.clientName) : "Counterpart";

    return (
        <div className="flex flex-col h-full bg-slate-50/20 dark:bg-zinc-900/40 relative overflow-hidden font-plus-jakarta">
            {/* Hidden File Inputs */}
            <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                multiple
                className="hidden"
            />
            <input
                type="file"
                ref={imageInputRef}
                accept="image/*"
                onChange={handleFileChange}
                multiple
                className="hidden"
            />

            {/* Active Milestone Filter Alert (if filtering) */}
            {activeMilestoneId && (
                <div className="h-9 px-5 border-b border-indigo-100 dark:border-indigo-900/40 bg-indigo-50/60 dark:bg-indigo-950/40 flex items-center justify-between shrink-0 select-none">
                    <div className="flex items-center gap-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" />
                        <span>Showing messages linked to selected milestone</span>
                    </div>
                </div>
            )}

            {/* Messages Area */}
            <div
                ref={scrollRef}
                className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 flex flex-col space-y-4 custom-scrollbar bg-gradient-to-b from-slate-50/40 via-white to-slate-50/20 dark:from-zinc-900/40 dark:via-zinc-900 dark:to-zinc-900"
                data-lenis-prevent
            >
                {messagesLoading ? (
                    <div className="flex flex-col items-center justify-center h-full opacity-40">
                        <div className="w-6 h-6 border-2 border-indigo-600/20 border-t-indigo-600 rounded-full animate-spin mb-2.5" />
                        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Syncing messages...</span>
                    </div>
                ) : displayMessages.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center p-6 text-center my-auto">
                        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center shadow-lg shadow-indigo-500/20 mb-3.5">
                            <Send size={22} className="translate-x-0.5" />
                        </div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-zinc-100 mb-1">
                            Direct Collaboration Workroom
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-zinc-400 max-w-sm leading-relaxed mb-4">
                            Send messages, share reference files, and request adjustments. All discussions are securely archived with your project escrow.
                        </p>
                        <div className="flex items-center gap-2 flex-wrap justify-center">
                            {[
                                "👋 Hello! Ready to collaborate",
                                "📎 Sharing initial reference files",
                                "⚡ Let's confirm delivery timeline"
                            ].map((prompt, i) => (
                                <button
                                    key={i}
                                    onClick={() => setInputValue(prompt)}
                                    className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-indigo-50 dark:bg-zinc-800 dark:hover:bg-indigo-950/50 text-slate-700 hover:text-indigo-600 dark:text-zinc-300 dark:hover:text-indigo-400 border border-slate-200/60 dark:border-zinc-700 text-xs font-semibold transition-all cursor-pointer"
                                >
                                    {prompt}
                                </button>
                            ))}
                        </div>
                    </div>
                ) : (() => {
                    const filtered = displayMessages.filter(msg => !activeMilestoneId || msg.milestoneId === activeMilestoneId);
                    
                    // Collect all image attachments across all chat messages for gallery navigation
                    const allChatImages: { url: string; name: string }[] = [];
                    filtered.forEach((m: any) => {
                        (m.attachments || []).forEach((att: any) => {
                            const url = att.url || '';
                            const name = att.name || att.fileName || 'image';
                            const isImg = att.type?.includes('image') || url.includes('/image/upload/') || /\.(jpg|jpeg|png|gif|webp|bmp|svg|avif)($|\?)/i.test(name) || /\.(jpg|jpeg|png|gif|webp|bmp|svg|avif)($|\?)/i.test(url);
                            if (isImg && url) {
                                allChatImages.push({ url, name });
                            }
                        });
                    });

                    return filtered.map((msg, idx) => {
                        const isSelf = msg.isCurrentUser;
                        const showDateDivider = idx === 0 || (() => {
                            const prevDate = new Date(filtered[idx - 1].timestamp).toDateString();
                            const currDate = new Date(msg.timestamp).toDateString();
                            return prevDate !== currDate;
                        })();

                        const dateDividerText = showDateDivider ? (() => {
                            const msgDate = new Date(msg.timestamp);
                            const today = new Date();
                            if (msgDate.toDateString() === today.toDateString()) return "Today";
                            const yesterday = new Date();
                            yesterday.setDate(yesterday.getDate() - 1);
                            if (msgDate.toDateString() === yesterday.toDateString()) return "Yesterday";
                            return msgDate.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
                        })() : null;

                        return (
                            <React.Fragment key={msg.id}>
                                {showDateDivider && (
                                    <div className="flex items-center justify-center my-3 shrink-0 gap-3">
                                        <div className="h-px bg-slate-200/80 dark:bg-zinc-800 flex-1" />
                                        <span className="bg-slate-100/80 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400 text-[11px] font-semibold px-3 py-0.5 rounded-full select-none border border-slate-200/60 dark:border-zinc-700">
                                            {dateDividerText}
                                        </span>
                                        <div className="h-px bg-slate-200/80 dark:bg-zinc-800 flex-1" />
                                    </div>
                                )}
                                <MessageBubble
                                    message={msg as any}
                                    isSelf={isSelf}
                                    avatar={msg.avatar || (isSelf
                                        ? (isClientUser ? order?.clientAvatar : order?.freelancerAvatar)
                                        : (isClientUser ? order?.freelancerAvatar : order?.clientAvatar)) || ""
                                    }
                                    allImages={allChatImages}
                                />
                            </React.Fragment>
                        );
                    });
                })()
                }
            </div>

            {/* Input & Action Composer */}
            <div className="p-3 sm:p-4 bg-white dark:bg-zinc-900 border-t border-slate-100 dark:border-zinc-800 shrink-0">
                <div className="rounded-2xl border border-slate-200 dark:border-zinc-750 bg-slate-50/70 dark:bg-zinc-800/40 p-2.5 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/15 focus-within:bg-white dark:focus-within:bg-zinc-800/80 transition-all shadow-2xs">

                    {/* Text Input Area */}
                    <textarea
                        ref={textareaRef}
                        rows={1}
                        placeholder={isUploading ? "Uploading file(s)..." : "Write your message or instructions... (Shift+Enter for new line)"}
                        value={inputValue}
                        onChange={(e) => {
                            setInputValue(e.target.value);
                            e.target.style.height = 'auto';
                            e.target.style.height = `${e.target.scrollHeight}px`;
                        }}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                handleSend();
                                // Reset height after sending
                                e.currentTarget.style.height = 'auto';
                            }
                        }}
                        className="w-full bg-transparent border-none outline-none resize-none text-slate-900 dark:text-zinc-100 text-sm font-medium placeholder:text-slate-400 dark:placeholder:text-zinc-500 px-1 py-1 max-h-64 break-words custom-scrollbar overflow-y-auto"
                        disabled={isSending || isUploading}
                    />

                    {/* Pending Attachments List */}
                    {pendingAttachments.length > 0 && (
                        <div className="pt-2 pb-1 flex items-center gap-2 flex-wrap">
                            {pendingAttachments.map((att, idx) => (
                                <div key={idx} className="flex items-center gap-1.5 bg-white dark:bg-zinc-700 border border-indigo-200 dark:border-indigo-800 px-2.5 py-1 rounded-xl text-xs font-bold text-indigo-950 dark:text-indigo-200 shadow-2xs">
                                    <Paperclip size={12} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
                                    <span className="truncate max-w-[140px]">{att.name}</span>
                                    <button
                                        onClick={() => setPendingAttachments(prev => prev.filter((_, i) => i !== idx))}
                                        className="w-4 h-4 rounded-full hover:bg-indigo-100 text-indigo-600 dark:text-indigo-400 flex items-center justify-center ml-1 transition-colors cursor-pointer"
                                    >
                                        <X size={10} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Bottom Toolbar & Send Button */}
                    <div className="flex items-center justify-between pt-2 border-t border-slate-200/50 dark:border-zinc-700/50 mt-1.5">
                        <div className="flex items-center gap-1">
                            <button
                                ref={emojiTriggerRef}
                                onClick={() => {
                                    setShowEmojiPicker(prev => !prev);
                                    setShowPlusMenu(false);
                                }}
                                className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${showEmojiPicker ? "text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60" : "text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-zinc-700"
                                    }`}
                                title="Add emoji"
                            >
                                <Smile size={17} />
                            </button>

                            <button
                                onClick={() => fileInputRef.current?.click()}
                                disabled={isUploading}
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-zinc-700 transition-colors cursor-pointer"
                                title="Attach Document"
                            >
                                <Paperclip size={17} />
                            </button>

                            <button
                                onClick={() => imageInputRef.current?.click()}
                                disabled={isUploading}
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-zinc-700 transition-colors cursor-pointer"
                                title="Attach Image"
                            >
                                <Image size={17} />
                            </button>
                        </div>

                        {/* Full Emoji Selector Modal */}
                        <EmojiSelector
                            isOpen={showEmojiPicker}
                            onClose={() => setShowEmojiPicker(false)}
                            triggerRef={emojiTriggerRef}
                            onEmojiClick={(emojiData) => {
                                setInputValue(prev => prev + emojiData.emoji);
                                setShowEmojiPicker(false);
                            }}
                        />

                        <div className="flex items-center gap-2">
                            <span className="hidden sm:inline text-[11px] font-semibold text-slate-400 dark:text-zinc-500 select-none">
                                Enter ↵ to send
                            </span>
                            <button
                                onClick={handleSend}
                                disabled={(!inputValue.trim() && pendingAttachments.length === 0) || isSending || isUploading}
                                className={`h-8.5 px-3.5 rounded-xl font-bold text-xs transition-all flex items-center gap-1.5 shrink-0 ${(inputValue.trim() || pendingAttachments.length > 0) && !isSending && !isUploading
                                        ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm shadow-indigo-600/20 active:scale-95 cursor-pointer'
                                        : 'bg-slate-200 dark:bg-zinc-700 text-slate-400 dark:text-zinc-500 cursor-not-allowed opacity-60'
                                    }`}
                            >
                                {isSending ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
                                <span>Send</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
