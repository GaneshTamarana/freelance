'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Globe, Lock, Copy, Check, ExternalLink, MessageCircle, Twitter, Linkedin, Search, Loader2 } from 'lucide-react';
import { useEditorStore } from '@/stores/editor-store';
import { useChat } from '@/hooks/chat/useChat';
import { useE2EE } from '@/providers/e2ee/E2EEProvider';
import { useSession } from 'next-auth/react';
import UserAvatar from '@/components/ui/UserAvatar';
import apiClient from '@/lib/api-client';
import { toast } from 'sonner';

interface ShareModalProps {
  userId: string;
  theme?: 'light' | 'dark';
}

export function ShareModal({ userId, theme = 'light' }: ShareModalProps) {
  const { data: session } = useSession();
  const currentUserId = session?.user ? ((session.user as any).id || (session.user as any)._id || (session.user as any).userId) : null;
  const { decryptConversation } = useE2EE();
  const isDark = theme === 'dark';
  const isShareModalOpen = useEditorStore(s => s.isShareModalOpen);
  const closeShareModal = useEditorStore(s => s.closeShareModal);
  const projectId = useEditorStore(s => s.projectId);
  const isPublished = useEditorStore(s => s.isPublished);
  const publishedSlug = useEditorStore(s => s.publishedSlug);
  const setIsPublished = useEditorStore(s => s.setIsPublished);

  const [mounted, setMounted] = useState(false);
  const [publicUrl, setPublicUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [activeOption, setActiveOption] = useState<'private' | 'public'>('private');

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [sentChats, setSentChats] = useState<Record<string, boolean>>({});

  const chats = useChat(s => s.chats);
  const fetchChats = useChat(s => s.fetchChats);
  const sendMessage = useChat(s => s.sendMessage);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted) {
      setPublicUrl(publishedSlug ? `${window.location.origin}/snippet/${publishedSlug}` : '');
    }
  }, [publishedSlug, mounted]);

  useEffect(() => {
    if (isShareModalOpen) {
      setActiveOption(isPublished ? 'public' : 'private');
      setSearchQuery('');
      setSearchResults([]);
      setSentChats({});
      if (currentUserId && decryptConversation) {
        fetchChats(undefined, (conv) => decryptConversation(conv, currentUserId));
      } else {
        fetchChats();
      }
    }
  }, [isShareModalOpen, isPublished, fetchChats, currentUserId, decryptConversation]);

  const handlePublish = async () => {
    if (!projectId) { toast.error('Save your snippet first before publishing'); return; }
    setIsLoading(true);
    try {
      const res = await apiClient.put(
        `/snippets/${projectId}/publish`,
        { userId },
        { headers: { 'ngrok-skip-browser-warning': 'true' } }
      );
      setIsPublished(true, res.data.slug);
      setActiveOption('public');
      toast.success('Snippet published! Anyone with the link can now view it.');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to publish');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUnpublish = async () => {
    if (!projectId) return;
    setIsLoading(true);
    try {
      await apiClient.put(
        `/snippets/${projectId}/unpublish`,
        { userId },
        { headers: { 'ngrok-skip-browser-warning': 'true' } }
      );
      setIsPublished(false);
      setActiveOption('private');
      toast.success('Snippet unpublished.');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to unpublish');
    } finally {
      setIsLoading(false);
    }
  };

  const copyLink = () => {
    navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAppShare = async (href: string) => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      toast.success('Link copied to clipboard!');
    } catch (err) {
      console.error('Failed to copy', err);
    }
    window.open(href, '_blank', 'noopener,noreferrer');
  };

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }
    setIsSearching(true);
    try {
      const results = await useChat.getState().searchUsers(query);
      setSearchResults(results || []);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSendToChat = async (conversationId: string) => {
    try {
      await sendMessage({
        conversationId,
        content: `Check out my code snippet: ${publicUrl}`,
        type: 'text'
      });
      setSentChats(prev => ({ ...prev, [conversationId]: true }));
      toast.success('Snippet shared to message thread!');
    } catch (err) {
      toast.error('Failed to share.');
    }
  };

  const handleSendToContact = async (contactId: string) => {
    try {
      const chat = await useChat.getState().createChat(contactId);
      if (!chat) {
        toast.error('Could not initiate conversation.');
        return;
      }
      await sendMessage({
        conversationId: chat._id,
        content: `Check out my code snippet: ${publicUrl}`,
        type: 'text'
      });
      setSentChats(prev => ({ ...prev, [contactId]: true }));
      toast.success('Snippet shared to new message thread!');
    } catch (err) {
      toast.error('Failed to share.');
    }
  };

  if (!mounted || !isShareModalOpen) return null;

  const modalContent = (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={closeShareModal} />
      <div className={`relative border rounded-2xl shadow-2xl w-full max-w-md mx-4 p-6 z-10 transition-all max-h-[90vh] flex flex-col ${isDark ? 'bg-[#1a1b26] border-[#2a2b3d]' : 'bg-white border-slate-200'
        }`}>
        <div className="flex items-center justify-between mb-4 flex-shrink-0">
          <h2 className={`text-lg font-bold ${isDark ? 'text-[#c0caf5]' : 'text-slate-800'}`}>Share Snippet</h2>
          <button onClick={closeShareModal} className={`transition-colors ${isDark ? 'text-[#565f89] hover:text-[#c0caf5]' : 'text-slate-400 hover:text-slate-700'
            }`}>
            <X size={18} />
          </button>
        </div>

        {!projectId && (
          <div className={`border rounded-xl p-4 mb-4 text-center flex-shrink-0 ${isDark ? 'bg-[#1f2335] border-[#2a2b3d]' : 'bg-slate-50 border-slate-200'
            }`}>
            <p className={`text-sm ${isDark ? 'text-[#565f89]' : 'text-slate-500'}`}>Save your snippet first to enable sharing.</p>
          </div>
        )}

        {projectId && (
          <div className="flex-1 overflow-y-auto pr-1 select-none flex flex-col" data-lenis-prevent="true">
            {/* Toggle options */}
            <div className="grid grid-cols-2 gap-3 mb-4 flex-shrink-0">
              <button
                onClick={() => setActiveOption('private')}
                className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border transition-all text-center ${activeOption === 'private'
                    ? isDark
                      ? 'border-purple-500 bg-purple-500/10 text-[#c0caf5]'
                      : 'border-blue-600 bg-blue-50/40 text-blue-800'
                    : isDark
                      ? 'border-[#2a2b3d] bg-transparent text-[#565f89] hover:border-[#3b4261]'
                      : 'border-slate-200 bg-transparent text-slate-500 hover:border-slate-350'
                  }`}
              >
                <Lock size={16} className={activeOption === 'private' ? (isDark ? 'text-purple-450' : 'text-blue-600') : ''} />
                <div>
                  <p className="text-xs font-semibold text-center">Private</p>
                  <p className="text-[9px] opacity-80 text-center">Only you can see</p>
                </div>
              </button>

              <button
                onClick={() => setActiveOption('public')}
                className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border transition-all text-center ${activeOption === 'public'
                    ? isDark
                      ? 'border-purple-500 bg-purple-500/10 text-[#c0caf5]'
                      : 'border-blue-600 bg-blue-50/40 text-blue-800'
                    : isDark
                      ? 'border-[#2a2b3d] bg-transparent text-[#565f89] hover:border-[#3b4261]'
                      : 'border-slate-200 bg-transparent text-slate-500 hover:border-slate-350'
                  }`}
              >
                <Globe size={16} className={activeOption === 'public' ? (isDark ? 'text-purple-450' : 'text-blue-600') : ''} />
                <div>
                  <p className="text-xs font-semibold text-center">Public</p>
                  <p className="text-[9px] opacity-80 text-center">Anyone with link</p>
                </div>
              </button>
            </div>

            {activeOption === 'private' ? (
              <div className={`rounded-xl border p-4 mb-4 flex-shrink-0 ${isDark ? 'border-[#2a2b3d] bg-[#13141f]' : 'border-slate-200 bg-slate-50'
                }`}>
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${isDark ? 'bg-[#292e42]' : 'bg-slate-100'
                    }`}>
                    <Lock size={18} className={isDark ? "text-[#565f89]" : "text-slate-500"} />
                  </div>
                  <div>
                    <p className={`text-sm font-semibold ${isDark ? 'text-[#c0caf5]' : 'text-slate-800'}`}>Private Mode</p>
                    <p className={`text-xs ${isDark ? 'text-[#565f89]' : 'text-slate-500'}`}>
                      {isPublished ? 'This snippet is currently public. Click Make Private to revoke public access.' : 'Only you can view and edit this snippet.'}
                    </p>
                  </div>
                </div>
              </div>
            ) : !isPublished ? (
              <div className={`rounded-xl border p-4 mb-4 flex-shrink-0 ${isDark ? 'border-[#2a2b3d] bg-[#13141f]' : 'border-slate-200 bg-slate-50'
                }`}>
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${isDark ? 'bg-[#292e42]' : 'bg-slate-100'
                    }`}>
                    <Globe size={18} className={isDark ? "text-[#565f89]" : "text-slate-500"} />
                  </div>
                  <div>
                    <p className={`text-sm font-semibold ${isDark ? 'text-[#c0caf5]' : 'text-slate-800'}`}>Publish Snippet</p>
                    <p className={`text-xs ${isDark ? 'text-[#565f89]' : 'text-slate-500'}`}>
                      Publish to generate a shareable link and enable messaging & social sharing.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col min-h-0">
                <div className="mb-4 flex-shrink-0">
                  <label className={`text-[10px] font-semibold uppercase tracking-wider mb-1.5 block ${isDark ? 'text-[#565f89]' : 'text-slate-500'
                    }`}>Public Link</label>
                  <div className="flex gap-2">
                    <input
                      readOnly
                      value={publicUrl}
                      className={`flex-1 border rounded-lg px-3 py-1.5 text-xs outline-none truncate transition-colors ${isDark ? 'bg-[#13141f] border-[#2a2b3d] text-[#7aa2f7]' : 'bg-slate-50 border-slate-200 text-blue-600'
                        }`}
                    />
                    <button
                      onClick={copyLink}
                      className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 text-xs font-medium flex-shrink-0 ${isDark
                          ? 'bg-[#292e42] text-[#a9b1d6] hover:bg-[#3b4261]'
                          : 'bg-slate-100 text-slate-650 hover:bg-slate-200'
                        }`}
                    >
                      {copied ? <Check size={13} className={isDark ? "text-green-400" : "text-green-600"} /> : <Copy size={13} />}
                      {copied ? 'Copied!' : 'Copy'}
                    </button>
                    <a
                      href={publicUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`px-3 py-1.5 rounded-lg transition-colors flex items-center ${isDark
                          ? 'bg-[#292e42] text-[#a9b1d6] hover:bg-[#3b4261]'
                          : 'bg-slate-100 text-slate-650 hover:bg-slate-200'
                        }`}
                    >
                      <ExternalLink size={13} />
                    </a>
                  </div>
                </div>

                <div className="mb-4 flex-shrink-0">
                  <label className={`text-[10px] font-semibold uppercase tracking-wider mb-2 block ${isDark ? 'text-[#565f89]' : 'text-slate-500'
                    }`}>Share to Apps</label>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleAppShare(`https://wa.me/?text=${encodeURIComponent(`Check out my code snippet: ${publicUrl}`)}`)}
                      className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${isDark
                          ? 'bg-[#1b2a24] border-[#2e503e] text-[#4ade80] hover:bg-[#233b2f]'
                          : 'bg-emerald-50 border-emerald-100 text-emerald-600 hover:bg-emerald-100/60'
                        }`}
                    >
                      <MessageCircle size={14} />
                      <span>WhatsApp</span>
                    </button>
                    <button
                      onClick={() => handleAppShare(`https://twitter.com/intent/tweet?url=${encodeURIComponent(publicUrl)}&text=${encodeURIComponent('Check out my code snippet!')}`)}
                      className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${isDark
                          ? 'bg-[#1b1c28] border-[#2a2b3d] text-slate-350 hover:bg-[#232435]'
                          : 'bg-slate-50 border-slate-200 text-slate-650 hover:bg-slate-100'
                        }`}
                    >
                      <Twitter size={14} />
                      <span>Twitter / X</span>
                    </button>
                    <button
                      onClick={() => handleAppShare(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(publicUrl)}`)}
                      className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${isDark
                          ? 'bg-[#142335] border-[#223d5a] text-blue-400 hover:bg-[#1b324c]'
                          : 'bg-blue-50/50 border-blue-100 text-blue-600 hover:bg-blue-100/40'
                        }`}
                    >
                      <Linkedin size={14} />
                      <span>LinkedIn</span>
                    </button>
                    {typeof navigator !== 'undefined' && navigator.share && (
                      <button
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(publicUrl);
                            await navigator.share({
                              title: 'Code Snippet',
                              text: 'Check out my code snippet!',
                              url: publicUrl
                            });
                          } catch (err) {
                            console.error('Failed to share natively', err);
                          }
                        }}
                        className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${isDark
                            ? 'bg-[#1b1c28] border-[#2a2b3d] text-slate-350 hover:bg-[#232435]'
                            : 'bg-slate-50 border-slate-200 text-slate-650 hover:bg-slate-100'
                          }`}
                      >
                        <ExternalLink size={14} />
                        <span>More</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex-1 flex flex-col min-h-0 mb-2">
                  <label className={`text-[10px] font-semibold uppercase tracking-wider mb-2 block flex-shrink-0 ${isDark ? 'text-[#565f89]' : 'text-slate-500'
                    }`}>Share to Messages</label>

                  <div className="relative mb-2 flex-shrink-0">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={13} />
                    <input
                      type="text"
                      placeholder="Search contacts..."
                      value={searchQuery}
                      onChange={(e) => handleSearch(e.target.value)}
                      className={`w-full border rounded-xl pl-9 pr-4 py-1.5 text-xs outline-none transition-colors ${isDark
                          ? 'bg-[#13141f] border-[#2a2b3d] text-slate-350 focus:border-purple-500'
                          : 'bg-white border-slate-250 text-slate-800 focus:border-blue-500'
                        }`}
                    />
                    {isSearching && (
                      <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-slate-400" size={13} />
                    )}
                  </div>

                  <div className={`flex-1 overflow-y-auto rounded-xl border p-1 min-h-[120px] ${isDark ? 'border-[#2a2b3d] bg-[#13141f]/35' : 'border-slate-150 bg-slate-50/50'
                    }`} data-lenis-prevent="true">
                    {searchQuery.trim() ? (
                      searchResults.length === 0 ? (
                        <div className="p-4 text-center text-xs text-slate-450 dark:text-slate-500">No contacts found</div>
                      ) : (
                        searchResults.map(u => {
                          const isSent = sentChats[u._id];
                          return (
                            <div key={u._id} className="flex items-center justify-between p-1.5 hover:bg-slate-100/50 dark:hover:bg-slate-800/40 rounded-lg">
                              <div className="flex items-center gap-2">
                                <UserAvatar src={u.avatar} name={u.name} size="sm" className="w-7 h-7 border border-slate-200" />
                                <span className={`text-xs font-medium ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{u.name}</span>
                              </div>
                              <button
                                onClick={() => handleSendToContact(u._id)}
                                disabled={isSent}
                                className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold transition-all ${isSent
                                    ? 'bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-400'
                                    : 'bg-blue-600 hover:bg-blue-700 text-white shadow-xs'
                                  }`}
                              >
                                {isSent ? 'Sent ✓' : 'Send'}
                              </button>
                            </div>
                          );
                        })
                      )
                    ) : chats.length === 0 ? (
                      <div className="p-4 text-center text-xs text-slate-450 dark:text-slate-500">No recent conversations</div>
                    ) : (
                      chats.map(conv => {
                        const otherParticipant = conv.participants.find(p => {
                          const pId = typeof p.userId === 'object' && p.userId !== null ? p.userId._id : p.userId;
                          return pId !== userId;
                        })?.userId;
                        const displayName = conv.type === 'group' ? conv.name : otherParticipant?.name || 'Unknown User';
                        const avatarUrl = conv.type === 'group' ? conv.avatar : otherParticipant?.avatar;
                        const isSent = sentChats[conv._id];

                        return (
                          <div key={conv._id} className="flex items-center justify-between p-1.5 hover:bg-slate-100/50 dark:hover:bg-slate-800/40 rounded-lg">
                            <div className="flex items-center gap-2">
                              <UserAvatar src={avatarUrl} name={displayName} size="sm" className="w-7 h-7 border border-slate-200" />
                              <span className={`text-xs font-medium ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{displayName}</span>
                            </div>
                            <button
                              onClick={() => handleSendToChat(conv._id)}
                              disabled={isSent}
                              className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold transition-all ${isSent
                                  ? 'bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-400'
                                  : 'bg-blue-600 hover:bg-blue-700 text-white shadow-xs'
                                }`}
                            >
                              {isSent ? 'Sent ✓' : 'Send'}
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Footer buttons */}
        <div className="flex gap-3 mt-4 flex-shrink-0">
          <button onClick={closeShareModal} className={`flex-1 py-2 rounded-xl border text-sm font-medium transition-colors ${isDark
              ? 'border-[#2a2b3d] text-[#565f89] hover:border-[#3b4261] hover:text-[#a9b1d6]'
              : 'border-slate-200 text-slate-650 hover:border-slate-350 hover:bg-slate-50'
            }`}>
            Close
          </button>

          {projectId && activeOption === 'private' && isPublished && (
            <button
              onClick={handleUnpublish}
              disabled={isLoading}
              className={`flex-1 py-2 rounded-xl border text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition-all ${isDark
                  ? 'bg-red-500/20 border-red-500/30 text-red-400 hover:bg-red-500/30'
                  : 'bg-red-50 border-red-200 text-red-600 hover:bg-red-100'
                }`}
            >
              {isLoading ? 'Unpublishing...' : 'Make Private'}
            </button>
          )}

          {projectId && activeOption === 'public' && !isPublished && (
            <button
              onClick={handlePublish}
              disabled={isLoading}
              className={`flex-1 py-2 rounded-xl text-white text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition-all ${isDark
                  ? 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700'
                  : 'bg-blue-600 hover:bg-blue-750 shadow-md shadow-blue-500/20'
                }`}
            >
              {isLoading ? 'Publishing...' : 'Publish & Share'}
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : null;
}

export default ShareModal;
