import { create } from 'zustand';
import apiClient from '@/lib/api-client';

export interface CommunityGroup {
    _id: string;
    name: string;
    type: string;
    lastMessage?: any;
    participants?: any[];
}

export interface Community {
    _id: string;
    name: string;
    description: string;
    avatar?: string;
    creatorId: string;
    members: any[];
    groups: CommunityGroup[];
    announcementGroupId: string;
    createdAt: string;
}

interface CommunityState {
    communities: Community[];
    isLoading: boolean;
    error: string | null;

    // Pagination
    hasMore: boolean;
    page: number;
    isFetchingMore: boolean;

    fetchCommunities: () => Promise<void>;
    fetchMoreCommunities: () => Promise<void>;
    createCommunity: (data: { name: string; description?: string; avatar?: string }) => Promise<Community | null>;
    updateCommunity: (id: string, data: { name?: string; description?: string; avatar?: string }) => Promise<Community | null>;
    deleteCommunity: (id: string) => Promise<boolean>;
    addCommunityGroup: (communityId: string, data: { name: string, participantIds?: string[] }) => Promise<CommunityGroup | null>;
    removeGroupFromCommunity: (communityId: string, groupId: string) => Promise<boolean>;
    addExistingGroupToCommunity: (communityId: string, groupId: string) => Promise<CommunityGroup | null>;
    setCommunities: (communities: Community[]) => void;
    addOrUpdateCommunity: (community: Community) => void;
    removeCommunity: (communityId: string) => void;
    addGroupToCommunityLocal: (communityId: string, group: CommunityGroup) => void;
    updateGroupLastMessage: (groupId: string, message: any) => void;
    joinCommunity: (communityId: string) => Promise<Community | null>;
}

export const useCommunity = create<CommunityState>((set, get) => ({
    communities: [],
    isLoading: false,
    error: null,

    hasMore: true,
    page: 1,
    isFetchingMore: false,

    setCommunities: (communities) => set({ communities, isLoading: false, error: null }),

    addOrUpdateCommunity: (community) => set((state) => {
        const exists = state.communities.find(c => c._id === community._id);
        if (exists) {
            return { communities: state.communities.map(c => c._id === community._id ? community : c) };
        }
        return { communities: [community, ...state.communities] };
    }),

    removeCommunity: (communityId) => set((state) => ({
        communities: state.communities.filter(c => c._id !== communityId)
    })),

    addGroupToCommunityLocal: (communityId, group) => set((state) => {
        return {
            communities: state.communities.map((c) => {
                if (c._id === communityId) {
                    // prevent duplicate
                    if (c.groups.find(g => g._id === group._id)) return c;
                    return { ...c, groups: [...c.groups, group] };
                }
                return c;
            })
        };
    }),

    updateGroupLastMessage: (groupId, message) => set((state) => ({
        communities: state.communities.map((c) => ({
            ...c,
            groups: c.groups.map((g) => {
                if (g._id === groupId) {
                    return { ...g, lastMessage: message };
                }
                return g;
            })
        }))
    })),

    fetchCommunities: async () => {
        set({ isLoading: true, error: null, page: 1, hasMore: true });
        try {
            const { data } = await apiClient.get<{ communities: Community[], hasMore: boolean }>('/communities?page=1&limit=10');
            set({ communities: data.communities, hasMore: data.hasMore, isLoading: false });
        } catch (error: any) {
            set({ error: error.message, isLoading: false });
        }
    },

    fetchMoreCommunities: async () => {
        const { page, hasMore, isFetchingMore } = get();
        if (!hasMore || isFetchingMore) return;

        set({ isFetchingMore: true });
        const nextPage = page + 1;
        try {
            const { data } = await apiClient.get<{ communities: Community[], hasMore: boolean }>(`/communities?page=${nextPage}&limit=10`);
            set((state) => {
                const newCommunities = data.communities.filter(
                    (newComm) => !state.communities.some((existing) => existing._id === newComm._id)
                );
                return {
                    communities: [...state.communities, ...newCommunities],
                    page: nextPage,
                    hasMore: data.hasMore
                };
            });
        } catch (error: any) {
            console.error("Failed to fetch more communities", error);
        } finally {
            set({ isFetchingMore: false });
        }
    },

    createCommunity: async (payload) => {
        set({ isLoading: true, error: null });
        try {
            const { data } = await apiClient.post<Community>('/communities', payload);
            get().addOrUpdateCommunity(data);
            set({ isLoading: false });
            return data;
        } catch (error: any) {
            set({ error: error.message, isLoading: false });
            return null;
        }
    },

    updateCommunity: async (id, payload) => {
        set({ isLoading: true, error: null });
        try {
            const { data } = await apiClient.patch<Community>(`/communities/${id}`, payload);
            get().addOrUpdateCommunity(data);
            set({ isLoading: false });
            return data;
        } catch (error: any) {
            set({ error: error.message, isLoading: false });
            return null;
        }
    },

    deleteCommunity: async (id) => {
        try {
            await apiClient.delete(`/communities/${id}`);
            get().removeCommunity(id);
            return true;
        } catch (error) {
            console.error('Failed to delete community', error);
            return false;
        }
    },

    addCommunityGroup: async (communityId, payload) => {
        try {
            const { data } = await apiClient.post<CommunityGroup>(`/communities/${communityId}/groups`, payload);
            get().addGroupToCommunityLocal(communityId, data);
            return data;
        } catch (error) {
            console.error('Failed to create community group', error);
            return null;
        }
    },

    removeGroupFromCommunity: async (communityId, groupId) => {
        try {
            await apiClient.delete(`/communities/${communityId}/groups/${groupId}`);
            set((state) => ({
                communities: state.communities.map(c => c._id === communityId
                    ? { ...c, groups: c.groups.filter(g => g._id !== groupId) }
                    : c
                )
            }));
            return true;
        } catch (error) {
            console.error('Failed to remove group', error);
            return false;
        }
    },

    addExistingGroupToCommunity: async (communityId, groupId) => {
        try {
            const { data } = await apiClient.patch<CommunityGroup>(`/communities/${communityId}/groups/add`, { groupId });
            get().addGroupToCommunityLocal(communityId, data);
            return data;
        } catch (error) {
            console.error('Failed to add existing group', error);
            return null;
        }
    },

    joinCommunity: async (communityId: string) => {
        try {
            const { data } = await apiClient.post<Community>(`/communities/${communityId}/join`);
            get().addOrUpdateCommunity(data);
            return data;
        } catch (error) {
            console.error('Failed to join community', error);
            return null;
        }
    }
}));
