import React, { useRef, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, Info } from 'lucide-react';
import { format } from 'date-fns';

interface TimelineActor {
  id: string;
  name: string;
  avatar?: string;
}

interface TimelineItemProps {
  id: string;
  type: 'message' | 'activity';
  itemType: string;
  actor: TimelineActor | null;
  content?: string;
  metadata?: Record<string, any>;
  timestamp: string | Date;
}

export default function WorkroomTimeline({ timeline }: { timeline: TimelineItemProps[] }) {
  const { data: session } = useSession();
  const currentUserId = (session?.user as any)?.id;
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [timeline]);

  return (
    <div className="flex-1 overflow-y-auto px-6 py-4 space-y-6 scrollbar-thin scrollbar-thumb-gray-800">
      <AnimatePresence initial={false}>
        {timeline.map((item) => {
          const formattedTime = format(new Date(item.timestamp), 'h:mm a');

          if (item.type === 'activity') {
            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex justify-center my-4"
              >
                <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-slate-900/60 border border-slate-800/80 backdrop-blur-md text-xs text-slate-400 shadow-sm">
                  {item.itemType === 'CONTRACT_CREATED' ? (
                    <>
                      <ShieldCheck className="w-4 h-4 text-emerald-400 animate-pulse" />
                      <span className="font-semibold text-emerald-400">Contract Created</span>
                      <span className="text-slate-500">•</span>
                      <span>Project officially initialized</span>
                    </>
                  ) : (
                    <>
                      <Info className="w-4 h-4 text-sky-400" />
                      <span>{item.content || `System Event: ${item.itemType}`}</span>
                    </>
                  )}
                  <span className="text-slate-600">({formattedTime})</span>
                </div>
              </motion.div>
            );
          }

          // Render chat message bubble
          const isMe = item.actor?.id === currentUserId;
          const initials = item.actor?.name
            ? item.actor.name.split(' ').map((n) => n[0]).join('').substring(0, 2)
            : 'U';

          return (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className={`flex items-end gap-3 ${isMe ? 'justify-end' : 'justify-start'}`}
            >
              {!isMe && (
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-slate-800 border border-slate-700 overflow-hidden flex items-center justify-center text-xs font-semibold text-slate-300 shadow-sm">
                  {item.actor?.avatar ? (
                    <img
                      src={item.actor.avatar}
                      alt={item.actor.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    initials
                  )}
                </div>
              )}

              <div className="flex flex-col max-w-[70%]">
                {!isMe && item.actor && (
                  <span className="text-xs font-medium text-slate-400 mb-1 ml-1">
                    {item.actor.name}
                  </span>
                )}
                <div
                  className={`px-4 py-3 rounded-2xl text-sm leading-relaxed shadow-md ${
                    isMe
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-br-none'
                      : 'bg-slate-900 border border-slate-800/80 text-slate-100 rounded-bl-none'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{item.content}</p>
                  <span
                    className={`block text-[10px] text-right mt-1.5 ${
                      isMe ? 'text-blue-200' : 'text-slate-500'
                    }`}
                  >
                    {formattedTime}
                  </span>
                </div>
              </div>

              {isMe && (
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-xs font-semibold text-white shadow-sm overflow-hidden border border-blue-500">
                  {item.actor?.avatar ? (
                    <img
                      src={item.actor.avatar}
                      alt={item.actor.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    initials
                  )}
                </div>
              )}
            </motion.div>
          );
        })}
      </AnimatePresence>
      <div ref={messagesEndRef} />
    </div>
  );
}
