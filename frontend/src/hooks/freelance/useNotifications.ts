import { useState, useEffect, startTransition } from 'react';
import { freelanceApi } from '@/lib/freelance-api';
import { useSession } from 'next-auth/react';
import { socketService } from '@/lib/socket';

export function useNotifications() {
  const { data: session } = useSession();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!session?.user?.id) return;

    // Fetch initial notifications
    freelanceApi.getNotifications().then((res: any) => {
      const notificationsList = Array.isArray(res) ? res : (res?.data || []);
      startTransition(() => {
        setNotifications(notificationsList);
        setUnreadCount(notificationsList.filter((n: any) => !n.isRead).length);
      });
    });

    const nsSocket = socketService.getSocket('/notifications', (session as any).accessToken);

    const handleConnect = () => {
      nsSocket.emit('join_user_room', { userId: (session.user as any).id });
    };

    nsSocket.on('connect', handleConnect);

    const handleNotification = (notification: any) => {
      startTransition(() => {
        setNotifications(prev => [notification, ...prev]);
        setUnreadCount(prev => prev + 1);
      });

      // Optional: Play sound or show browser alert
    };

    nsSocket.on('notification', handleNotification);

    return () => {
      nsSocket.off('notification', handleNotification);
      nsSocket.off('connect', handleConnect);
    };
  }, [session?.user?.id]);

  const markAsRead = async (id: string) => {
    await freelanceApi.markNotificationAsRead(id);
    setNotifications(prev =>
      prev.map(n => n._id === id ? { ...n, isRead: true } : n)
    );
    setUnreadCount(prev => Math.max(0, prev - 1));
  };

  const markAllAsRead = async () => {
    await freelanceApi.markAllNotificationsAsRead();
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  const deleteNotification = async (id: string) => {
    await freelanceApi.deleteNotification(id);
    setNotifications(prev => {
      const item = prev.find(n => n._id === id);
      if (item && !item.isRead) setUnreadCount(c => Math.max(0, c - 1));
      return prev.filter(n => n._id !== id);
    });
  };

  const deleteAllNotifications = async () => {
    await freelanceApi.deleteAllNotifications();
    setNotifications([]);
    setUnreadCount(0);
  };

  return {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    deleteAllNotifications
  };
}

