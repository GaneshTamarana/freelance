import React, { createContext, useContext, useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useWorkroomSocket } from '../socket/WorkroomSocket';
import { useWorkroomDetails } from '../hooks/useWorkroom';
import { useWorkroomMessages } from '../hooks/useMessages';
import { useQueryClient } from '@tanstack/react-query';

interface WorkroomContextProps {
  workroomId: string;
  workroom: any;
  timeline: any[];
  isLoaded: boolean;
  isConnected: boolean;
  typingUser: { name: string; userId: string } | null;
  sendTyping: (isTyping: boolean) => void;
}

const WorkroomContext = createContext<WorkroomContextProps>({
  workroomId: '',
  workroom: null,
  timeline: [],
  isLoaded: false,
  isConnected: false,
  typingUser: null,
  sendTyping: () => {},
});

export const useWorkroomContext = () => useContext(WorkroomContext);

export const WorkroomProvider = ({
  workroomId,
  children,
}: {
  workroomId: string;
  children: React.ReactNode;
}) => {
  const { data: session } = useSession();
  const token = (session as any)?.accessToken;
  const currentUserId = (session?.user as any)?.id;
  const queryClient = useQueryClient();

  const { data: workroom, isLoading: isWorkroomLoading } = useWorkroomDetails(workroomId);
  const { data: timelineData, isLoading: isTimelineLoading } = useWorkroomMessages(workroomId);

  const [timeline, setTimeline] = useState<any[]>([]);
  const [typingUser, setTypingUser] = useState<{ name: string; userId: string } | null>(null);

  const { socket, isConnected } = useWorkroomSocket(workroomId, token);

  useEffect(() => {
    if (timelineData) {
      setTimeline(timelineData);
    }
  }, [timelineData]);

  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (message: any) => {
      const sender = message.senderId;
      const senderName = sender
        ? `${sender.firstName || ''} ${sender.lastName || ''}`.trim() || sender.username
        : 'User';

      const newItem = {
        id: message._id || message.id || `msg-${Date.now()}`,
        type: 'message',
        itemType: message.type || 'TEXT',
        actor: sender
          ? {
              id: sender._id || sender.id || message.senderId,
              name: senderName,
              avatar: sender.avatar,
            }
          : null,
        content: message.content,
        timestamp: message.createdAt || new Date().toISOString(),
      };

      setTimeline((prev) => {
        const exists = prev.some((item) => item.id === newItem.id);
        return exists ? prev : [...prev, newItem];
      });

      queryClient.invalidateQueries({ queryKey: ['workroom-messages', workroomId] });
    };

    const handleNewActivity = (activity: any) => {
      const actor = activity.actorId;
      const actorName = actor && typeof actor === 'object'
        ? `${actor.firstName || ''} ${actor.lastName || ''}`.trim() || actor.username
        : 'User';

      const newItem = {
        id: activity._id || activity.id || `activity-${Date.now()}`,
        type: 'activity',
        itemType: activity.type,
        actor: actor
          ? {
              id: typeof actor === 'object' ? actor._id : actor,
              name: actorName,
              avatar: typeof actor === 'object' ? actor.avatar : undefined,
            }
          : null,
        metadata: activity.metadata,
        timestamp: activity.createdAt || activity.timestamp || new Date().toISOString(),
      };

      setTimeline((prev) => {
        const exists = prev.some((item) => item.id === newItem.id);
        return exists ? prev : [...prev, newItem];
      });
    };

    const handleTypingUpdate = ({
      workroomId: id,
      userId,
      isTyping,
    }: {
      workroomId: string;
      userId: string;
      isTyping: boolean;
    }) => {
      if (id !== workroomId || userId === currentUserId) return;

      if (!isTyping) {
        setTypingUser(null);
        return;
      }

      const partner = workroom?.clientId?._id === userId ? workroom.clientId : workroom?.freelancerId;
      const partnerName = partner
        ? `${partner.firstName || ''} ${partner.lastName || ''}`.trim() || partner.username
        : 'Someone';

      setTypingUser({
        name: partnerName,
        userId,
      });
    };

    socket.on('message:new', handleNewMessage);
    socket.on('activity:new', handleNewActivity);
    socket.on('typing:update', handleTypingUpdate);

    return () => {
      socket.off('message:new', handleNewMessage);
      socket.off('activity:new', handleNewActivity);
      socket.off('typing:update', handleTypingUpdate);
    };
  }, [socket, workroomId, currentUserId, workroom, queryClient]);

  const sendTyping = (isTyping: boolean) => {
    if (!socket || !socket.connected) return;
    socket.emit(isTyping ? 'typing:start' : 'typing:stop', { workroomId });
  };

  return (
    <WorkroomContext.Provider
      value={{
        workroomId,
        workroom,
        timeline,
        isLoaded: !isWorkroomLoading && !isTimelineLoading,
        isConnected,
        typingUser,
        sendTyping,
      }}
    >
      {children}
    </WorkroomContext.Provider>
  );
};
