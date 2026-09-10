"use client";

import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { Send, Smile, Paperclip, Mic, X, FileText, Loader2, Plus, Pencil } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { uploadFile, uploadChatAttachment } from "@/lib/upload-utils";
import { cn } from "@/lib/utils";
import apiClient from "@/lib/api-client";
import { toast } from "sonner";
import { createPortal } from "react-dom";
import EmojiSelector from "@/components/Common/EmojiSelector";
import { EmojiClickData } from "emoji-picker-react";
import { useChat } from "@/hooks/chat/useChat";
import VoiceRecorder from "./VoiceRecorder";
import { useChatSocket } from "@/context/ChatSocketContext";

interface MessageInputProps {
    onSend: (content: string, attachments: any[], replyTo?: string) => void;
    onSendVoice?: (voiceMessage: any) => void;
    isWidget?: boolean;
    chatId?: string;
    replyingTo?: any;
    onCancelReply?: () => void;
    onDoodleClick?: () => void;
    disabled?: boolean;
}

interface PendingFile {
    id: string;
    file: File;
    previewUrl: string;
    status: 'uploading' | 'success' | 'error';
    progress: number;
    url?: any;
}

// Media Preview Overlay Component
const FullPreviewOverlay = ({
    activeFile,
    showFullPreview,
    chatId,
    message,
    setMessage,
    handleKeyDown,
    pendingFiles,
    setActiveFileId,
    activeFileId,
    removeFile,
    fileInputRef,
    handleSend,
    isUploading,
    setShowDiscardConfirm,
    showDiscardConfirm,
    handleDiscardAll,
    showEmojiPicker,
    setShowEmojiPicker,
    emojiTriggerRef,
    handleEmojiClick,
    textareaRef,
    captionTextareaRef,
    onRetry,
    disabled
}: {

    activeFile: PendingFile | undefined;
    showFullPreview: boolean;
    chatId: string | undefined;
    message: string;
    setMessage: (val: string) => void;
    handleKeyDown: (e: any) => void;
    pendingFiles: PendingFile[];
    setActiveFileId: (id: string | null) => void;
    activeFileId: string | null;
    removeFile: (id: string, e?: any) => void;
    fileInputRef: React.RefObject<HTMLInputElement | null>;
    handleSend: () => void;
    isUploading: boolean;
    setShowDiscardConfirm: (val: boolean) => void;
    showDiscardConfirm: boolean;
    handleDiscardAll: () => void;
    showEmojiPicker: boolean;
    setShowEmojiPicker: (val: boolean) => void;
    emojiTriggerRef: React.RefObject<HTMLButtonElement | null>;
    handleEmojiClick: (emojiData: EmojiClickData) => void;
    textareaRef: React.RefObject<HTMLTextAreaElement | null>;
    captionTextareaRef: React.RefObject<HTMLTextAreaElement | null>;
    onRetry: (file: PendingFile) => void;
    disabled?: boolean;
}) => {
    const [mounted, setMounted] = useState(false);
    useEffect(() => { setMounted(true); }, []);

    if (!mounted || !showFullPreview || !activeFile) return null;

    const isImage = activeFile.file.type.startsWith('image/');
    const isPdf = activeFile.file.type === 'application/pdf';
    const isVideo = activeFile.file.type.startsWith('video/');

    const portalTarget = chatId ? document.getElementById(`chat-preview-portal-${chatId}`) : null;

    const OverlayContent = (
        <div className="absolute inset-0 z-100 bg-white flex flex-col font-sans overflow-hidden pointer-events-auto">
            <div className="p-3 md:p-4 flex items-center justify-between text-slate-800 border-b border-slate-100 shrink-0">
                <button
                    onClick={() => setShowDiscardConfirm(true)}
                    className="p-1.5 md:p-2 hover:bg-slate-100 rounded-full transition-colors cursor-pointer"
                >
                    <X size={22} className="text-slate-600 md:w-6 md:h-6" />
                </button>
                <div className="flex flex-col items-center min-w-0 px-2">
                    <span className="text-[14px] md:text-[15px] font-bold truncate max-w-[150px] md:max-w-[200px] text-slate-900">{activeFile.file.name}</span>
                    <span className="text-[11px] md:text-[12px] text-slate-500 font-medium">
                        {isPdf ? "PDF Document" : isImage ? "Image" : isVideo ? "Video" : "File"}
                    </span>
                </div>
                <div className="w-8 md:w-10" />
            </div>

            <div className="flex-1 relative flex items-center justify-center p-4 md:p-12 bg-white overflow-hidden">
                <AnimatePresence mode="wait">
                    <motion.div
                        key={activeFile.id}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 1.05 }}
                        className={cn(
                            "relative w-full h-full flex items-center justify-center rounded-xl overflow-hidden bg-white",
                            isPdf ? "max-w-4xl max-h-[70vh]" : "max-w-full md:max-w-[400px] max-h-[40vh] md:max-h-[60vh]"
                        )}
                    >
                        {isImage ? (
                            <img src={activeFile.previewUrl} alt="Preview" className="w-full h-full object-contain" />
                        ) : isVideo ? (
                            <video src={activeFile.previewUrl} controls className="w-full h-full object-contain" />
                        ) : isPdf ? (
                            <iframe src={activeFile.previewUrl} title="PDF Preview" className="w-full h-full border-none rounded-lg" />
                        ) : (
                            <div className="flex flex-col items-center gap-4 text-slate-400 p-6">
                                <div className="w-20 h-20 md:w-24 md:h-24 bg-blue-50 rounded-3xl flex items-center justify-center border border-blue-100/50 shadow-sm">
                                    <FileText size={40} className="text-blue-500 md:w-12 md:h-12" />
                                </div>
                                <div className="flex flex-col items-center gap-1 text-center">
                                    <span className="text-base md:text-lg font-bold text-slate-700 max-w-[150px] md:max-w-[180px] truncate">{activeFile.file.name}</span>
                                    <span className="text-slate-500 text-xs md:text-sm font-medium">{(activeFile.file.size / 1024 / 1024).toFixed(2)} MB</span>
                                </div>
                            </div>
                        )}
                        {activeFile.status === 'uploading' && (
                            <div className="absolute inset-0 bg-white/60 backdrop-blur-[2px] flex items-center justify-center">
                                <div className="flex flex-col items-center gap-3">
                                    <Loader2 size={32} className="animate-spin text-blue-500 md:w-10 md:h-10" />
                                    <span className="text-slate-900 font-bold text-sm md:text-base">{activeFile.progress}%</span>
                                </div>
                            </div>
                        )}
                        {activeFile.status === 'error' && (
                            <div className="absolute inset-0 bg-red-50/80 backdrop-blur-[2px] flex items-center justify-center rounded-xl">
                                <div className="flex flex-col items-center gap-3">
                                    <span className="text-red-500 font-bold text-sm">Upload failed</span>
                                    <button
                                        onClick={() => onRetry(activeFile)}
                                        className="px-4 py-1.5 bg-red-500 hover:bg-red-600 text-white text-sm font-bold rounded-full transition-colors cursor-pointer"
                                    >
                                        Retry
                                    </button>
                                </div>
                            </div>
                        )}
                    </motion.div>
                </AnimatePresence>
            </div>

            <div className="bg-white border-t border-slate-100 pt-4 pb-6 md:pb-8 px-4 md:px-6 flex flex-col gap-4 md:gap-6 shrink-0">
                <div className="max-w-2xl mx-auto w-full flex items-center gap-2 md:gap-4 bg-slate-100 rounded-2xl px-3 md:px-5 py-0.5 border border-slate-200/60 focus-within:border-slate-300 transition-all relative">
                    <button
                        ref={emojiTriggerRef}
                        onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                        className="p-1.5 md:p-2 text-slate-500 hover:text-slate-700 transition-colors cursor-pointer"
                    >
                        <Smile size={22} className="md:w-6 md:h-6" />
                    </button>
                    <textarea
                        ref={captionTextareaRef}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        onKeyDown={handleKeyDown}
                        disabled={disabled}
                        placeholder="Add a caption..."
                        className="flex-1 bg-transparent border-none focus:ring-0 text-slate-900 placeholder:text-slate-400 resize-none py-2.5 md:py-3 text-[14px] md:text-[15px] outline-none min-h-[40px] md:min-h-[46px] max-h-[90px] disabled:opacity-50 scrollbar-hide"
                        rows={1}
                    />
                    <EmojiSelector isOpen={showEmojiPicker} onClose={() => setShowEmojiPicker(false)} onEmojiClick={handleEmojiClick} triggerRef={emojiTriggerRef} />
                </div>

                <div className="flex items-center justify-center gap-3 md:gap-4">
                    <div className="flex gap-2 md:gap-3 overflow-x-auto p-1 scrollbar-hide max-w-[200px] sm:max-w-lg items-center">
                        {pendingFiles.map((file) => (
                            <button
                                key={file.id}
                                onClick={() => setActiveFileId(file.id)}
                                className={cn(
                                    "relative w-[44px] h-[44px] md:w-[52px] md:h-[52px] rounded-xl border-2 transition-all p-0.5 overflow-hidden shrink-0 group shadow-sm",
                                    activeFileId === file.id ? "border-blue-500 bg-blue-50 scale-105" : "border-slate-200 bg-white hover:border-slate-300"
                                )}
                            >
                                {file.file.type.startsWith('image/') ? (
                                    <img src={file.previewUrl} className="w-full h-full object-cover rounded-lg" />
                                ) : file.file.type.startsWith('video/') ? (
                                    <video src={file.previewUrl} className="w-full h-full object-cover rounded-lg" />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center bg-slate-50 rounded-lg">
                                        <FileText size={18} className="text-slate-400 md:w-5 md:h-5" />
                                    </div>
                                )}
                                <div className="absolute top-0 right-0 p-0.5 opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => removeFile(file.id, e)}>
                                    <div className="bg-slate-900/80 rounded-full p-0.5">
                                        <X size={10} className="text-white" />
                                    </div>
                                </div>
                            </button>
                        ))}
                        <button onClick={() => fileInputRef.current?.click()} className="w-[44px] h-[44px] md:w-[52px] md:h-[52px] rounded-xl border-2 border-slate-200 flex items-center justify-center text-slate-400 hover:text-slate-600 bg-white cursor-pointer shrink-0" disabled={disabled}><Plus size={20} className="md:w-6 md:h-6" /></button>
                    </div>
                    <button
                        onClick={handleSend}
                        disabled={isUploading || disabled}
                        className="w-[50px] h-[50px] md:w-[58px] md:h-[58px] rounded-full bg-[#1E62FF] hover:bg-[#1650D1] flex items-center justify-center text-white transition-all disabled:opacity-50 shadow-xl shadow-blue-200 shrink-0 cursor-pointer"
                    >
                        {isUploading ? <Loader2 size={22} className="animate-spin md:w-6 md:h-6" /> : <Send size={22} className="md:w-6 md:h-6" />}
                    </button>
                </div>
            </div>

            <AnimatePresence>
                {showDiscardConfirm && (
                    <div className="absolute inset-0 z-110 flex items-center justify-center bg-black/40 backdrop-blur-sm pointer-events-auto">
                        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="bg-white dark:bg-slate-900 rounded-[28px] p-8 w-[90%] max-w-[400px] shadow-2xl flex flex-col items-start gap-12">
                            <h3 className="text-[17px] font-medium text-slate-900 dark:text-white">Discard selection?</h3>
                            <div className="flex items-center justify-end gap-10 w-full">
                                <button onClick={() => setShowDiscardConfirm(false)} className="text-[#1E62FF] font-bold text-[15px] cursor-pointer">Cancel</button>
                                <button onClick={handleDiscardAll} className="bg-[#1E62FF] hover:bg-[#1650D1] text-white font-bold text-[15px] px-7 py-3 rounded-full shadow-md shadow-blue-100 cursor-pointer">Discard</button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );

    return portalTarget ? createPortal(OverlayContent, portalTarget) : null;
};

export default function MessageInput({ onSend, onSendVoice, isWidget = false, chatId, replyingTo, onCancelReply, onDoodleClick, disabled }: MessageInputProps) {
    const [message, setMessage] = useState("");
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [pendingFiles, setPendingFiles] = useState<PendingFile[]>([]);
    const [activeFileId, setActiveFileId] = useState<string | null>(null);
    const [showFullPreview, setShowFullPreview] = useState(false);
    const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [showQuickEmojis, setShowQuickEmojis] = useState(false);
    const QUICK_EMOJIS = ["👍", "❤️", "😂", "😮"];
    const emojiTriggerRef = useRef<HTMLButtonElement>(null);
    const captionTextareaRef = useRef<HTMLTextAreaElement>(null);
    const [isSendingVoice, setIsSendingVoice] = useState(false);
    const [isVoiceRecording, setIsVoiceRecording] = useState(false);
    const isUploading = pendingFiles.some(f => f.status === 'uploading');
    const singleChat = useChat(state => state.singleChat);
    const chatType = singleChat?.chat?.type;
    const isSending = useChat.getState().isSendingMsg;
    const { socket } = useChatSocket();
    const typingThrottleRef = useRef<number>(0);
    const typingStopDebounceRef = useRef<NodeJS.Timeout | null>(null);

    // Typing emission logic
    useEffect(() => {
        if (!message.trim() || !chatId || !socket?.connected) {
            // If message becomes empty (e.g. after send), we don't necessarily want to send stop here
            // because handleSend already does it. But if they backspace everything, we should.
            if (!message.trim() && typingStopDebounceRef.current) {
                // Optionally emit stop immediately? Messenger usually waits a bit or sends it.
                // The requirements say "no keystroke for 1500ms".
            }
            return;
        }

        const now = Date.now();
        // Throttle typing:start to once every 3 seconds
        if (now - typingThrottleRef.current > 3000) {
            socket.emit('typing:start', { conversationId: chatId });
            typingThrottleRef.current = now;
        }

        // Debounce typing:stop to 1500ms after last keystroke
        if (typingStopDebounceRef.current) clearTimeout(typingStopDebounceRef.current);
        typingStopDebounceRef.current = setTimeout(() => {
            socket.emit('typing:stop', { conversationId: chatId });
            typingStopDebounceRef.current = null;
        }, 1500);

        return () => {
            if (typingStopDebounceRef.current) clearTimeout(typingStopDebounceRef.current);
        };
    }, [message, chatId, socket]);

    useEffect(() => {
        const activeTextarea = showFullPreview ? captionTextareaRef.current : textareaRef.current;
        if (activeTextarea) {
            activeTextarea.style.height = "auto";
            activeTextarea.style.height = `${Math.min(activeTextarea.scrollHeight, showFullPreview ? 90 : 120)}px`;
        }
    }, [message, showFullPreview]);

    const handleEmojiClick = (emojiData: EmojiClickData) => {
        const activeTextarea = (showFullPreview && captionTextareaRef.current) ? captionTextareaRef.current : textareaRef.current;
        const emoji = emojiData.emoji;
        if (activeTextarea) {
            const start = activeTextarea.selectionStart || 0;
            const end = activeTextarea.selectionEnd || 0;
            const before = message.substring(0, start);
            const after = message.substring(end);
            setMessage(before + emoji + after);
            setTimeout(() => {
                activeTextarea.focus();
                const newPos = start + emoji.length;
                activeTextarea.setSelectionRange(newPos, newPos);
            }, 0);
        } else {
            setMessage(prev => prev + emoji);
        }
        setShowEmojiPicker(false);
    };

    const handleSend = async () => {
        const validAttachments = pendingFiles.filter(f => f.status === 'success' && f.url).map(f => f.url);
        if (!message.trim() && validAttachments.length === 0) return;

        // Emit typing:stop immediately on send
        if (chatId && socket?.connected) {
            socket.emit('typing:stop', { conversationId: chatId });
            if (typingStopDebounceRef.current) {
                clearTimeout(typingStopDebounceRef.current);
                typingStopDebounceRef.current = null;
            }
        }

        const caption = message.trim();
        const replyToId = replyingTo?._id;

        const attachmentsToSend = pendingFiles.filter(f => f.status === 'success' && f.url).map(f => {
            const att = { ...f.url };
            const isVid = f.file.type.startsWith('video/') || /\.(mp4|webm|mov|ogg|mkv|avi|wmv|flv|m4v|3gp|mts|ts|vob)$/i.test(f.file.name);
            const isImg = f.file.type.startsWith('image/') || /\.(jpg|jpeg|png|gif|webp|bmp|svg|avif|heic|heif|ico)$/i.test(f.file.name);
            if (isVid && att.type !== 'video') att.type = 'video';
            if (isImg && att.type !== 'image') att.type = 'image';
            return att;
        });

        // Clear UI state immediately for responsive feel
        setMessage('');
        pendingFiles.forEach(f => { if (f.previewUrl?.startsWith('blob:')) URL.revokeObjectURL(f.previewUrl); });
        setPendingFiles([]);
        setShowFullPreview(false);
        setActiveFileId(null);
        if (onCancelReply) onCancelReply();

        // Separate videos from other attachments
        const videos = attachmentsToSend.filter((att: any) => att?.type === 'video' || att?.type === 'audio');
        const others = attachmentsToSend.filter((att: any) => att?.type !== 'video' && att?.type !== 'audio');

        const messagesToSend: { content: string, attachments: any[] }[] = [];
        
        if (others.length > 0) {
            messagesToSend.push({ content: '', attachments: others });
        }
        videos.forEach(vid => {
            messagesToSend.push({ content: '', attachments: [vid] });
        });

        if (messagesToSend.length === 0 && caption) {
            messagesToSend.push({ content: caption, attachments: [] });
        } else if (messagesToSend.length > 0 && caption) {
            messagesToSend[messagesToSend.length - 1].content = caption;
        }

        messagesToSend.forEach(msg => {
            onSend(msg.content, msg.attachments, replyToId);
        });
        
        // Restore focus to main input after send
        if (textareaRef.current) {
            requestAnimationFrame(() => {
                textareaRef.current?.focus();
                textareaRef.current?.setSelectionRange(0, 0);
            });
        }
    };



    // Auto-focus textarea immediately when attachments are added — so Enter hits textarea, not a panel button
    useEffect(() => {
        if (pendingFiles.length > 0) {
            textareaRef.current?.focus();
        }
    }, [pendingFiles.length]);

    // Global Enter listener — fires immediately when pendingFiles exist, regardless of focus
    const handleSendRef = useRef<() => void>(() => {});
    useEffect(() => { handleSendRef.current = handleSend; });

    useEffect(() => {
        if (pendingFiles.length === 0) return;
        const handleGlobalKeyDown = (e: KeyboardEvent) => {
            if (e.key !== 'Enter' || e.shiftKey) return;
            // Allow Enter in non-text inputs (e.g. checkboxes, buttons) to behave normally
            const target = e.target as HTMLElement;
            const tag = target?.tagName;
            if (tag === 'INPUT') {
                const inputType = (target as HTMLInputElement).type;
                if (inputType !== 'text' && inputType !== 'search') return;
            }
            e.preventDefault();
            e.stopPropagation();
            handleSendRef.current();
        };
        window.addEventListener('keydown', handleGlobalKeyDown, true);
        return () => window.removeEventListener('keydown', handleGlobalKeyDown, true);
    }, [pendingFiles.length]);

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const removeFile = (id: string, e?: React.MouseEvent) => {
        if (e) e.stopPropagation();
        setPendingFiles(prev => {
            const file = prev.find(f => f.id === id);
            if (file?.previewUrl?.startsWith('blob:')) URL.revokeObjectURL(file.previewUrl);
            const filtered = prev.filter(f => f.id !== id);
            if (activeFileId === id) {
                setActiveFileId(filtered.length > 0 ? filtered[0].id : null);
                if (filtered.length === 0) setShowFullPreview(false);
            }
            return filtered;
        });
    };

    const uploadSingleFile = useCallback(async (pending: PendingFile) => {
        if (!chatId) return;
        let progressInterval: NodeJS.Timeout | undefined;
        let currentDisplayProgress = 0;

        // Reset to uploading state
        setPendingFiles(curr => curr.map(f => f.id === pending.id ? { ...f, status: 'uploading', progress: 0 } : f));

        try {
            progressInterval = setInterval(() => {
                setPendingFiles(curr => curr.map(f => {
                    if (f.id !== pending.id || f.status === 'success') return f;
                    const increment = currentDisplayProgress < 50 ? 5 : (currentDisplayProgress < 85 ? 2 : 0.5);
                    currentDisplayProgress = Math.min(currentDisplayProgress + increment, 92);
                    return { ...f, progress: Math.floor(currentDisplayProgress) };
                }));
            }, 150);

            let fileToUpload = pending.file;
            if (fileToUpload.type.startsWith('video/') && !/\.(mp4|webm|mov|ogg|mkv|avi|wmv|flv|m4v|3gp|mts|ts|vob)$/i.test(fileToUpload.name)) {
                fileToUpload = new File([fileToUpload], fileToUpload.name + '.mp4', { type: fileToUpload.type });
            } else if (fileToUpload.type.startsWith('image/') && !/\.(jpg|jpeg|png|gif|webp|bmp|svg|avif|heic|heif|ico)$/i.test(fileToUpload.name)) {
                fileToUpload = new File([fileToUpload], fileToUpload.name + '.jpg', { type: fileToUpload.type });
            }

            const result = await uploadChatAttachment(
                fileToUpload,
                chatId,
                undefined,
                (p) => {
                    const realProgress = Math.round(p * 0.95);
                    if (realProgress > currentDisplayProgress) currentDisplayProgress = realProgress;
                }
            );

            if (progressInterval) clearInterval(progressInterval);
            setPendingFiles(curr => curr.map(f => f.id === pending.id ? {
                ...f, status: 'success', url: result, progress: 100
            } : f));
        } catch (error) {
            if (progressInterval) clearInterval(progressInterval);
            console.error("Upload failed", error);
            setPendingFiles(curr => curr.map(f => f.id === pending.id ? { ...f, status: 'error', progress: 0 } : f));
            toast.error(`Failed to upload ${pending.file.name}`);
        }
    }, [chatId]);

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);
        if (files.length === 0) return;

        const newPending = files.map(file => {
            const isImg = file.type.startsWith('image/') || /\.(jpg|jpeg|png|gif|webp|bmp|svg|avif|heic|heif|ico)$/i.test(file.name);
            const isVid = file.type.startsWith('video/') || /\.(mp4|webm|mov|ogg|mkv|avi|wmv|flv|m4v|3gp|mts|ts|vob)$/i.test(file.name);
            const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
            const previewUrl = (isImg || isVid || isPdf) ? URL.createObjectURL(file) : '';

            return {
                id: Math.random().toString(36).substring(7),
                file,
                previewUrl,
                status: 'uploading' as const,
                progress: 0
            } as PendingFile;
        });

        setPendingFiles(prev => [...prev, ...newPending]);
        if (!activeFileId) setActiveFileId(newPending[0].id);
        // setShowFullPreview(true);
        newPending.forEach(pending => uploadSingleFile(pending));
        if (fileInputRef.current) fileInputRef.current.value = "";
    };

    const handleDiscardAll = () => {
        pendingFiles.forEach(f => { if (f.previewUrl?.startsWith('blob:')) URL.revokeObjectURL(f.previewUrl); });
        setPendingFiles([]);
        setShowFullPreview(false);
        setActiveFileId(null);
        setShowDiscardConfirm(false);
    };

    const handleSendVoice = async (blob: Blob, duration: number, waveform?: number[]) => {
        if (!chatId) return;
        setIsSendingVoice(true);
        const formData = new FormData();
        formData.append('chatId', chatId);
        formData.append('duration', duration.toString());
        if (waveform) {
            formData.append('waveform', JSON.stringify(waveform));
        }
        formData.append('voice', blob, 'voice-message.webm');

        try {
            const waveformQuery = waveform ? `&waveform=${encodeURIComponent(JSON.stringify(waveform))}` : '';
            const response = await apiClient.post(`/messages/voice?chatId=${chatId}&duration=${duration}${waveformQuery}`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });
            if (response.data && onSendVoice) {
                onSendVoice(response.data);
            }
        } catch (error) {
            console.error('Failed to upload voice message:', error);
            toast.error('Failed to send voice message');
        } finally {
            setIsSendingVoice(false);
        }
    };

    const activeFile = useMemo(() => pendingFiles.find(f => f.id === activeFileId), [pendingFiles, activeFileId]);

    return (
        <div className="flex flex-col w-full relative min-w-0">
            {replyingTo && (
                <div className="absolute -top-12 left-2 right-2 flex items-center justify-between px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-t-[14px] shadow-sm z-10 transition-all">
                    <div className="flex items-center gap-2 overflow-hidden px-1">
                        <div className="w-1 h-8 bg-blue-500 rounded-full shrink-0"></div>
                        <div className="flex flex-col flex-1 min-w-0">
                            {chatType !== 'direct' ? (
                                <span className="text-[11px] font-bold text-blue-600 truncate uppercase">
                                    Reply to {(replyingTo.senderId?.firstName) || (replyingTo.senderId?.name) || "Message"}
                                </span>
                            ) : (
                                <span className="text-[11px] font-bold text-blue-600 truncate uppercase">
                                    Replying
                                </span>
                            )}
                            <span className="text-[13px] text-slate-500 truncate mt-0.5">
                                {replyingTo.content || (replyingTo.attachments?.length ? 'Attachments' : 'Voice message')}
                            </span>
                        </div>
                    </div>
                    <button onClick={onCancelReply} className="p-1.5 bg-white text-slate-400 hover:text-red-500 hover:bg-slate-100 rounded-full shrink-0 ml-2 shadow-sm border border-slate-100 transition-all">
                        <X size={14} />
                    </button>
                </div>
            )}

            <FullPreviewOverlay
                activeFile={activeFile}
                showFullPreview={showFullPreview}
                chatId={chatId}
                message={message}
                setMessage={setMessage}
                handleKeyDown={handleKeyDown}
                pendingFiles={pendingFiles}
                setActiveFileId={setActiveFileId}
                activeFileId={activeFileId}
                removeFile={removeFile}
                fileInputRef={fileInputRef}
                handleSend={handleSend}
                isUploading={isUploading}
                setShowDiscardConfirm={setShowDiscardConfirm}
                showDiscardConfirm={showDiscardConfirm}
                handleDiscardAll={handleDiscardAll}
                showEmojiPicker={showEmojiPicker}
                setShowEmojiPicker={setShowEmojiPicker}
                emojiTriggerRef={emojiTriggerRef}
                handleEmojiClick={handleEmojiClick}
                textareaRef={textareaRef}
                captionTextareaRef={captionTextareaRef}
                onRetry={uploadSingleFile}
                disabled={disabled}
            />

            <AnimatePresence>
                {pendingFiles.length > 0 && !showFullPreview && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="flex flex-wrap gap-2 px-4 pb-3">
                        {pendingFiles.map((file) => (
                            <motion.div key={file.id} layout initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.8, opacity: 0 }} className="relative group cursor-pointer" onClick={() => file.status === 'error' && uploadSingleFile(file)}>
                                <div className={cn("w-16 h-16 rounded-xl border overflow-hidden bg-slate-50 flex items-center justify-center", file.status === 'error' ? "border-red-300" : "border-slate-200")}>
                                    {file.file.type.startsWith('image/') ? (
                                        <img src={file.previewUrl} alt="preview" className={cn("w-full h-full object-cover", (file.status === 'uploading' || file.status === 'error') && "opacity-40")} />
                                    ) : (
                                        <div className="flex flex-col items-center gap-1">
                                            <FileText size={20} className={file.status === 'error' ? "text-red-400" : "text-slate-400"} />
                                            <span className="text-[10px] text-slate-500 font-medium px-1 truncate w-full text-center">{file.file.name.split('.').pop()}</span>
                                        </div>
                                    )}
                                    {file.status === 'uploading' && (
                                        <div className="absolute inset-0 flex items-center justify-center">
                                            <div className="relative w-8 h-8">
                                                <svg className="w-full h-full transform -rotate-90">
                                                    <circle cx="16" cy="16" r="14" stroke="currentColor" strokeWidth="2" fill="transparent" className="text-slate-200" />
                                                    <circle cx="16" cy="16" r="14" stroke="currentColor" strokeWidth="2" fill="transparent" className="text-blue-500" strokeDasharray={88} strokeDashoffset={88 - (file.progress / 100) * 88} />
                                                </svg>
                                            </div>
                                        </div>
                                    )}
                                    {file.status === 'error' && (
                                        <div className="absolute inset-0 flex items-center justify-center bg-red-50/70 rounded-xl">
                                            <span className="text-[9px] font-bold text-red-500 text-center leading-tight px-1">Tap to retry</span>
                                        </div>
                                    )}
                                </div>
                                <button onClick={(e) => removeFile(file.id, e)} className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-white border border-slate-200 rounded-full flex items-center justify-center text-slate-500 hover:text-red-500 shadow-sm transition-colors cursor-pointer"><X size={12} /></button>
                            </motion.div>

                        ))}
                    </motion.div>
                )}
            </AnimatePresence>

            {!showFullPreview && (
                <div className={cn(
                    "flex items-center gap-1 bg-white/70 dark:bg-slate-900/60 backdrop-blur-md border border-white/20 dark:border-slate-800/50 rounded-[28px] shadow-sm focus-within:shadow-md focus-within:border-blue-400/30 transition-all duration-300 w-full min-w-0",
                    isWidget ? "pl-2 pr-1 py-1" : "pl-3 pr-1.5 py-1.5"
                )}>
                    <div className="flex items-center h-full shrink-0">
                        {!isWidget && (
                            <div className="relative flex items-center">
                                <button
                                    ref={emojiTriggerRef}
                                    onClick={() => !disabled && setShowQuickEmojis(!showQuickEmojis)}
                                    disabled={disabled}
                                    className="p-1 md:p-1.5 text-slate-400 hover:text-blue-500 hover:bg-blue-50 rounded-full transition-all shrink-0 cursor-pointer disabled:opacity-50"
                                >
                                    <Smile size={isWidget ? 18 : 20} className="md:w-[22px] md:h-[22px]" strokeWidth={1.8} />
                                </button>
                                <AnimatePresence>
                                    {showQuickEmojis && (
                                        <motion.div
                                            initial={{ opacity: 0, y: 10, scale: 0.9 }}
                                            animate={{ opacity: 1, y: 0, scale: 1 }}
                                            exit={{ opacity: 0, y: 10, scale: 0.9 }}
                                            className="absolute bottom-[calc(100%+12px)] left-0 bg-white dark:bg-slate-800 rounded-full shadow-[0_4px_20px_-4px_rgba(0,0,0,0.1)] border border-slate-100 dark:border-slate-700 flex items-center p-1.5 gap-1 z-50"
                                        >
                                            {QUICK_EMOJIS.map(emoji => (
                                                <button
                                                    key={emoji}
                                                    onClick={() => {
                                                        handleEmojiClick({ emoji } as any);
                                                        setShowQuickEmojis(false);
                                                    }}
                                                    className="w-8 h-8 md:w-10 md:h-10 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full text-lg md:text-xl cursor-pointer transition-colors"
                                                >
                                                    {emoji}
                                                </button>
                                            ))}
                                            <div className="w-[1px] h-6 bg-slate-200 mx-1"></div>
                                            <button
                                                onClick={() => {
                                                    setShowQuickEmojis(false);
                                                    setShowEmojiPicker(true);
                                                }}
                                                className="w-8 h-8 md:w-10 md:h-10 flex items-center justify-center hover:bg-slate-200 dark:hover:bg-slate-600 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-500 cursor-pointer transition-colors"
                                                title="More emojis"
                                            >
                                                <Plus size={18} />
                                            </button>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                                <EmojiSelector isOpen={showEmojiPicker} onClose={() => setShowEmojiPicker(false)} onEmojiClick={handleEmojiClick} triggerRef={emojiTriggerRef} />
                            </div>
                        )}
                        <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" multiple />
                        <button
                            onClick={() => !disabled && fileInputRef.current?.click()}
                            disabled={disabled}
                            className="p-1 md:p-1.5 text-slate-400 hover:text-blue-500 hover:bg-blue-50 rounded-full transition-all shrink-0 cursor-pointer disabled:opacity-50"
                        >
                            <Paperclip size={isWidget ? 18 : 20} className="md:w-[22px] md:h-[22px]" strokeWidth={1.8} />
                        </button>
                    </div>

                    <div className="flex-1 flex items-center min-w-0 px-0.5 md:px-1">
                        <textarea
                            ref={textareaRef}
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            onKeyDown={handleKeyDown}
                            disabled={disabled}
                            placeholder="Write a message..."
                            className={cn(
                                "flex-1 bg-transparent border-none focus:ring-0 resize-none max-h-[120px] px-1 md:px-2 outline-none placeholder:text-slate-400 text-slate-700 dark:text-slate-200 leading-relaxed disabled:opacity-50 scrollbar-hide",
                                isWidget ? "py-1 text-[13px]" : "py-1.5 md:py-2 text-[14px] md:text-[15px]"
                            )}
                            rows={1}
                        />
                    </div>

                    {/* Right side: voice recorder (expands in-place when recording) + send */}
                    <div className="flex items-center gap-0.5 md:gap-1 h-full shrink-0">
                        {!isWidget && (
                            <VoiceRecorder
                                onSend={handleSendVoice}
                                isSending={isSendingVoice}
                                disabled={isSendingVoice || disabled}
                                onRecordingChange={setIsVoiceRecording}
                            />
                        )}

                        {!isVoiceRecording && (
                            <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={handleSend}
                                disabled={(!message.trim() && pendingFiles.length === 0) || isUploading || disabled}
                                className={cn(
                                    isWidget ? "w-8 h-8" : "w-10 h-10 md:w-[44px] md:h-[44px]",
                                    "flex items-center justify-center shrink-0 bg-linear-to-r from-blue-600 to-indigo-600 text-white rounded-full hover:shadow-lg hover:shadow-blue-200/50 disabled:opacity-40 disabled:hover:shadow-none disabled:cursor-not-allowed transition-all cursor-pointer"
                                )}
                            >
                                {isUploading ? (
                                    <Loader2 size={isWidget ? 14 : 18} className="animate-spin md:w-[20px] md:h-[20px]" />
                                ) : (
                                    <Send size={isWidget ? 14 : 18} className="md:w-[20px] md:h-[20px]" strokeWidth={2.2} />
                                )}
                            </motion.button>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
