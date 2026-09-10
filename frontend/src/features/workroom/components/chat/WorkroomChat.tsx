import React, { useState, useEffect } from 'react';
import { Send } from 'lucide-react';
import { useWorkroomContext } from '../../context/WorkroomProvider';
import { useSendMessage } from '../../hooks/useMessages';
import WorkroomTimeline from '../timeline/WorkroomTimeline';

export default function WorkroomChat() {
  const { workroomId, timeline, typingUser, sendTyping } = useWorkroomContext();
  const [content, setContent] = useState('');
  const sendMessageMutation = useSendMessage(workroomId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    const messageContent = content;
    setContent('');
    sendTyping(false);

    try {
      await sendMessageMutation.mutateAsync({ content: messageContent });
    } catch (err) {
      console.error('Failed to send message:', err);
    }
  };

  useEffect(() => {
    if (!content.trim()) {
      sendTyping(false);
      return;
    }

    sendTyping(true);
    const timeout = setTimeout(() => {
      sendTyping(false);
    }, 2000);

    return () => clearTimeout(timeout);
  }, [content]);

  return (
    <div className="flex flex-col h-full bg-slate-950/40 border border-slate-800/80 rounded-2xl overflow-hidden backdrop-blur-md">
      {/* Header info */}
      <div className="px-6 py-4 border-b border-slate-800/80 bg-slate-900/30 flex justify-between items-center">
        <div>
          <h3 className="text-sm font-semibold text-slate-100">Project Discussion</h3>
          <p className="text-xs text-slate-500">Discuss deliverables and requirements securely</p>
        </div>
      </div>

      {/* Message Timeline */}
      <WorkroomTimeline timeline={timeline} />

      {/* Typing Status */}
      {typingUser && (
        <div className="px-6 py-1 text-xs text-slate-500 italic animate-pulse">
          {typingUser.name} is typing...
        </div>
      )}

      {/* Input Form */}
      <form
        onSubmit={handleSubmit}
        className="p-4 border-t border-slate-800/80 bg-slate-900/40 flex items-center gap-3"
      >
        <div className="relative flex-1">
          <input
            type="text"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Type a message or paste a link..."
            className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl py-3 px-4 text-sm text-slate-100 placeholder-slate-500 focus:outline-none transition-colors"
          />
        </div>
        <button
          type="submit"
          disabled={!content.trim() || sendMessageMutation.isPending}
          className="bg-blue-600 hover:bg-blue-500 active:bg-blue-700 disabled:opacity-40 disabled:hover:bg-blue-600 text-white rounded-xl p-3 transition-all duration-200 shadow-lg shadow-blue-600/20 flex items-center justify-center"
        >
          <Send className="w-5 h-5" />
        </button>
      </form>
    </div>
  );
}
