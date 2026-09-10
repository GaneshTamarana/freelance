'use client';

import React, { useState, useEffect } from 'react';
import { useDebounceValue } from 'usehooks-ts';
// import { motion, AnimatePresence } from 'framer-motion';
const motion = {
  div: ({ initial, animate, exit, transition, layoutId, layout, whileHover, whileTap, variants, style, ...props }: any) => <div style={style} {...props} />,
  span: ({ initial, animate, exit, transition, layoutId, layout, whileHover, whileTap, variants, style, ...props }: any) => <span style={style} {...props} />,
  button: ({ initial, animate, exit, transition, layoutId, layout, whileHover, whileTap, variants, style, ...props }: any) => <button style={style} {...props} />,
};
const AnimatePresence = ({ children }: any) => <>{children}</>;
import { X, Search, Send, Loader2, CheckCircle2, Link as LinkIcon, Check as CheckIcon, MessageCircle, Twitter, Facebook, Mail, MoreHorizontal } from 'lucide-react';
import { useSocial } from '@/hooks/social/useSocial';
import { useChat } from '@/hooks/chat/useChat';
import { useSession } from 'next-auth/react';
import { toast } from 'sonner';

interface ShareModalProps {
    isOpen: boolean;
    onClose: () => void;
    item: any;
    type?: 'post' | 'course' | 'job' | 'gig' | 'story' | 'profile';
    customUrl?: string;
}

const ShareModal: React.FC<ShareModalProps> = ({ isOpen, onClose, item, type = 'post', customUrl }) => {
    const { data: session } = useSession();
    const currentUserId = session?.user?.id;
    
    const [mounted, setMounted] = useState(false);
    const [shareUrl, setShareUrl] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [debouncedSearchQuery] = useDebounceValue(searchQuery, 400);
    const [isSearching, setIsSearching] = useState(false);
    const [followedUsers, setFollowedUsers] = useState<any[]>([]);
    const [searchResults, setSearchResults] = useState<any[]>([]);
    const [isLoadingFollowed, setIsLoadingFollowed] = useState(false);
    const [selectedUsers, setSelectedUsers] = useState<Set<string>>(new Set());
    const [isSending, setIsSending] = useState(false);
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (mounted && item) {
            if (customUrl) {
                setShareUrl(customUrl);
            } else if (item._id) {
                const url = type === 'course' 
                    ? `${window.location.origin}/dashboard/courses/${item._id}`
                    : type === 'job'
                        ? `${window.location.origin}/dashboard/jobs/${item._id}`
                        : type === 'gig'
                            ? `${window.location.origin}/service/${item._id}`
                            : type === 'story'
                                ? `${window.location.origin}/?story=${item._id}`
                                : type === 'profile'
                                    ? `${window.location.origin}/freelancer/${item._id}`
                                    : `${window.location.origin}/?post=${item._id}`;
                setShareUrl(url);
            }
        }
    }, [mounted, item, type, customUrl]);

    const handleCopyLink = async () => {
        try {
            await navigator.clipboard.writeText(shareUrl);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch (err) {
            console.error('Failed to copy link', err);
        }
    };

    const shareApps = [
        {
            name: 'WhatsApp',
            bg: 'bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/15',
            icon: MessageCircle,
            href: `https://wa.me/?text=${encodeURIComponent('Check this out: ' + shareUrl)}`,
        },
        {
            name: 'Telegram',
            bg: 'bg-sky-500/10 text-sky-500 hover:bg-sky-500/15',
            icon: Send,
            href: `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent('Check this out')}`,
        },
        {
            name: 'Twitter',
            bg: 'bg-neutral-900/10 text-neutral-900 hover:bg-neutral-900/15',
            icon: Twitter,
            href: `https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}`,
        },
        {
            name: 'Facebook',
            bg: 'bg-blue-600/10 text-blue-600 hover:bg-blue-600/15',
            icon: Facebook,
            href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
        },
        {
            name: 'Email',
            bg: 'bg-neutral-500/10 text-neutral-600 hover:bg-neutral-500/15',
            icon: Mail,
            href: `mailto:?subject=Check this out&body=${encodeURIComponent(shareUrl)}`,
        },
        {
            name: 'More',
            bg: 'bg-neutral-500/10 text-neutral-500 hover:bg-neutral-500/15',
            icon: MoreHorizontal,
            onClick: async () => {
                if (navigator.share) {
                    await navigator.share({ 
                        title: 'Check this out', 
                        url: shareUrl 
                    }).catch(() => {});
                }
            },
        },
    ];

    const fetchFollowing = useSocial((s) => s.fetchFollowing);
    const searchUsers = useChat((s) => s.searchUsers);
    const createChat = useChat((s) => s.createChat);
    const sendMessage = useChat((s) => s.sendMessage);

    useEffect(() => {
        if (isOpen && currentUserId) {
            loadInitialUsers();
        }
    }, [isOpen, currentUserId]);

    const loadInitialUsers = async () => {
        setIsLoadingFollowed(true);
        try {
            const data = await fetchFollowing(currentUserId!);
            setFollowedUsers(data || []);
        } catch (error) {
            console.error('Failed to load followed users', error);
        } finally {
            setIsLoadingFollowed(false);
        }
    };

    useEffect(() => {
        if (debouncedSearchQuery.trim()) {
            handleSearch(debouncedSearchQuery);
        } else {
            setSearchResults([]);
        }
    }, [debouncedSearchQuery]);

    useEffect(() => {
        if (!isOpen) return;

        let openedAt = Date.now();
        const handleScroll = (e: Event) => {
            if (Date.now() - openedAt < 500) return;
            const modalEl = document.getElementById('share-modal-content');
            if (modalEl && e.target instanceof Node && modalEl.contains(e.target)) {
                return;
            }
            onClose();
        };

        const handleClickOutside = (e: MouseEvent) => {
            if (Date.now() - openedAt < 500) return;
            const modalEl = document.getElementById('share-modal-content');
            if (modalEl && !modalEl.contains(e.target as Node)) {
                onClose();
            }
        };

        window.addEventListener('scroll', handleScroll, { capture: true, passive: true });
        window.addEventListener('wheel', handleScroll, { capture: true, passive: true });
        window.addEventListener('touchmove', handleScroll, { capture: true, passive: true });
        window.addEventListener('mousedown', handleClickOutside, { capture: true });

        return () => {
            window.removeEventListener('scroll', handleScroll, { capture: true } as any);
            window.removeEventListener('wheel', handleScroll, { capture: true } as any);
            window.removeEventListener('touchmove', handleScroll, { capture: true } as any);
            window.removeEventListener('mousedown', handleClickOutside, { capture: true } as any);
        };
    }, [isOpen, onClose]);

    const handleSearch = async (query: string) => {
        setIsSearching(true);
        try {
            const results = await searchUsers(query);
            setSearchResults(results || []);
        } catch (error) {
            console.error('Search failed', error);
            setSearchResults([]);
        } finally {
            setIsSearching(false);
        }
    };

    const toggleUserSelection = (userId: string) => {
        setSelectedUsers((prev) => {
            const next = new Set(prev);
            if (next.has(userId)) next.delete(userId);
            else next.add(userId);
            return next;
        });
    };

    const handleSend = async () => {
        if (selectedUsers.size === 0) return;
        setIsSending(true);
        let successCount = 0;
        let failCount = 0;

        const stripHtml = (html: string) => {
            return html?.replace(/<[^>]*>?/gm, '') || "";
        };

        try {
            const userIds = Array.from(selectedUsers);
            for (const userId of userIds) {
                try {
                    const conversation = await createChat(userId);
                    
                    if (conversation) {
                        const rawCaption = item.title || item.caption || '';
                        const cleanCaption = stripHtml(rawCaption);
                        const displayCaption = cleanCaption.length > 50 ? cleanCaption.substring(0, 50) + '...' : cleanCaption;

                        let messageType = 'post_share';
                        if (type === 'course') messageType = 'course_share';
                        if (type === 'job') messageType = 'job_share';
                        if (type === 'gig') messageType = 'gig_share';
                        if (type === 'story') messageType = 'story_share';

                        await sendMessage({
                            conversationId: conversation._id,
                            content: `Shared a ${type === 'job' ? 'Job' : type === 'gig' ? 'Freelance Gig' : type === 'course' ? 'Course' : type}: ${displayCaption || 'Check this out'}\n\n${shareUrl}`,
                            type: messageType,
                            postId: type === 'post' ? item._id : undefined,
                            courseId: type === 'course' ? item._id : undefined,
                            jobId: type === 'job' ? item._id : undefined,
                            gigId: type === 'gig' ? item._id : undefined,
                            storyId: type === 'story' ? item._id : undefined,
                        } as any);
                        successCount++;
                    } else {
                        failCount++;
                    }
                } catch (error) {
                    console.error(`Failed to share with user ${userId}`, error);
                    failCount++;
                }
            }
            
            if (successCount > 0) {
                const label = type.charAt(0).toUpperCase() + type.slice(1);
                toast.success(`${label} shared with ${successCount} ${successCount === 1 ? 'user' : 'users'}`);
            }
            
            if (failCount > 0) {
                toast.error(`Failed to share with ${failCount} ${failCount === 1 ? 'user' : 'users'}`);
            }

            if (successCount > 0) {
                onClose();
            }
        } catch (error) {
            console.error('Critical share error', error);
            toast.error('An unexpected error occurred while sharing');
        } finally {
            setIsSending(false);
            if (successCount > 0) {
                setSelectedUsers(new Set());
            }
        }
    };

    const displayUsers = debouncedSearchQuery.trim() ? searchResults : followedUsers;

    if (!mounted) return null;

    return (
        <AnimatePresence>
            {isOpen && (
                <div 
                    className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs"
                    onClick={onClose}
                >
                    <motion.div
                        id="share-modal-content"
                        onClick={(e: React.MouseEvent) => e.stopPropagation()}
                        initial={{ opacity: 0, scale: 0.95, y: 10 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 10 }}
                        className="bg-white w-full max-w-sm rounded-2xl overflow-hidden shadow-2xl flex flex-col relative z-20 border border-slate-100"
                        style={{ height: '520px', maxHeight: '90vh' }}
                    >
                        {/* Header */}
                        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-white shrink-0 z-10">
                            <h3 className="text-sm font-bold text-slate-800 tracking-tight">Share {type.charAt(0).toUpperCase() + type.slice(1)}</h3>
                            <button
                                onClick={onClose}
                                className="p-1 hover:bg-slate-50 rounded-full transition-colors text-slate-400 hover:text-slate-600 cursor-pointer"
                            >
                                <X size={16} />
                            </button>
                        </div>

                        {/* Social Share & Link Copy area */}
                        <div className="px-5 pt-4 shrink-0 space-y-4">
                            {/* Copy Link Row */}
                            <div className="flex items-center gap-2 p-1.5 bg-slate-50 rounded-xl border border-slate-100">
                                <div className="flex-1 text-[10px] text-slate-400 font-mono truncate pl-2">
                                    {shareUrl}
                                </div>
                                <button
                                    onClick={handleCopyLink}
                                    className="shrink-0 flex items-center gap-1.5 px-3 h-8 bg-sky-500 hover:bg-sky-600 text-white text-[11px] font-bold uppercase tracking-wider rounded-lg transition-colors cursor-pointer active:scale-97 shadow-sm shadow-sky-500/10"
                                >
                                    {copied ? (
                                        <>
                                            <CheckIcon size={12} /> Copied
                                        </>
                                    ) : (
                                        <>
                                            <LinkIcon size={12} /> Copy Link
                                        </>
                                    )}
                                </button>
                            </div>

                            {/* App Share Icons Row */}
                            <div className="grid grid-cols-6 gap-2">
                                {shareApps.map(app => (
                                    app.href ? (
                                        <a
                                            key={app.name}
                                            href={app.href}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex flex-col items-center gap-1.5 group cursor-pointer"
                                        >
                                            <div className={`w-10 h-10 ${app.bg} rounded-full flex items-center justify-center transition-all group-hover:scale-105 active:scale-95 shadow-xs`}>
                                                <app.icon size={16} strokeWidth={2} />
                                            </div>
                                            <span className="text-[9px] text-slate-400 font-medium tracking-tight">
                                                {app.name}
                                            </span>
                                        </a>
                                    ) : (
                                        <button
                                            key={app.name}
                                            onClick={app.onClick}
                                            className="flex flex-col items-center gap-1.5 group cursor-pointer"
                                        >
                                            <div className={`w-10 h-10 ${app.bg} rounded-full flex items-center justify-center transition-all group-hover:scale-105 active:scale-95 shadow-xs`}>
                                                <app.icon size={16} strokeWidth={2} />
                                            </div>
                                            <span className="text-[9px] text-slate-400 font-medium tracking-tight">
                                                {app.name}
                                            </span>
                                        </button>
                                    )
                                ))}
                            </div>

                            {/* Divider */}
                            <div className="flex items-center gap-3">
                                <div className="flex-1 h-px bg-slate-100" />
                                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest whitespace-nowrap">
                                    or send to people
                                </span>
                                <div className="flex-1 h-px bg-slate-100" />
                            </div>
                        </div>

                        {/* Search Bar */}
                        <div className="px-5 py-3 shrink-0">
                            <div className="relative">
                                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                                <input
                                    type="text"
                                    placeholder="Search users..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500/10 focus:border-sky-500 transition-all text-xs text-slate-700 placeholder:text-slate-400"
                                />
                                {isSearching && (
                                    <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-sky-500" size={14} />
                                )}
                            </div>
                        </div>

                        {/* User List */}
                        <div className="flex-1 overflow-y-auto px-4 py-1 min-h-0 scrollbar-thin scrollbar-thumb-slate-200" data-lenis-prevent="true">
                            {isLoadingFollowed ? (
                                <div className="flex flex-col items-center justify-center h-full py-12 gap-2 text-slate-450">
                                    <Loader2 className="animate-spin text-sky-500" size={24} />
                                    <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">Loading users</p>
                                </div>
                            ) : displayUsers.length === 0 ? (
                                <div className="flex flex-col items-center justify-center h-full py-12 text-slate-400 text-center px-4">
                                    <p className="text-slate-500 text-xs font-bold mb-1">No users found</p>
                                    <p className="text-[11px] opacity-60">Try searching with a different name or username</p>
                                </div>
                            ) : (
                                <div className="space-y-1">
                                    {displayUsers.map((user: any) => {
                                        const userId = user._id;
                                        const isSelected = selectedUsers.has(userId);
                                        const name = [user.firstName, user.lastName].filter(Boolean).join(' ') || user.name || 'User';
                                        
                                        return (
                                            <div
                                                key={userId}
                                                onClick={() => toggleUserSelection(userId)}
                                                className={`flex items-center justify-between p-2 rounded-xl cursor-pointer transition-all border ${
                                                    isSelected ? 'bg-sky-500/[0.03] border-sky-100' : 'border-transparent hover:bg-slate-50'
                                                }`}
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div className="w-9 h-9 rounded-xl overflow-hidden bg-slate-50 border border-slate-100">
                                                        {user.avatar ? (
                                                            <img src={user.avatar} alt={name} className="w-full h-full object-cover" />
                                                        ) : (
                                                            <div className="w-full h-full flex items-center justify-center font-bold text-slate-400 text-xs bg-slate-100">
                                                                {name[0].toUpperCase()}
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className="flex flex-col">
                                                        <span className={`text-xs font-bold ${isSelected ? 'text-sky-500' : 'text-slate-800'}`}>
                                                            {name}
                                                        </span>
                                                        <span className="text-[10px] text-slate-400">
                                                            @{user.username || name.toLowerCase().replace(/\s+/g, '')}
                                                        </span>
                                                    </div>
                                                </div>
                                                {isSelected ? (
                                                    <CheckCircle2 className="text-sky-500" size={18} fill="currentColor" />
                                                ) : (
                                                    <div className="w-4 h-4 rounded-full border border-slate-200" />
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Footer */}
                        <div className="p-4 border-t border-slate-100 bg-white shrink-0">
                            <button
                                onClick={handleSend}
                                disabled={selectedUsers.size === 0 || isSending}
                                className={`w-full h-10 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer active:scale-97 disabled:opacity-50 disabled:active:scale-100 ${
                                    selectedUsers.size > 0 
                                        ? 'bg-sky-500 hover:bg-sky-600 text-white shadow-md shadow-sky-500/10' 
                                        : 'bg-slate-105 text-slate-400'
                                }`}
                            >
                                {isSending ? (
                                    <>
                                        <Loader2 className="animate-spin" size={14} />
                                        <span>Sharing...</span>
                                    </>
                                ) : (
                                    <>
                                        <Send size={14} />
                                        <span>Send {selectedUsers.size > 0 && `to ${selectedUsers.size} people`}</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};

export default ShareModal;
