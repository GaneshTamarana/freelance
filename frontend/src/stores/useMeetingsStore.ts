import { create } from 'zustand';
import apiClient from '@/lib/api-client';
import { toast } from 'sonner';

export interface MeetingParticipant {
    _id: string;
    firstName?: string;
    lastName?: string;
    name?: string;
    avatar?: string;
    email?: string;
}

export interface Meeting {
    _id: string;
    title: string;
    description?: string;
    hostId: MeetingParticipant;
    participants: MeetingParticipant[];
    startTime: string;
    endTime: string;
    roomId: string;
    meetingLink: string;
    status: 'scheduled' | 'ongoing' | 'completed' | 'cancelled';
    createdAt: string;
}

export interface MeetingNotification {
    _id: string;
    userId: string;
    type: string;
    title: string;
    message: string;
    meta: {
        meetingId?: string;
        startTime?: string;
        endTime?: string;
        meetingLink?: string;
    };
    isRead: boolean;
    createdAt: string;
}

interface MeetingsState {
    meetings: Meeting[];
    notifications: MeetingNotification[];
    unreadNotificationCount: number;
    isMeetingsLoading: boolean;
    isNotificationsLoading: boolean;
    isCreating: boolean;

    fetchMeetings: () => Promise<void>;
    fetchNotifications: () => Promise<void>;
    fetchUnreadCount: () => Promise<void>;
    createMeeting: (data: {
        title: string;
        description?: string;
        participantIds?: string[];
        startTime: string;
        endTime: string;
        conversationId?: string;
    }) => Promise<Meeting | null>;
    cancelMeeting: (id: string) => Promise<void>;
    markNotificationRead: (id: string) => Promise<void>;
    markAllNotificationsRead: () => Promise<void>;

    // Socket-driven updates
    addMeetingFromSocket: (meeting: Meeting) => void;
    updateMeetingFromSocket: (meeting: Meeting) => void;
    addNotificationFromSocket: (notification: MeetingNotification) => void;
    removeMeetingFromSocket: (meetingId: string) => void;
}

export const useMeetingsStore = create<MeetingsState>((set, get) => ({
    meetings: [],
    notifications: [],
    unreadNotificationCount: 0,
    isMeetingsLoading: false,
    isNotificationsLoading: false,
    isCreating: false,

    fetchMeetings: async () => {
        set({ isMeetingsLoading: true });
        try {
            const { data } = await apiClient.get<Meeting[]>('/meetings');
            set({ meetings: data });
        } catch (err: any) {
            console.error('[useMeetingsStore] fetchMeetings error:', err);
        } finally {
            set({ isMeetingsLoading: false });
        }
    },

    fetchNotifications: async () => {
        set({ isNotificationsLoading: true });
        try {
            const { data } = await apiClient.get<MeetingNotification[]>('/meetings/notifications');
            const list = Array.isArray(data) ? data : [];
            const unread = list.filter((n) => !n.isRead).length;
            set({ notifications: list, unreadNotificationCount: unread });
        } catch (err: any) {
            console.error('[useMeetingsStore] fetchNotifications error:', err);
        } finally {
            set({ isNotificationsLoading: false });
        }
    },

    fetchUnreadCount: async () => {
        try {
            const { data } = await apiClient.get<number>('/meetings/notifications/unread-count');
            set({ unreadNotificationCount: data });
        } catch (err: any) {
            console.error('[useMeetingsStore] fetchUnreadCount error:', err);
        }
    },

    createMeeting: async (meetingData) => {
        set({ isCreating: true });
        try {
            const { data } = await apiClient.post<Meeting>('/meetings', meetingData);
            set((state) => ({ meetings: [data, ...state.meetings] }));
            toast.success('Meeting scheduled successfully!');
            return data;
        } catch (err: any) {
            toast.error('Failed to schedule meeting. Please try again.');
            return null;
        } finally {
            set({ isCreating: false });
        }
    },

    cancelMeeting: async (id: string) => {
        try {
            await apiClient.delete(`/meetings/${id}`);
            set((state) => ({
                meetings: state.meetings.map((m) =>
                    m._id === id ? { ...m, status: 'cancelled' as const } : m
                ),
            }));
            toast.success('Meeting cancelled.');
        } catch (err: any) {
            toast.error('Failed to cancel meeting.');
        }
    },

    markNotificationRead: async (id: string) => {
        try {
            await apiClient.patch(`/meetings/notifications/${id}/read`);
            set((state) => {
                const updated = state.notifications.map((n) =>
                    n._id === id ? { ...n, isRead: true } : n
                );
                return {
                    notifications: updated,
                    unreadNotificationCount: updated.filter((n) => !n.isRead).length,
                };
            });
        } catch (err) {
            console.error('[useMeetingsStore] markNotificationRead error:', err);
        }
    },

    markAllNotificationsRead: async () => {
        try {
            await apiClient.patch('/meetings/notifications/read-all');
            set((state) => ({
                notifications: state.notifications.map((n) => ({ ...n, isRead: true })),
                unreadNotificationCount: 0,
            }));
        } catch (err) {
            console.error('[useMeetingsStore] markAllRead error:', err);
        }
    },

    // ── Socket-driven mutations ──────────────────────────────────────────────
    addMeetingFromSocket: (meeting) => {
        set((state) => {
            const exists = state.meetings.some((m) => m._id === meeting._id);
            if (exists) return state;
            return { meetings: [meeting, ...state.meetings] };
        });
    },

    updateMeetingFromSocket: (meeting) => {
        set((state) => ({
            meetings: state.meetings.map((m) => (m._id === meeting._id ? meeting : m)),
        }));
    },

    removeMeetingFromSocket: (meetingId) => {
        set((state) => ({
            meetings: state.meetings.map((m) =>
                m._id === meetingId ? { ...m, status: 'cancelled' as const } : m
            ),
        }));
    },

    addNotificationFromSocket: (notification) => {
        set((state) => {
            const exists = state.notifications.some((n) => n._id === notification._id);
            if (exists) return state;
            const updated = [notification, ...state.notifications];
            return {
                notifications: updated,
                unreadNotificationCount: updated.filter((n) => !n.isRead).length,
            };
        });
    },
}));
