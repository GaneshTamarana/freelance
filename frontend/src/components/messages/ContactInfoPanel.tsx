"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter, useParams } from "next/navigation";
import { useChat } from "@/hooks/chat/useChat";
import { useSession } from "next-auth/react";
import { useChatSocket } from "@/context/ChatSocketContext";
import { motion, AnimatePresence } from "framer-motion";
import {
    Camera, Loader2, Pencil, Check, ChevronRight, ChevronDown, Phone, Video, Search, Users, BellOff, Bell, X, Plus, LogOut, ShieldX, Flag, Image as ImageIcon, FileText, Link2 as LinkIcon, ChevronLeft, ExternalLink, Download, Megaphone, Mail, Info, ArrowLeft, PlayCircle, Headphones, UserX, Trash2
} from "lucide-react";

export const normalizeAttachment = (attachment: any) => {
    let url = '';
    let type = 'unknown';

    if (typeof attachment === 'string') {
        url = attachment;
        type = /\.(mp4|webm|ogg|mov|avi)(\?.*)?$/i.test(attachment) ? 'video'
            : /\.(mp3|wav|oga|m4a|aac)(\?.*)?$/i.test(attachment) ? 'audio'
            : /\.(jpe?g|png|gif|webp|avif|svg|bmp)(\?.*)?$/i.test(attachment) ? 'image'
            : 'unknown';
    } else if (typeof attachment === 'object' && attachment !== null) {
        url = attachment.url || '';
        if (attachment.type) {
            type = attachment.type;
        } else {
            type = /\.(mp4|webm|ogg|mov|avi)(\?.*)?$/i.test(url) ? 'video'
                : /\.(mp3|wav|oga|m4a|aac)(\?.*)?$/i.test(url) ? 'audio'
                : /\.(jpe?g|png|gif|webp|avif|svg|bmp)(\?.*)?$/i.test(url) ? 'image'
                : 'unknown';
        }
    }
    return { url, type };
};
import { uploadFile } from "@/lib/upload-utils";
import { toast } from "sonner";
import GroupAvatarCollage from "@/components/messages/GroupAvatarCollage";
import AddParticipantsPanel from "@/components/messages/AddParticipantsPanel";
import { cn } from "@/lib/utils";
import { useCommunity } from "@/hooks/chat/useCommunity";

const MediaLightbox = ({ items, initialIndex, onClose }: { items: {url: string, type: string}[], initialIndex: number, onClose: () => void }) => {
    const [currentIndex, setCurrentIndex] = useState(initialIndex);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
            if (e.key === 'ArrowRight' && currentIndex < items.length - 1) setCurrentIndex(prev => prev + 1);
            if (e.key === 'ArrowLeft' && currentIndex > 0) setCurrentIndex(prev => prev - 1);
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [currentIndex, items.length, onClose]);

    if (!items || items.length === 0) return null;

    const currentItem = items[currentIndex];

    return createPortal(
        <div className="fixed inset-0 z-[99999] bg-black/95 backdrop-blur-sm flex flex-col" onClick={onClose}>
            {/* Header */}
            <div className="h-16 border-b border-white/10 flex items-center justify-between px-6 bg-black/50" onClick={e => e.stopPropagation()}>
                <span className="text-white/70 text-sm font-medium">
                    {items.length > 1 ? `Item ${currentIndex + 1} of ${items.length}` : (currentItem.url?.split('/').pop()?.split('?')[0] || 'Media Preview')}
                </span>
                <div className="flex items-center gap-4">
                    <a href={currentItem.url} target="_blank" rel="noreferrer" className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-white hover:bg-white/20 transition-colors">
                        <Download size={18} />
                    </a>
                    <button onClick={onClose} className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-white hover:bg-red-500 transition-colors">
                        <X size={18} />
                    </button>
                </div>
            </div>

            {/* Content */}
            <div className="flex-1 relative flex items-center justify-center p-4 md:p-8 overflow-hidden" onClick={e => e.stopPropagation()}>
                {/* Navigation */}
                {items.length > 1 && (
                    <>
                        {currentIndex > 0 && (
                            <button onClick={() => setCurrentIndex(prev => prev - 1)} className="absolute left-4 md:left-8 w-12 h-12 rounded-full bg-white/10 flex items-center justify-center text-white hover:bg-white/20 transition-colors z-10">
                                <ChevronLeft size={24} />
                            </button>
                        )}
                        {currentIndex < items.length - 1 && (
                            <button onClick={() => setCurrentIndex(prev => prev + 1)} className="absolute right-4 md:right-8 w-12 h-12 rounded-full bg-white/10 flex items-center justify-center text-white hover:bg-white/20 transition-colors z-10">
                                <ChevronRight size={24} />
                            </button>
                        )}
                    </>
                )}

                {/* Media */}
                <div className="max-w-5xl max-h-full w-full h-full flex items-center justify-center outline-none">
                    {currentItem.type === 'video' ? (
                        <video key={currentItem.url} src={currentItem.url} controls autoPlay className="max-w-full max-h-[85vh] rounded-lg shadow-2xl" />
                    ) : currentItem.type === 'audio' ? (
                        <div className="w-full max-w-md bg-slate-900 rounded-2xl p-8 flex flex-col items-center gap-6 shadow-2xl">
                            <div className="w-24 h-24 rounded-full bg-orange-500/20 flex items-center justify-center">
                                <Headphones size={40} className="text-orange-500" />
                            </div>
                            <audio key={currentItem.url} src={currentItem.url} controls autoPlay className="w-full" />
                        </div>
                    ) : (
                        <img key={currentItem.url} src={currentItem.url} alt="media" className="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl" />
                    )}
                </div>
            </div>
        </div>,
        document.body
    );
};

// ─── Reusable action button ───────────────────────────────────────────────────
const ActionBtn = ({ icon: Icon, label, onClick }: { icon: any; label: string; onClick?: () => void }) => (
    <button
        onClick={onClick}
        className="flex flex-col items-center gap-1.5 group cursor-pointer transition-transform hover:scale-105"
    >
        <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 group-hover:bg-blue-100 transition-colors">
            <Icon size={20} />
        </div>
        <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
            {label}
        </span>
    </button>
);

// ─── Shared Media Grid ────────────────────────────────────────────────────────
const PREVIEW_COUNT = 4; // how many thumbs to show before "+N"

const SharedMediaSection = ({ messages, onSeeAll }: { messages: any[]; onSeeAll: () => void }) => {
    const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

    const allMedia = messages
        .flatMap((m) => (Array.isArray(m.attachments) ? m.attachments : []))
        .map(normalizeAttachment)
        .filter((a) => ['image', 'video', 'audio'].includes(a.type) && a.url);

    // Empty state
    if (allMedia.length === 0) {
        return (
            <div className="px-5 pb-5 font-outfit">
                <div className="flex items-center justify-between mb-3">
                    <span className="text-[11px] font-bold uppercase tracking-widest text-slate-500">
                        Shared Media
                    </span>
                </div>
                <div className="flex flex-col items-center justify-center py-6 rounded-2xl bg-slate-50 border border-dashed border-slate-200 gap-2">
                    <ImageIcon size={28} className="text-slate-300" />
                    <p className="text-xs text-slate-400 font-medium">No shared media yet</p>
                </div>
            </div>
        );
    }

    const preview = allMedia.slice(0, PREVIEW_COUNT);
    const overflow = allMedia.length - PREVIEW_COUNT;

    return (
        <div className="px-5 pb-5 font-outfit">
            <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-bold uppercase tracking-widest text-slate-900">
                    SHARED MEDIA
                </span>
                <button
                    onClick={onSeeAll}
                    className="text-[12px] font-bold text-blue-500 hover:text-blue-600 transition-colors cursor-pointer"
                >
                    See All
                </button>
            </div>

            <div className="grid grid-cols-4 gap-2">
                {preview.map((media, i) => {
                    const { url, type } = media;
                    return (
                        <div key={i} onClick={() => setLightboxIndex(i)} className="block relative cursor-pointer">
                            <div className="aspect-square rounded-xl overflow-hidden bg-slate-100 border border-slate-100 shadow-sm relative group">
                                {type === 'image' && (
                                    <img src={url} alt={`media-${i}`} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300" />
                                )}
                                {type === 'video' && (
                                    <div className="w-full h-full bg-slate-900 flex items-center justify-center group-hover:bg-slate-800 transition-colors relative overflow-hidden">
                                        {(url.includes('cloudinary.com') && url.includes('/video/')) ? (
                                            <img src={url.replace(/\.[^/.]+$/, ".jpg")} className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-300" />
                                        ) : (
                                            <video src={`${url}#t=0.001`} preload="metadata" className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-300" muted />
                                        )}
                                        <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/30 transition-colors z-10">
                                            <PlayCircle className="text-white opacity-90 drop-shadow-md" size={24} />
                                        </div>
                                    </div>
                                )}
                                {type === 'audio' && (
                                    <div className="w-full h-full bg-orange-100 flex items-center justify-center group-hover:bg-orange-200 transition-colors">
                                        <Headphones className="text-orange-500" size={24} />
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}

                {/* "+N more" tile */}
                {overflow > 0 && (
                    <div
                        onClick={onSeeAll}
                        className="aspect-square rounded-xl bg-slate-100 flex items-center justify-center cursor-pointer hover:bg-slate-200 transition-colors"
                    >
                        <span className="text-sm font-bold text-slate-500">
                            +{overflow}
                        </span>
                    </div>
                )}
            </div>
            {lightboxIndex !== null && typeof document !== 'undefined' && (
                <MediaLightbox items={allMedia} initialIndex={lightboxIndex} onClose={() => setLightboxIndex(null)} />
            )}
        </div>
    );
};

// ─── Shared Content Detailed View ───────────────────────────────────────────
const SharedContentSubView = ({ messages, onBack, onClose }: { messages: any[]; onBack: () => void; onClose: () => void }) => {
    const [activeTab, setActiveTab] = useState<'media' | 'docs' | 'links'>('media');
    const [searchQuery, setSearchQuery] = useState("");
    const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

    // Helpers to extract content
    const mediaItems = messages
        .flatMap(m => (Array.isArray(m.attachments) ? m.attachments : []))
        .map(normalizeAttachment)
        .filter((a: any) => ['image', 'video', 'audio'].includes(a.type) && a.url);

    const docs = messages
        .flatMap(m => {
            const attachments = Array.isArray(m.attachments) ? m.attachments : [];
            return attachments
                .map(normalizeAttachment)
                .filter((a: any) => !['image', 'video', 'audio'].includes(a.type) && a.url)
                .map((a: any) => ({
                    url: a.url,
                    name: decodeURIComponent(a.url.split('/').pop()?.split('?')[0] || 'Document'),
                    size: '2.4 MB',
                    timestamp: m.createdAt,
                    sender: m.senderId?.name || m.senderId?.firstName || 'User'
                }));
        });

    const links = messages
        .filter(m => m.content && /https?:\/\/[^\s]+/.test(m.content))
        .flatMap(m => {
            const urls = m.content.match(/https?:\/\/[^\s]+/g) || [];
            return urls.map((url: string) => ({
                url,
                timestamp: m.createdAt,
                sender: m.senderId?.name || m.senderId?.firstName || 'User'
            }));
        });

    const filteredMedia = mediaItems.filter(m => m.url.toLowerCase().includes(searchQuery.toLowerCase()));
    const filteredDocs = docs.filter(d => d.name.toLowerCase().includes(searchQuery.toLowerCase()));
    const filteredLinks = links.filter(l => l.url.toLowerCase().includes(searchQuery.toLowerCase()));

    const tabs = [
        { id: 'media', label: 'Media', icon: ImageIcon },
        { id: 'docs', label: 'Docs', icon: FileText },
        { id: 'links', label: 'Links', icon: LinkIcon },
    ] as const;

    return (
        <div className="flex flex-col h-full max-h-[78vh] bg-white font-outfit">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-white shrink-0">
                <div className="flex items-center gap-3">
                    <button
                        onClick={onBack}
                        className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                        <ChevronLeft size={20} className="text-slate-600" />
                    </button>
                    <h2 className="font-bold text-slate-900 text-[16px]">Shared Content</h2>
                </div>
                <button
                    onClick={onClose}
                    className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-slate-100 transition-colors cursor-pointer"
                >
                    <X size={18} className="text-slate-500" />
                </button>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-slate-100 px-5 shrink-0 relative">
                {tabs.map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={cn(
                            "flex-1 py-4 text-[14px] font-bold relative transition-colors duration-200",
                            activeTab === tab.id
                                ? "text-blue-600"
                                : "text-slate-400 hover:text-slate-600"
                        )}
                    >
                        <span className="relative z-10">{tab.label}</span>
                        {activeTab === tab.id && (
                            <motion.div
                                layoutId="activeTabSharedLine"
                                className="absolute bottom-0 left-0 right-0 h-[3px] bg-blue-600 rounded-t-full z-20 shadow-[0_-2px_6px_rgba(30,98,255,0.2)]"
                                transition={{ type: "spring", bounce: 0.3, duration: 0.6 }}
                            />
                        )}
                    </button>
                ))}
            </div>

            {/* Search Bar */}
            <div className="p-4 px-5 shrink-0">
                <div className="relative group">
                    <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
                    <input
                        type="text"
                        placeholder={`Search in ${activeTab}...`}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-2.5 pl-10 pr-4 text-sm outline-none focus:ring-2 focus:ring-blue-100 transition-all font-medium text-slate-800"
                    />
                </div>
            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-y-auto px-5 pb-5 custom-scrollbar" data-lenis-prevent="true">
                <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400 mb-4 ml-1">Recent</p>

                {activeTab === 'media' && (
                    <div className="grid grid-cols-3 gap-3">
                        {filteredMedia.length > 0 ? filteredMedia.map((media, i) => {
                            const { url, type } = media;
                            return (
                                <motion.div
                                    key={i} onClick={() => setLightboxIndex(i)}
                                    initial={{ opacity: 0, scale: 0.9 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    transition={{ delay: i * 0.03 }}
                                    className="aspect-square rounded-2xl overflow-hidden bg-slate-100 border border-slate-100 group shadow-sm relative cursor-pointer"
                                >
                                    {type === 'image' && (
                                        <img src={url} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                                    )}
                                    {type === 'video' && (
                                        <div className="w-full h-full bg-slate-900 flex items-center justify-center group-hover:bg-slate-800 transition-colors relative overflow-hidden">
                                            {(url.includes('cloudinary.com') && url.includes('/video/')) ? (
                                                <img src={url.replace(/\.[^/.]+$/, ".jpg")} className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                                            ) : (
                                                <video src={`${url}#t=0.001`} preload="metadata" className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" muted />
                                            )}
                                            <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/30 transition-colors z-10">
                                                <PlayCircle className="text-white opacity-90 drop-shadow-md" size={32} />
                                            </div>
                                        </div>
                                    )}
                                    {type === 'audio' && (
                                        <div className="w-full h-full bg-orange-100 flex items-center justify-center group-hover:bg-orange-200 transition-colors">
                                            <Headphones className="text-orange-500" size={32} />
                                        </div>
                                    )}
                                </motion.div>
                            );
                        }) : (
                            <div className="col-span-3 py-10 flex flex-col items-center justify-center text-slate-400 gap-2">
                                <ImageIcon size={32} strokeWidth={1.5} />
                                <span className="text-sm font-medium">No media found</span>
                            </div>
                        )}
                    </div>
                )}

                {activeTab === 'docs' && (
                    <div className="space-y-3">
                        {filteredDocs.length > 0 ? filteredDocs.map((doc, i) => (
                            <motion.a
                                key={i} href={doc.url} target="_blank" rel="noreferrer"
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: i * 0.03 }}
                                className="flex items-center gap-4 p-3.5 rounded-2xl bg-white border border-slate-50 hover:border-blue-100 hover:bg-blue-50/10 transition-all group shadow-xs"
                            >
                                <div className="w-12 h-12 rounded-xl bg-red-50 flex flex-col items-center justify-center font-bold text-[10px] text-red-600 shrink-0">
                                    <FileText size={20} className="mb-0.5" />
                                    <span>{doc.name.split('.').pop()?.toUpperCase()}</span>
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h4 className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors truncate uppercase tracking-tight">{doc.name}</h4>
                                    <p className="text-[12px] text-slate-400 mt-0.5 font-medium">{doc.size} • {new Date(doc.timestamp).toLocaleDateString()}</p>
                                </div>
                                <Download size={18} className="text-slate-300 group-hover:text-blue-500 transition-colors mr-1" />
                            </motion.a>
                        )) : (
                            <div className="py-10 flex flex-col items-center justify-center text-slate-400 gap-2">
                                <FileText size={32} strokeWidth={1.5} />
                                <span className="text-sm font-medium">No documents found</span>
                            </div>
                        )}
                    </div>
                )}

                {activeTab === 'links' && (
                    <div className="space-y-3">
                        {filteredLinks.length > 0 ? filteredLinks.map((link, i) => (
                            <motion.a
                                key={i} href={link.url} target="_blank" rel="noreferrer"
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: i * 0.03 }}
                                className="block p-4 rounded-2xl bg-white border border-slate-50 hover:border-blue-100 hover:bg-blue-50/10 transition-all group shadow-xs"
                            >
                                <div className="flex items-start gap-4">
                                    <div className="w-11 h-11 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 shrink-0">
                                        <LinkIcon size={20} />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <h4 className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-1 break-all uppercase tracking-tight">External Link</h4>
                                        <p className="text-[13px] text-blue-500 font-medium truncate mt-0.5 underline decoration-blue-500/30 underline-offset-4">{link.url}</p>
                                        <div className="flex items-center gap-2 mt-2">
                                            <div className="w-5 h-5 rounded-full bg-slate-200 flex items-center justify-center text-[8px] font-bold text-slate-500 shrink-0">
                                                {link.sender.charAt(0)}
                                            </div>
                                            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Shared by {link.sender} • {new Date(link.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                        </div>
                                    </div>
                                    <ExternalLink size={16} className="text-slate-300 group-hover:text-blue-500 transition-colors mt-1" />
                                </div>
                            </motion.a>
                        )) : (
                            <div className="py-10 flex flex-col items-center justify-center text-slate-400 gap-2">
                                <LinkIcon size={32} strokeWidth={1.5} />
                                <span className="text-sm font-medium">No links found</span>
                            </div>
                        )}
                    </div>
                )}
            </div>
            {lightboxIndex !== null && typeof document !== 'undefined' && (
                <MediaLightbox items={filteredMedia} initialIndex={lightboxIndex} onClose={() => setLightboxIndex(null)} />
            )}
        </div>
    );
};

// ─── Main ContactInfoPanel ───────────────────────────────────────────────────
interface ContactInfoPanelProps {
    chatId?: string;
    asModal?: boolean;
    onClose?: () => void;
}

export default function ContactInfoPanel({ chatId: propChatId, asModal = true, onClose }: ContactInfoPanelProps) {
    const router = useRouter();
    const params = useParams();
    const chatId = propChatId ?? (params.id as string);

    const [mounted, setMounted] = useState(false);
    const [addingParticipants, setAddingParticipants] = useState(false);
    const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
    const [viewMode, setViewMode] = useState<'main' | 'shared-content' | 'all-members'>('main');
    const [searchExpanded, setSearchExpanded] = useState(false);
    const [infoSearchQuery, setInfoSearchQuery] = useState("");
    const searchInputRef = useRef<HTMLInputElement>(null);

    const { fetchSingleChat, singleChat, updateConversation, blockUser, unblockUser, reportEntity, blockedUsers, muteChat, unmuteChat, leaveGroup, deleteConversation, removeParticipant } = useChat();
    const [removingUserId, setRemovingUserId] = useState<string | null>(null);
    const { communities, updateCommunity } = useCommunity();
    const { data: session } = useSession();
    const { isUserOnline } = useChatSocket();

    const [isEditingName, setIsEditingName] = useState(false);
    const [tempName, setTempName] = useState("");
    const [isUpdatingName, setIsUpdatingName] = useState(false);

    const [isEditingDesc, setIsEditingDesc] = useState(false);
    const [tempDesc, setTempDesc] = useState("");
    const [isUpdatingDesc, setIsUpdatingDesc] = useState(false);

    const MEMBERS_PREVIEW_COUNT = 4;

    // Leave/Delete/Report/Block state
    const [showLeaveModal, setShowLeaveModal] = useState(false);
    const [isLeavingGroup, setIsLeavingGroup] = useState(false);

    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [isDeletingGroup, setIsDeletingGroup] = useState(false);

    const [showReportModal, setShowReportModal] = useState(false);
    const [reportReason, setReportReason] = useState("");
    const [reportDescription, setReportDescription] = useState("");
    const [isSubmittingReport, setIsSubmittingReport] = useState(false);

    const [showBlockModal, setShowBlockModal] = useState(false);
    const [isSubmittingBlock, setIsSubmittingBlock] = useState(false);

    useEffect(() => {
        setMounted(true);
        const lenisInstance = (window as any).lenis;
        if (lenisInstance) lenisInstance.stop();

        return () => {
            setMounted(false);
            if (lenisInstance) lenisInstance.start();
        };
    }, []);

    useEffect(() => {
        if (chatId && singleChat?.chat?._id !== chatId) {
            fetchSingleChat(chatId);
        }
    }, [chatId, fetchSingleChat, singleChat?.chat?._id]);

    const currentUserId = (session?.user as any)?.id;
    const chatType = (singleChat?.chat as any)?.type as string | undefined;
    const isGroup = (singleChat?.chat as any)?.isGroup || chatType === "group" || chatType === "community_group" || chatType === "announcement";
    const otherParticipant =
        singleChat && !isGroup
            ? singleChat.chat.participants?.find((p: any) => {
                const pId = typeof p.userId === 'object' ? p.userId?._id?.toString() : p.userId?.toString();
                return pId !== currentUserId?.toString();
            })
            : null;
    const user = otherParticipant?.userId as any;
    const otherUserId = typeof user === 'object' && user
        ? user?._id?.toString() || user?.id?.toString()
        : user?.toString();
    const isOnline = !!otherUserId && isUserOnline(otherUserId);

    const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(" ") || user?.name || "User";
    const initial = fullName.charAt(0).toUpperCase();
    const email = user?.email;
    const headline = user?.professionalHeadline || user?.bio || "FreelanceHub Member";

    const isAnnouncementGroup = chatType === "announcement";
    const isCommunityChat = chatType === "community_group" || isAnnouncementGroup;

    let communityOfGroup = (singleChat?.chat as any)?.communityId;
    if (!communityOfGroup?.name && isCommunityChat) {
        const match = communities.find(c =>
            c.announcementGroupId === (singleChat?.chat as any)?._id ||
            c.groups?.some((g: any) => g._id === (singleChat?.chat as any)?._id)
        );
        if (match) {
            communityOfGroup = match;
        }
    }

    const groupName = (chatType === "announcement" && communityOfGroup?.name)
        ? communityOfGroup.name
        : (singleChat?.chat as any)?.name || "Group Chat";

    const messages = singleChat?.messages ?? [];

    const groupParticipants = Array.from(
        new Map(
            (singleChat?.chat.participants || []).map((p: any) => {
                const id = typeof p.userId === "object" ? p.userId?._id || p.userId?.id : p.userId;
                return [id?.toString() || Math.random().toString(), p];
            })
        ).values()
    );

    const isAdmin = isGroup && groupParticipants.some(
        (p: any) => {
            const id = (p.userId as any)?._id || (p.userId as any)?.id || (p.userId as any);
            const pIdStr = id?.toString();
            return pIdStr === currentUserId?.toString() && p.role === "admin";
        }
    );

    const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !chatId) return;

        try {
            setIsUploadingAvatar(true);
            const result = await uploadFile(file, { folder: 'group_avatars', resourceType: 'image' });
            const newAvatarUrl = result.secure_url;

            if (chatType === "announcement" && communityOfGroup?._id) {
                // Update community DP
                await updateCommunity(communityOfGroup._id, { avatar: newAvatarUrl });
                toast.success("Community display picture updated");
            } else {
                // Update group DP
                await updateConversation(chatId, { avatar: newAvatarUrl });
                toast.success("Group display picture updated");
            }
        } catch (error) {
            console.error("Failed to update group DP", error);
            toast.error("Failed to update display picture");
        } finally {
            setIsUploadingAvatar(false);
            // Reset input
            e.target.value = '';
        }
    };

    const handleSaveName = async () => {
        if (!chatId || !tempName.trim() || tempName === groupName) {
            setIsEditingName(false);
            return;
        }
        try {
            setIsUpdatingName(true);
            if (chatType === "announcement" && communityOfGroup?._id) {
                await updateCommunity(communityOfGroup._id, { name: tempName.trim() });
            } else {
                await updateConversation(chatId, { name: tempName.trim() });
            }
            setIsEditingName(false);
        } catch (error) {
            console.error("Failed to update name", error);
        } finally {
            setIsUpdatingName(false);
        }
    };

    const handleReport = async () => {
        if (!reportReason || !chatId) return;
        try {
            setIsSubmittingReport(true);
            const entityId = isGroup ? chatId : otherUserId;
            const entityType = isGroup ? 'conversation' : 'user';

            await reportEntity({
                reportedEntityType: entityType,
                reportedEntityId: entityId,
                reason: reportReason,
                description: reportDescription
            });
            setShowReportModal(false);
            setReportReason("");
            setReportDescription("");
        } catch (error) {
            console.error("Report failed", error);
        } finally {
            setIsSubmittingReport(false);
        }
    };

    const isUserParticipant = isGroup && groupParticipants.some(
        (p: any) => {
            const id = (p.userId as any)?._id || (p.userId as any)?.id || (p.userId as any);
            return id?.toString() === currentUserId?.toString();
        }
    );

    const handleLeaveGroup = async () => {
        if (!chatId || isLeavingGroup) return;
        try {
            setIsLeavingGroup(true);
            const success = await leaveGroup(chatId);
            if (success) {
                setShowLeaveModal(false);
                if (onClose) onClose();
            }
        } catch (error) {
            console.error("Leave group failed", error);
        } finally {
            setIsLeavingGroup(false);
        }
    };

    const handleDeleteGroup = async () => {
        if (!chatId || isDeletingGroup) return;
        try {
            setIsDeletingGroup(true);
            await deleteConversation(chatId);
            setShowDeleteModal(false);
            if (onClose) onClose();
        } catch (error) {
            console.error("Delete group failed", error);
        } finally {
            setIsDeletingGroup(false);
        }
    };

    const isThisUserBlocked = !!otherUserId && (blockedUsers?.some((id: any) => id?.toString() === otherUserId?.toString()) ?? false);

    const handleBlock = async () => {
        if (!otherUserId) return;
        try {
            setIsSubmittingBlock(true);
            const targetId = otherUserId;
            if (isThisUserBlocked) {
                await unblockUser(targetId);
            } else {
                await blockUser(targetId);
            }
            setShowBlockModal(false);
        } catch (error) {
            console.error("Block/Unblock failed", error);
        } finally {
            setIsSubmittingBlock(false);
        }
    };

    const handleSaveDescription = async () => {
        const currentDesc = (singleChat?.chat as any).description || "";
        if (!chatId || tempDesc.trim() === currentDesc) {
            setIsEditingDesc(false);
            return;
        }
        try {
            setIsUpdatingDesc(true);
            if (chatType === "announcement" && communityOfGroup?._id) {
                await updateCommunity(communityOfGroup._id, { description: tempDesc.trim() });
                toast.success("Community description updated");
            } else {
                await updateConversation(chatId, { description: tempDesc.trim() });
                toast.success("Group description updated");
            }
            setIsEditingDesc(false);
        } catch (error) {
            toast.error("Failed to update description");
        } finally {
            setIsUpdatingDesc(false);
        }
    };

    const myParticipant = (singleChat?.chat as any)?.participants?.find(
        (p: any) => (p.userId?._id?.toString() || p.userId?.toString()) === currentUserId?.toString()
    );
    const isMuted = myParticipant?.mutedUntil && new Date(myParticipant.mutedUntil) > new Date();

    const handleToggleMute = async () => {
        if (!chatId) return;
        if (isMuted) {
            await unmuteChat(chatId);
        } else {
            await muteChat(chatId, 0); // 0 = always mute
        }
    };

    // ── Content Mapping ──
    const activeView = (
        <AnimatePresence mode="wait" initial={false}>
            {viewMode === 'shared-content' ? (
                <motion.div
                    key="shared-content"
                    initial={{ x: "100%", opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    exit={{ x: "100%", opacity: 0 }}
                    transition={{ type: "spring", damping: 28, stiffness: 320 }}
                >
                    <SharedContentSubView
                        messages={messages}
                        onBack={() => setViewMode('main')}
                        onClose={() => {
                            if (onClose) onClose();
                            else router.back();
                        }}
                    />
                </motion.div>
            ) : viewMode === 'all-members' ? (
                <motion.div
                    key="all-members"
                    initial={{ x: "100%", opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    exit={{ x: "100%", opacity: 0 }}
                    transition={{ type: "spring", damping: 28, stiffness: 320 }}
                    className="flex flex-col h-full min-h-0 overflow-hidden"
                >
                    {/* Header */}
                    <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-100 shrink-0">
                        <button onClick={() => setViewMode('main')} className="p-2 rounded-full hover:bg-slate-100 transition-colors">
                            <ArrowLeft size={18} className="text-slate-600" />
                        </button>
                        <h3 className="font-black text-slate-900 text-[15px]">
                            {isAnnouncementGroup ? "Community Members" : "Participants"}
                            <span className="ml-2 text-slate-400 font-semibold text-sm">({groupParticipants.length})</span>
                        </h3>
                    </div>
                    {/* Full member list */}
                    <div 
                        className="flex-1 min-h-0 overflow-y-auto px-5 py-3 space-y-1 custom-scrollbar" 
                        data-lenis-prevent="true"
                        data-lenis-prevent-wheel="true"
                        onWheel={(e) => e.stopPropagation()}
                        onTouchMove={(e) => e.stopPropagation()}
                    >
                        {groupParticipants
                            .filter((p: any) => {
                                if (!isAnnouncementGroup || isAdmin) return true;
                                const pUserId = p.userId?._id || p.userId?.id || p.userId;
                                return pUserId?.toString() === currentUserId?.toString() || p.role === "admin";
                            })
                            .map((p: any, i: number) => {
                                const u = p.userId;
                                if (!u || typeof u !== "object") return null;
                                const rawMemberName = [u.firstName, u.lastName].filter(Boolean).join(" ") || u.name || "Member";
                                const name = rawMemberName.length > 40 ? rawMemberName.slice(0, 40) + "..." : rawMemberName;
                                const isMe = u._id === currentUserId;
                                const isOwner = communityOfGroup?.creatorId?.toString() === u._id?.toString();
                                return (
                                    <div key={u._id || i} className="flex items-center gap-3 p-2 rounded-[20px] hover:bg-slate-50 transition-colors">
                                        <div className="w-11 h-11 rounded-[16px] bg-slate-100 flex items-center justify-center overflow-hidden shrink-0">
                                            {u.avatar ? <img src={u.avatar} className="w-full h-full object-cover" referrerPolicy="no-referrer" /> : <span className="text-sm font-bold text-slate-500">{name.charAt(0)}</span>}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2">
                                                <p className="font-bold text-sm text-slate-900 truncate">{isMe ? "You" : name}</p>
                                                {isAnnouncementGroup && isOwner ? (
                                                    <span className="text-[9px] font-black uppercase tracking-widest text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">Community owner</span>
                                                ) : isAnnouncementGroup && p.role === 'admin' ? (
                                                    <span className="text-[9px] font-black uppercase tracking-widest text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-100">Community admin</span>
                                                ) : p.role === 'admin' ? (
                                                    <span className="text-[9px] font-black uppercase tracking-widest text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-100">Group Admin</span>
                                                ) : null}
                                            </div>
                                            <p className="text-[12px] text-slate-400 line-clamp-1">{u.bio || "FreelanceHub Member"}</p>
                                        </div>
                                        {isAdmin && !isMe && (
                                            <button
                                                onClick={async (e) => {
                                                    e.stopPropagation();
                                                    if (confirm(`Remove ${name} from this group?`)) {
                                                        setRemovingUserId(u._id);
                                                        await removeParticipant(chatId, u._id);
                                                        setRemovingUserId(null);
                                                    }
                                                }}
                                                disabled={removingUserId === u._id}
                                                className="p-2 rounded-xl text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors shrink-0 cursor-pointer"
                                                title="Remove participant"
                                            >
                                                {removingUserId === u._id ? (
                                                    <Loader2 size={16} className="animate-spin text-red-500" />
                                                ) : (
                                                    <UserX size={16} />
                                                )}
                                            </button>
                                        )}
                                    </div>
                                );
                            })}
                    </div>
                </motion.div>
            ) : addingParticipants ? (
                <motion.div
                    key="adding-participants"
                    initial={{ x: "100%", opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    exit={{ x: "100%", opacity: 0 }}
                    transition={{ type: "spring", damping: 28, stiffness: 320 }}
                >
                    <AddParticipantsPanel
                        chatId={chatId}
                        existingParticipantIds={groupParticipants.map((p: any) => {
                            const u = p.userId;
                            return (typeof u === "object" ? u._id : u)?.toString?.() ?? "";
                        })}
                        onBack={() => setAddingParticipants(false)}
                        onDone={() => setAddingParticipants(false)}
                    />
                </motion.div>
            ) : (
                <motion.div
                    key="main-info"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex flex-col max-h-[78vh] bg-white font-outfit"
                    data-lenis-prevent
                >
                    {/* Header */}
                    <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-white shrink-0">
                        <h2 className="font-bold text-slate-900 text-[15px]">{isGroup ? (isAnnouncementGroup ? 'Community Info' : 'Group Info') : 'Contact Info'}</h2>
                        <button
                            onClick={() => {
                                if (onClose) onClose();
                                else router.back();
                            }}
                            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-slate-100 transition-colors cursor-pointer"
                        >
                            <X size={18} className="text-slate-500" />
                        </button>
                    </div>

                    {/* Scrollable Body */}
                    <div className="overflow-y-auto flex-1 custom-scrollbar pb-6" data-lenis-prevent="true">
                        {/* Hero Section */}
                        <div className="flex flex-col items-center pt-7 pb-5 px-6">
                            <div className="relative mb-4">
                                {isGroup ? (
                                    isAnnouncementGroup ? (
                                        <div className="relative w-24 h-24 shrink-0 rounded-[28px] bg-blue-100 flex items-center justify-center text-blue-600 overflow-hidden">
                                            {communityOfGroup?.avatar ? (
                                                <img src={communityOfGroup.avatar} alt="Announcements" className="w-full h-full object-cover" />
                                            ) : (
                                                <Megaphone size={48} className="text-blue-600" />
                                            )}
                                        </div>
                                    ) : (singleChat?.chat as any)?.avatar ? (
                                        <div className="relative w-24 h-24 shrink-0 rounded-[28px] bg-slate-200 overflow-hidden">
                                            <img src={(singleChat?.chat as any).avatar} alt={groupName} className="w-full h-full object-cover" />
                                        </div>
                                    ) : (
                                        <GroupAvatarCollage participants={groupParticipants} size={96} className="rounded-[28px]" />
                                    )
                                ) : (
                                    <div className="p-[3.5px] rounded-[32px] bg-linear-to-br from-violet-500 via-blue-500 to-indigo-400">
                                        <div className="w-24 h-24 rounded-[28px] bg-slate-200 flex items-center justify-center overflow-hidden border-2 border-white">
                                            {user?.avatar ? <img src={user.avatar} className="w-full h-full object-cover" referrerPolicy="no-referrer" /> : <span className="text-3xl font-bold text-slate-500">{initial}</span>}
                                        </div>
                                    </div>
                                )}

                                {isGroup && (
                                    <>
                                        <input
                                            type="file"
                                            id="group-avatar-input"
                                            className="hidden"
                                            accept="image/*"
                                            onChange={handleAvatarChange}
                                            disabled={isUploadingAvatar}
                                        />
                                        <label
                                            htmlFor="group-avatar-input"
                                            className={cn(
                                                "absolute -bottom-1 -right-1 w-9 h-9 rounded-full bg-[#1E62FF] text-white flex items-center justify-center cursor-pointer shadow-md hover:bg-blue-700 hover:scale-105 transition-all border-[2.5px] border-white z-20",
                                                isUploadingAvatar && "opacity-80 cursor-wait"
                                            )}
                                            title="Change group photo"
                                        >
                                            {isUploadingAvatar ? (
                                                <Loader2 size={16} className="animate-spin text-white" />
                                            ) : (
                                                <Camera size={16} className="text-white stroke-[2.2]" />
                                            )}
                                        </label>
                                    </>
                                )}

                                {!isGroup && isOnline && <span className="absolute bottom-[2px] right-[2px] w-[18px] h-[18px] rounded-full bg-emerald-500 border-[2.5px] border-white shadow-sm z-10" />}
                            </div>
                            <div className="flex flex-col items-center">
                                {isEditingName ? (
                                    <div className="flex items-center gap-2 px-6">
                                        <input
                                            autoFocus
                                            value={tempName}
                                            onChange={(e) => setTempName(e.target.value)}
                                            onKeyDown={(e) => e.key === 'Enter' && handleSaveName()}
                                            className="text-xl font-black text-slate-900 bg-transparent border-b-2 border-blue-500 outline-none text-center w-full max-w-[240px] py-1.5 leading-relaxed"
                                            disabled={isUpdatingName}
                                        />
                                        {isUpdatingName ? <Loader2 size={16} className="animate-spin text-blue-500" /> : <button onClick={handleSaveName} className="text-blue-600 font-bold text-sm">Save</button>}
                                    </div>
                                ) : (
                                    <div className="flex flex-col items-center gap-1">
                                        <div className="flex items-center gap-2">
                                            <h3 className="text-xl font-black text-slate-900 text-center wrap-break-word py-1 leading-relaxed">
                                                {isGroup ? groupName : fullName}
                                            </h3>
                                            {isGroup && isAdmin && (
                                                <button
                                                    onClick={() => { setTempName(groupName); setIsEditingName(true); }}
                                                    className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-blue-500 transition-colors cursor-pointer shrink-0"
                                                >
                                                    <Pencil size={14} />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                )}
                                <p className="text-sm font-medium text-slate-500 mt-1 text-center">
                                    {isGroup
                                        ? (!isAnnouncementGroup || isAdmin ? `${groupParticipants.length} members` : "Community")
                                        : headline}
                                </p>

                                {isAnnouncementGroup && communityOfGroup?.creatorId && (
                                    <p className="text-[12px] text-slate-400 mt-2 text-center px-4 leading-relaxed">
                                        Created by {(() => {
                                            const creator = groupParticipants.find(p => (p.userId?._id || p.userId?.id || p.userId)?.toString() === communityOfGroup.creatorId.toString());
                                            return creator?.userId ? ([creator.userId.firstName, creator.userId.lastName].filter(Boolean).join(" ") || creator.userId.name || "Community Creator") : "Community Creator";
                                        })()}
                                        {communityOfGroup?.createdAt && `, ${new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(communityOfGroup.createdAt))}`}
                                    </p>
                                )}
                            </div>
                        </div>

                        {isAnnouncementGroup && communityOfGroup?.groups && (
                            <div className="px-5 mb-6">
                                <button className="w-full flex items-center justify-between p-4 rounded-2xl hover:bg-slate-50 transition-colors group">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500">
                                            <Users size={20} />
                                        </div>
                                        <span className="font-bold text-slate-800">View groups ({communityOfGroup.groups.length})</span>
                                    </div>
                                    <ChevronRight size={18} className="text-slate-400 group-hover:translate-x-1 transition-transform" />
                                </button>
                            </div>
                        )}

                        {/* Description Section for Groups */}
                        {isGroup && (
                            <div className="px-5 mb-6">
                                <div className="flex items-center justify-between mb-2">
                                    <p className="text-[11px] font-black uppercase tracking-widest text-slate-400">
                                        {chatType === "announcement" ? "Community Description" : "Group Description"}
                                    </p>
                                    {isAdmin && !isEditingDesc && (
                                        <button onClick={() => { setTempDesc((singleChat?.chat as any).description || ""); setIsEditingDesc(true); }} className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-blue-500">
                                            <Pencil size={12} />
                                        </button>
                                    )}
                                    {isEditingDesc && (
                                        <button
                                            onClick={handleSaveDescription}
                                            className="text-[10px] font-bold text-blue-600 uppercase hover:underline"
                                        >
                                            {isUpdatingDesc ? "Saving..." : "Save"}
                                        </button>
                                    )}
                                </div>
                                {isEditingDesc ? (
                                    <textarea
                                        autoFocus
                                        value={tempDesc}
                                        onChange={(e) => setTempDesc(e.target.value)}
                                        placeholder={chatType === "announcement" ? "Add community description..." : "Add group description..."}
                                        className="w-full bg-transparent text-sm text-slate-700 outline-none resize-none min-h-[60px]"
                                        disabled={isUpdatingDesc}
                                    />
                                ) : (
                                    <p className={cn(
                                        "text-sm font-medium leading-relaxed",
                                        (singleChat?.chat as any).description ? "text-slate-700" : "text-slate-400 italic"
                                    )}>
                                        {(singleChat?.chat as any).description || "No description set"}
                                    </p>
                                )}
                            </div>
                        )}

                        {/* Action Buttons Row */}
                        <div className="relative flex items-center justify-center px-5 pb-5 min-h-[80px]">
                            <AnimatePresence mode="wait">
                                {!searchExpanded ? (
                                    /* ── Normal button row ── */
                                    <motion.div
                                        key="action-row"
                                        initial={{ opacity: 0, scale: 0.9 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.9 }}
                                        transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
                                        className="flex items-center justify-center gap-6"
                                    >
                                        {chatType !== "announcement" && (
                                            <>
                                                <ActionBtn icon={Phone} label="Audio" onClick={() => handlePerformCall(false)} />
                                                <ActionBtn icon={Video} label="Video" onClick={() => handlePerformCall(true)} />
                                            </>
                                        )}
                                        {chatType !== "announcement" && (
                                            <ActionBtn
                                                icon={Search}
                                                label="Search"
                                                onClick={() => {
                                                    setSearchExpanded(true);
                                                    setTimeout(() => searchInputRef.current?.focus(), 180);
                                                }}
                                            />
                                        )}
                                        <ActionBtn 
                                            icon={isMuted ? Bell : BellOff} 
                                            label={isMuted ? "Unmute" : "Mute"} 
                                            onClick={handleToggleMute}
                                        />
                                    </motion.div>
                                ) : (
                                    /* ── Expanded search input ── */
                                    <motion.div
                                        key="search-bar"
                                        initial={{ opacity: 0, scaleX: 0.6, y: 6 }}
                                        animate={{ opacity: 1, scaleX: 1, y: 0 }}
                                        exit={{ opacity: 0, scaleX: 0.6, y: 6 }}
                                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                                        className="w-full flex items-center gap-2.5 bg-blue-50 border-2 border-blue-200 rounded-2xl px-4 py-3 shadow-sm shadow-blue-100"
                                        style={{ originX: 0.5 }}
                                    >
                                        <Search size={16} className="text-blue-400 shrink-0" />
                                        <input
                                            ref={searchInputRef}
                                            type="text"
                                            value={infoSearchQuery}
                                            onChange={e => setInfoSearchQuery(e.target.value)}
                                            onKeyDown={e => {
                                                if (e.key === "Escape") {
                                                    setSearchExpanded(false);
                                                    setInfoSearchQuery("");
                                                }
                                            }}
                                            placeholder="Search participants or media..."
                                            className="flex-1 bg-transparent text-[14px] font-medium text-slate-800 placeholder-slate-400 outline-none min-w-0"
                                        />
                                        {infoSearchQuery && (
                                            <button
                                                onClick={() => setInfoSearchQuery("")}
                                                className="shrink-0 w-5 h-5 rounded-full bg-slate-300 hover:bg-slate-400 flex items-center justify-center transition-colors"
                                            >
                                                <X size={11} className="text-white" />
                                            </button>
                                        )}
                                        <button
                                            onClick={() => { setSearchExpanded(false); setInfoSearchQuery(""); }}
                                            className="shrink-0 text-[13px] font-bold text-blue-400 hover:text-blue-600 transition-colors ml-1"
                                        >
                                            Cancel
                                        </button>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>

                        {/* Inline search results — shown below the action row when searching */}
                        <AnimatePresence>
                            {searchExpanded && infoSearchQuery.trim() && (() => {
                                const q = infoSearchQuery.toLowerCase();

                                const matchedParticipants = groupParticipants.filter((p: any) => {
                                    const u = p.userId;
                                    if (!u || typeof u !== "object") return false;
                                    const name = [u.firstName, u.lastName].filter(Boolean).join(" ") || u.name || "";
                                    return name.toLowerCase().includes(q);
                                });

                                const searchMedia = messages
                                    .flatMap((m: any) => (Array.isArray(m.attachments) ? m.attachments : []))
                                    .map(normalizeAttachment)
                                    .filter((a) => ['image', 'video', 'audio'].includes(a.type) && a.url && a.url.toLowerCase().includes(q));

                                const hasResults = matchedParticipants.length > 0 || searchMedia.length > 0;

                                return (
                                    <motion.div
                                        key="search-results"
                                        initial={{ opacity: 0, y: -6 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -6 }}
                                        transition={{ duration: 0.2 }}
                                        className="px-5 pb-4 space-y-3"
                                    >
                                        {matchedParticipants.length > 0 && (
                                            <div>
                                                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 px-1">Participants</p>
                                                <div className="space-y-1">
                                                    {matchedParticipants.map((p: any, i: number) => {
                                                        const u = p.userId;
                                                        const name = [u.firstName, u.lastName].filter(Boolean).join(" ") || u.name || "Member";
                                                        const isMe = u._id === currentUserId;
                                                        return (
                                                            <div key={u._id || i} className="flex items-center gap-3 px-2 py-2 rounded-2xl hover:bg-slate-50 transition-colors">
                                                                <div className="w-10 h-10 rounded-[14px] bg-blue-50 flex items-center justify-center overflow-hidden shrink-0">
                                                                    {u.avatar
                                                                        ? <img src={u.avatar} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                                                        : <span className="text-sm font-bold text-blue-600">{name.charAt(0)}</span>}
                                                                </div>
                                                                <div className="flex-1 min-w-0">
                                                                    <p className="font-bold text-[13px] text-slate-900 truncate">{isMe ? "You" : name}</p>
                                                                    <p className="text-[11px] text-slate-400 truncate">{u.bio || "FreelanceHub Member"}</p>
                                                                </div>
                                                                {p.role === "admin" && <span className="text-[9px] font-black uppercase tracking-widest text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-100 shrink-0">Admin</span>}
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        )}

                                        {searchMedia.length > 0 && (
                                            <div>
                                                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 px-1">Shared Media</p>
                                                <div className="grid grid-cols-3 gap-2">
                                                    {searchMedia.slice(0, 6).map((media, i) => (
                                                        <a key={i} href={media.url} target="_blank" rel="noreferrer"
                                                            className="aspect-square rounded-xl overflow-hidden bg-slate-100 border border-slate-100 shadow-sm group"
                                                        >
                                                            <img src={media.url} alt={`media-${i}`} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300" />
                                                        </a>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {!hasResults && (
                                            <div className="flex flex-col items-center justify-center py-6 gap-2 text-slate-400">
                                                <Search size={22} strokeWidth={1.5} />
                                                <p className="text-[13px] font-medium">No results found</p>
                                            </div>
                                        )}
                                    </motion.div>
                                );
                            })()}
                        </AnimatePresence>
                        {/* Add Participants - Only for non-announcement groups */}
                        {isGroup && chatType !== "announcement" && (
                            <div className="px-5 pb-6">
                                <p className="text-[11px] font-black uppercase tracking-widest text-slate-900 mb-3">Add Participants</p>
                                <div className="flex items-center gap-2">
                                    <button onClick={() => setAddingParticipants(true)} className="w-11 h-11 rounded-full border-2 border-dashed border-slate-300 flex items-center justify-center text-slate-400 hover:border-blue-400 hover:text-blue-500 transition-colors shrink-0">
                                        <Plus size={18} />
                                    </button>
                                    <div className="flex -space-x-3">
                                        {groupParticipants.slice(0, 4).map((p: any, i: number) => {
                                            const u = p.userId;
                                            const name = typeof u === 'object' ? ([u.firstName, u.lastName].filter(Boolean).join(" ") || u.name || "?") : "?";
                                            return (
                                                <div key={i} className="w-11 h-11 rounded-[16px] border-2 border-white overflow-hidden bg-blue-100 flex items-center justify-center shrink-0 text-blue-600 font-bold">
                                                    {typeof u === 'object' && u.avatar ? <img src={u.avatar} className="w-full h-full object-cover" referrerPolicy="no-referrer" /> : <span className="text-xs">{name.charAt(0)}</span>}
                                                </div>
                                            );
                                        })}
                                        {groupParticipants.length > 4 && <div className="w-11 h-11 rounded-[16px] border-2 border-white bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-500">+{groupParticipants.length - 4}</div>}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Details */}
                        {!isGroup && email && (
                            <div className="px-5 pb-5">
                                <div className="flex items-center gap-4 p-5 rounded-[32px] bg-slate-50 border border-slate-100">
                                    <div className="w-10 h-10 rounded-[14px] bg-blue-50 flex items-center justify-center shrink-0 text-blue-500"><Mail size={18} /></div>
                                    <div>
                                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Email</p>
                                        <p className="text-sm font-bold text-slate-800 mt-0.5">{email}</p>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Shared Media Section */}
                        <SharedMediaSection messages={messages} onSeeAll={() => setViewMode('shared-content')} />

                        {isGroup && (
                            <div className="px-5 pb-5">
                                <div className="flex items-center justify-between mb-2">
                                    <p className="text-[11px] font-black uppercase tracking-widest text-slate-900 flex items-center gap-1.5">
                                        {isAnnouncementGroup ? "Community members" : "Participants"}
                                        {(!isAnnouncementGroup || isAdmin) && (
                                            <span className="bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded-md text-[9px] font-bold tracking-normal">
                                                {groupParticipants.length}
                                            </span>
                                        )}
                                    </p>
                                </div>
                                <div className="space-y-1">
                                    {(() => {
                                        const filtered = groupParticipants.filter((p: any) => {
                                            if (!isAnnouncementGroup || isAdmin) return true;
                                            const pUserId = p.userId?._id || p.userId?.id || p.userId;
                                            return pUserId?.toString() === currentUserId?.toString() || p.role === "admin";
                                        });
                                        const visible = filtered.slice(0, MEMBERS_PREVIEW_COUNT);
                                        const hasMore = filtered.length > MEMBERS_PREVIEW_COUNT;

                                        return (
                                            <>
                                                {visible.map((p: any, i: number) => {
                                                    const u = p.userId;
                                                    if (!u || typeof u !== "object") return null;
                                                    const rawMemberName = [u.firstName, u.lastName].filter(Boolean).join(" ") || u.name || "Member";
                                                    const name = rawMemberName.length > 40 ? rawMemberName.slice(0, 40) + "..." : rawMemberName;
                                                    const isMe = u._id === currentUserId;
                                                    const isOwner = communityOfGroup?.creatorId?.toString() === u._id?.toString();

                                                    return (
                                                        <div key={u._id || i} className="flex items-center gap-3 p-2 rounded-[20px] hover:bg-slate-50 transition-colors">
                                                            <div className="w-11 h-11 rounded-[16px] bg-slate-100 flex items-center justify-center overflow-hidden shrink-0">
                                                                {u.avatar ? <img src={u.avatar} className="w-full h-full object-cover" referrerPolicy="no-referrer" /> : <span className="text-sm font-bold text-slate-500">{name.charAt(0)}</span>}
                                                            </div>
                                                            <div className="flex-1 min-w-0">
                                                                <div className="flex items-center gap-2">
                                                                    <p className="font-bold text-sm text-slate-900 truncate">{isMe ? "You" : name}</p>
                                                                    {isAnnouncementGroup && isOwner ? (
                                                                        <span className="text-[9px] font-black uppercase tracking-widest text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">Community owner</span>
                                                                    ) : isAnnouncementGroup && p.role === 'admin' ? (
                                                                        <span className="text-[9px] font-black uppercase tracking-widest text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-100">Community admin</span>
                                                                    ) : p.role === 'admin' ? (
                                                                        <span className="text-[9px] font-black uppercase tracking-widest text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-100">Group Admin</span>
                                                                    ) : null}
                                                                </div>
                                                                <p className="text-[12px] text-slate-400 line-clamp-1">{u.bio || "FreelanceHub Member"}</p>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                                {/* Show 'See all' only for admins in announcement groups, or for all members in regular groups */}
                                                {hasMore && (!isAnnouncementGroup || isAdmin) && (
                                                    <button
                                                        onClick={() => setViewMode('all-members')}
                                                        className="w-full mt-2 py-2.5 rounded-2xl text-[13px] font-bold text-blue-600 bg-blue-50 hover:bg-blue-100 transition-colors"
                                                    >
                                                        See all {groupParticipants.length} {isAnnouncementGroup ? "community members" : "participants"}
                                                    </button>
                                                )}
                                                {/* Restriction message for non-admin announcement group members */}
                                                {isAnnouncementGroup && !isAdmin && (
                                                    <p className="text-center text-[13px] text-slate-400 font-medium pt-3 pb-1">
                                                        Only community admins can see all members
                                                    </p>
                                                )}
                                            </>
                                        );
                                    })()}
                                </div>

                            </div>
                        )}

                        {/* Footer Actions */}
                        <div className="mx-5 border-t border-slate-100 my-4" />
                        <div className="px-5 space-y-3">
                            {isGroup ? (
                                <>
                                    {isUserParticipant ? (
                                        <button
                                            onClick={() => setShowLeaveModal(true)}
                                            className="w-full py-4 rounded-2xl bg-red-50 text-red-500 font-bold text-sm flex items-center justify-center gap-2 hover:bg-red-100 transition-colors cursor-pointer group"
                                        >
                                            <LogOut size={16} className="group-hover:-translate-x-1 transition-transform" /> {isAnnouncementGroup ? "Exit community" : "Leave Group"}
                                        </button>
                                    ) : (
                                        <button
                                            onClick={() => setShowDeleteModal(true)}
                                            className="w-full py-4 rounded-2xl bg-red-50 text-red-500 font-bold text-sm flex items-center justify-center gap-2 hover:bg-red-100 transition-colors cursor-pointer group"
                                        >
                                            <Trash2 size={16} className="group-hover:scale-110 transition-transform" /> Delete Group
                                        </button>
                                    )}
                                    <button
                                        onClick={() => {
                                            setReportReason("");
                                            setReportDescription("");
                                            setShowReportModal(true);
                                        }}
                                        className="w-full py-4 rounded-2xl bg-red-50 text-red-500 font-bold text-sm flex items-center justify-center gap-2 hover:bg-red-100 transition-colors cursor-pointer"
                                    >
                                        <Flag size={16} /> Report {chatType === "community_group" || chatType === "announcement" ? "Community" : "Group"}
                                    </button>
                                </>
                            ) : (
                                <>
                                    <button
                                        onClick={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            setShowBlockModal(true);
                                        }}
                                        className="w-full py-4 rounded-2xl bg-red-50 text-red-500 font-bold text-sm flex items-center justify-center gap-2 hover:bg-red-100 transition-colors cursor-pointer"
                                    >
                                        <ShieldX size={16} /> {isThisUserBlocked ? "Unblock Contact" : "Block Contact"}
                                    </button>
                                    <button
                                        onClick={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            setReportReason("");
                                            setReportDescription("");
                                            setShowReportModal(true);
                                        }}
                                        className="w-full py-4 rounded-2xl bg-red-50 text-red-500 font-bold text-sm flex items-center justify-center gap-2 hover:bg-red-100 transition-colors cursor-pointer"
                                    >
                                        <Flag size={16} /> Report Contact
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                </motion.div>
            )
            }
        </AnimatePresence >
    );

    const modalsContent = (
        <>
            {/* Leave Group Modal */}
            {mounted && typeof document !== 'undefined' && createPortal(
                <AnimatePresence>
                    {showLeaveModal && (
                        <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4">
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowLeaveModal(false)} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
                            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="relative w-full max-w-md bg-white rounded-[32px] shadow-2xl overflow-hidden border border-slate-100 flex flex-col p-6 space-y-4">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-xl font-bold text-slate-900">{isAnnouncementGroup ? "Exit Community" : "Leave Group"}</h3>
                                    <button onClick={() => setShowLeaveModal(false)} className="p-2 hover:bg-slate-100 rounded-full cursor-pointer">
                                        <X size={20} />
                                    </button>
                                </div>
                                <p className="text-slate-600 text-sm font-medium">
                                    Are you sure you want to {isAnnouncementGroup ? "exit this community" : "leave this group"}? You will no longer receive messages or updates from this conversation.
                                </p>
                                <div className="flex justify-end gap-3 pt-2">
                                    <button onClick={() => setShowLeaveModal(false)} className="px-6 py-2.5 rounded-full font-bold text-slate-600 hover:bg-slate-50 transition-all cursor-pointer">
                                        Cancel
                                    </button>
                                    <button
                                        onClick={handleLeaveGroup}
                                        disabled={isLeavingGroup}
                                        className="px-6 py-2.5 rounded-full font-bold text-white bg-red-500 hover:bg-red-600 transition-all cursor-pointer disabled:opacity-50 flex items-center gap-2"
                                    >
                                        {isLeavingGroup ? (
                                            <>
                                                <Loader2 size={16} className="animate-spin" /> Leaving...
                                            </>
                                        ) : (
                                            isAnnouncementGroup ? "Exit Community" : "Leave Group"
                                        )}
                                    </button>
                                </div>
                            </motion.div>
                        </div>
                    )}
                </AnimatePresence>,
                document.body
            )}

            {/* Delete Group Modal */}
            {mounted && typeof document !== 'undefined' && createPortal(
                <AnimatePresence>
                    {showDeleteModal && (
                        <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4">
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowDeleteModal(false)} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
                            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="relative w-full max-w-md bg-white rounded-[32px] shadow-2xl overflow-hidden border border-slate-100 flex flex-col p-6 space-y-4">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-xl font-bold text-slate-900">Delete Group</h3>
                                    <button onClick={() => setShowDeleteModal(false)} className="p-2 hover:bg-slate-100 rounded-full cursor-pointer">
                                        <X size={20} />
                                    </button>
                                </div>
                                <p className="text-slate-600 text-sm font-medium">
                                    Are you sure you want to delete this group chat? This will remove it from your chat list.
                                </p>
                                <div className="flex justify-end gap-3 pt-2">
                                    <button onClick={() => setShowDeleteModal(false)} className="px-6 py-2.5 rounded-full font-bold text-slate-600 hover:bg-slate-50 transition-all cursor-pointer">
                                        Cancel
                                    </button>
                                    <button
                                        onClick={handleDeleteGroup}
                                        disabled={isDeletingGroup}
                                        className="px-6 py-2.5 rounded-full font-bold text-white bg-red-500 hover:bg-red-600 transition-all cursor-pointer disabled:opacity-50 flex items-center gap-2"
                                    >
                                        {isDeletingGroup ? (
                                            <>
                                                <Loader2 size={16} className="animate-spin" /> Deleting...
                                            </>
                                        ) : (
                                            "Delete Group"
                                        )}
                                    </button>
                                </div>
                            </motion.div>
                        </div>
                    )}
                </AnimatePresence>,
                document.body
            )}

            {/* Report Modal */}
            {mounted && typeof document !== 'undefined' && createPortal(
                <AnimatePresence>
                    {showReportModal && (
                        <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4">
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowReportModal(false)} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
                        <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="relative w-full max-w-md bg-white rounded-[32px] shadow-2xl overflow-hidden border border-slate-100 flex flex-col">
                            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                                <h3 className="text-xl font-bold text-slate-900">Report {isGroup ? (chatType === "community_group" || chatType === "announcement" ? "Community" : "Group") : "User"}</h3>
                                <button onClick={() => setShowReportModal(false)} className="p-2 hover:bg-slate-100 rounded-full">
                                    <X size={20} />
                                </button>
                            </div>
                            <div className="p-6 space-y-4">
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold text-slate-500">Reason</label>
                                    <div className="relative">
                                        <select
                                            value={reportReason}
                                            onChange={(e) => setReportReason(e.target.value)}
                                            className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-4 py-3 pr-10 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all font-medium appearance-none cursor-pointer"
                                        >
                                            <option value="">Select a reason</option>
                                            <option value="Spam">Spam</option>
                                            <option value="Harassment">Harassment</option>
                                            <option value="Inappropriate Content">Inappropriate Content</option>
                                            <option value="Hate Speech">Hate Speech</option>
                                            <option value="Other">Other</option>
                                        </select>
                                        <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                                            <ChevronDown size={18} />
                                        </div>
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold text-slate-500">Description (Optional)</label>
                                    <textarea
                                        value={reportDescription}
                                        onChange={(e) => setReportDescription(e.target.value)}
                                        placeholder="Provide more details about the issue..."
                                        className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-4 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all min-h-[120px] resize-none font-medium"
                                    />
                                </div>
                            </div>
                            <div className="p-6 border-t border-slate-100 flex justify-end gap-3">
                                <button onClick={() => setShowReportModal(false)} className="px-6 py-2.5 rounded-full font-bold text-slate-600 hover:bg-slate-50 transition-all">Cancel</button>
                                <button
                                    onClick={handleReport}
                                    disabled={!reportReason || isSubmittingReport}
                                    className="px-8 py-2.5 rounded-full font-bold bg-red-500 text-white shadow-lg shadow-red-500/20 active:scale-95 transition-all disabled:opacity-30 disabled:pointer-events-none flex items-center gap-2"
                                >
                                    {isSubmittingReport ? <Loader2 size={18} className="animate-spin" /> : "Submit Report"}
                                </button>
                            </div>
                        </motion.div>
                        </div>
                    )}
                </AnimatePresence>,
                document.body
            )}

            {/* Block Modal */}
            {mounted && typeof document !== 'undefined' && createPortal(
                <AnimatePresence>
                    {showBlockModal && (
                        <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4">
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowBlockModal(false)} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
                        <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="relative w-full max-w-sm bg-white rounded-[32px] shadow-2xl overflow-hidden border border-slate-100 flex flex-col text-center">
                            <div className="p-8 space-y-4">
                                <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-2">
                                    <ShieldX size={32} className="text-red-500" />
                                </div>
                                <h3 className="text-xl font-bold text-slate-900">{isThisUserBlocked ? "Unblock" : "Block"} {fullName}?</h3>
                                <p className="text-slate-500 leading-relaxed font-medium">
                                    {isThisUserBlocked
                                        ? "You will be able to receive messages and calls from this user again."
                                        : "Blocked contacts will no longer be able to send you messages. This action is irreversible unless you unblock them."
                                    }
                                </p>
                            </div>
                            <div className="p-6 border-t border-slate-100 flex flex-col gap-2">
                                <button
                                    onClick={handleBlock}
                                    disabled={isSubmittingBlock}
                                    className="w-full py-3.5 rounded-2xl font-bold bg-red-500 text-white shadow-lg shadow-red-500/20 active:scale-95 transition-all flex items-center justify-center gap-2"
                                >
                                    {isSubmittingBlock ? <Loader2 size={20} className="animate-spin" /> : `${isThisUserBlocked ? "Unblock" : "Block"} ${fullName}`}
                                </button>
                                <button onClick={() => setShowBlockModal(false)} className="w-full py-3.5 rounded-2xl font-bold text-slate-600 hover:bg-slate-50 transition-all">Cancel</button>
                            </div>
                        </motion.div>
                        </div>
                    )}
                </AnimatePresence>,
                document.body
            )}
        </>
    );

    if (asModal) {
        if (!mounted) return null;
        return createPortal(
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[99999] flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm"
                data-lenis-prevent="true"
                data-lenis-prevent-wheel="true"
                onWheel={(e) => e.stopPropagation()}
                onTouchMove={(e) => e.stopPropagation()}
                onClick={(e) => {
                    if (e.target === e.currentTarget) {
                        if (onClose) onClose();
                        else router.back();
                    }
                }}
            >
                <motion.div
                    initial={{ y: 80, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: 60, opacity: 0 }}
                    transition={{ type: "spring", damping: 24, stiffness: 300 }}
                    className="bg-white rounded-2xl shadow-2xl w-full max-w-md h-[72vh] max-h-[620px] min-h-[360px] overflow-hidden flex flex-col min-h-0"
                    data-lenis-prevent="true"
                    data-lenis-prevent-wheel="true"
                    onWheel={(e) => e.stopPropagation()}
                    onTouchMove={(e) => e.stopPropagation()}
                    onClick={(e) => e.stopPropagation()}
                >
                    {activeView}
                </motion.div>
                {modalsContent}
            </motion.div>,
            document.body
        );
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
            <div className="bg-white rounded-3xl shadow-xl w-full max-w-xl overflow-hidden">
                {activeView}
            </div>
            {modalsContent}
        </div>
    );
}
