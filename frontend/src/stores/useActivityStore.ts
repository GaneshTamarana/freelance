import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import apiClient from '@/lib/api-client';

export interface Activity {
    _id: string;
    userId: string;
    actorId: {
        _id: string;
        firstName?: string;
        lastName?: string;
        name?: string;
        avatar?: string;
        username?: string;
    };
    type: 'mention' | 'reply' | 'follow' | 'meeting_invite' | 'meeting_update' | 'meeting_reminder' | 'community_added' | 'group_added' | 'post_like' | 'post_comment' | 'post_share' | 'direct_message' | 'system_alert'
    | 'freelance_order_placed' | 'freelance_order_accepted' | 'freelance_order_declined' | 'freelance_order_completed' | 'freelance_order_cancelled'
    | 'freelance_milestone_done' | 'freelance_payment_released' | 'freelance_dispute_raised' | 'freelance_proposal_accepted'
    | 'live_upcoming' | 'live_started';
    entityType: string;
    entityId: string;
    content?: string;
    metadata?: any;
    isRead: boolean;
    createdAt: string;
}

const STALE_TIME = Infinity;

interface ActivityState {
    activities: Activity[];
    unreadCount: number;
    isLoading: boolean;
    _lastUnreadFetch: number;

    fetchActivities: (filter?: string) => Promise<void>;
    fetchUnreadCount: () => Promise<void>;
    markAsRead: (id: string) => Promise<void>;
    markAllRead: () => Promise<void>;
    addActivityFromSocket: (activity: Activity) => void;
    setUnreadCountFromSocket: (count: number) => void;
}

export const useActivityStore = create<ActivityState>()(
    persist(
        (set, get) => ({
            activities: [],
            unreadCount: 0,
            isLoading: false,
            _lastUnreadFetch: 0,

            fetchActivities: async (filter = 'all') => {
                set({ isLoading: true });
                try {
                    const { data } = await apiClient.get<Activity[]>('/activity', {
                        params: { filter, page: 1, limit: 30 }
                    });
                    set(state => ({
                        activities: state.unreadCount === 0 ? data.map(a => ({ ...a, isRead: true })) : data
                    }));
                } catch (error: any) {
                    // Standardize error handling: log as warning in dev to prevent console pollution
                    if (process.env.NODE_ENV === 'development') {
                        console.warn('[useActivityStore] fetchActivities error (background sync failed):', error.message || error);
                    } else {
                        console.error('[useActivityStore] fetchActivities error:', error);
                    }
                } finally {
                    set({ isLoading: false });
                }
            },

            fetchUnreadCount: async () => {
                const { _lastUnreadFetch } = get();
                if (_lastUnreadFetch && Date.now() - _lastUnreadFetch < STALE_TIME) return;
                try {
                    const { data } = await apiClient.get<{ count: number }>('/activity/unread-count');
                    set({ unreadCount: data.count, _lastUnreadFetch: Date.now() });
                } catch (error: any) {
                    if (error.message === 'Network Error') {
                        console.warn('[useActivityStore] Backend unreachable for unread count');
                    } else {
                        console.error('[useActivityStore] fetchUnreadCount error:', error);
                    }
                }
            },

            markAsRead: async (id) => {
                set(state => ({
                    activities: state.activities.map(a => a._id === id ? { ...a, isRead: true } : a),
                    unreadCount: Math.max(0, state.unreadCount - 1)
                }));
                try {
                    await apiClient.patch(`/activity/${id}/read`, {});
                } catch (error) {
                    console.error('[useActivityStore] markAsRead error:', error);
                }
            },

            markAllRead: async () => {
                set(state => ({
                    activities: state.activities.map(a => ({ ...a, isRead: true })),
                    unreadCount: 0
                }));
                try {
                    await apiClient.post('/activity/mark-all-read', {});
                } catch (error) {
                    console.error('[useActivityStore] markAllRead error:', error);
                }
            },

            addActivityFromSocket: (activity) => {
                set(state => {
                    const exists = state.activities.some(a => a._id === activity._id);
                    if (exists) return state;
                    return {
                        activities: [activity, ...state.activities],
                        unreadCount: state.unreadCount + 1
                    };
                });
            },

            setUnreadCountFromSocket: (count) => {
                set({ unreadCount: count, _lastUnreadFetch: Date.now() });
            }
        }),
        {
            name: 'activity-store-storage',
            partialize: (state) => ({
                unreadCount: state.unreadCount,
                _lastUnreadFetch: state._lastUnreadFetch,
            }),
        })
);

