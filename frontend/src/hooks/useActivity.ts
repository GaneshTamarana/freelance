import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { useSession } from 'next-auth/react';
import { useEffect, useCallback } from 'react';
import { useChatSocket } from '@/context/ChatSocketContext';
import apiClient from '@/lib/api-client';

export interface Activity {
    _id: string;
    userId: string;
    actorId: {
        _id: string;
        firstName: string;
        lastName: string;
        name?: string;
        avatar?: string;
        email?: string;
        username?: string;
    };
    type: string;
    entityType: string;
    entityId: string;
    content: string;
    metadata: any;
    isRead: boolean;
    createdAt: string;
}

const STALE_TIME = 5 * 60 * 1000;

interface ActivityState {
    activities: Activity[];
    unreadCount: number;
    loading: boolean;
    hasMore: boolean;
    page: number;
    _lastUnreadFetch: number;
    setActivities: (activities: Activity[]) => void;
    addActivity: (activity: Activity) => void;
    setUnreadCount: (count: number) => void;
    fetchActivities: (filter?: string, page?: number) => Promise<void>;
    markAsRead: (activityId: string) => Promise<void>;
    markAllAsRead: () => Promise<void>;
}

export const useActivity = create<ActivityState>()(
    persist(
        (set, get) => ({
    activities: [],
    unreadCount: 0,
    loading: false,
    hasMore: true,
    page: 1,
    _lastUnreadFetch: 0,

    setActivities: (activities) => set({ activities }),
    addActivity: (activity) => set((state) => ({
        activities: [activity, ...state.activities],
        unreadCount: state.unreadCount + 1
    })),
    setUnreadCount: (unreadCount) => set({ unreadCount, _lastUnreadFetch: Date.now() }),

    fetchActivities: async (filter = 'all', page = 1) => {
        set({ loading: true });
        try {
            const { data: newActivities } = await apiClient.get('/activity', {
                params: { filter, page, limit: 20 }
            });

            set((state) => {
                const processedActivities = state.unreadCount === 0 
                    ? newActivities.map((a: Activity) => ({ ...a, isRead: true }))
                    : newActivities;

                return {
                    activities: page === 1 ? processedActivities : [...state.activities, ...processedActivities],
                    hasMore: newActivities.length === 20,
                    page,
                    loading: false
                };
            });
        } catch (error) {
            console.error('Failed to fetch activities:', error);
            set({ loading: false });
        }
    },

    markAsRead: async (activityId) => {
        try {
            await apiClient.patch(`/activity/${activityId}/read`);

            set((state) => ({
                activities: state.activities.map(a => a._id === activityId ? { ...a, isRead: true } : a),
                unreadCount: Math.max(0, state.unreadCount - 1)
            }));
        } catch (error) {
            console.error('Failed to mark activity as read:', error);
        }
    },

    markAllAsRead: async () => {
        // Optimistic update
        set((state) => ({
            activities: state.activities.map(a => ({ ...a, isRead: true })),
            unreadCount: 0
        }));
        
        try {
            await apiClient.post(`/activity/mark-all-read`);
        } catch (error) {
            console.error('Failed to mark all activities as read:', error);
        }
    }
}),
{
    name: 'activity-hook-storage',
    partialize: (state) => ({
        unreadCount: state.unreadCount,
        _lastUnreadFetch: state._lastUnreadFetch,
    }),
}
)
);

export const useActivitySync = () => {
    const { data: session } = useSession();
    const { socket } = useChatSocket();
    const { addActivity, setUnreadCount, fetchActivities } = useActivity();

    useEffect(() => {
        if (!session?.accessToken) return;

        // Fetch initial unread count only if stale
        const fetchInitialCount = async () => {
            const state = useActivity.getState();
            if (state._lastUnreadFetch && Date.now() - state._lastUnreadFetch < 5 * 60 * 1000) return;
            try {
                const response = await apiClient.get('/activity/unread-count');
                if (response?.data) {
                    const count = response.data.count ?? 0;
                    setUnreadCount(count);
                }
            } catch (err: any) {
                if (err.message === 'Network Error') {
                    console.warn('Activity Sync: Backend unreachable for unread count');
                } else {
                    console.warn('Activity Sync: Error fetching unread count:', err?.message ?? err);
                }
            }
        };

        fetchInitialCount();

        if (socket) {
            socket.on('activity:new', (activity: Activity) => {
                addActivity(activity);
            });

            socket.on('activity:unread_count', ({ count }: { count: number }) => {
                setUnreadCount(count);
            });

            return () => {
                socket.off('activity:new');
                socket.off('activity:unread_count');
            };
        }
    }, [session?.accessToken, socket, addActivity, setUnreadCount, fetchActivities]);
};
