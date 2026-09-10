"use client";

import { create } from "zustand";
import apiClient from "@/lib/api-client";
import { toast } from "sonner";

export interface SuggestedUser {
    _id: string;
    firstName?: string;
    lastName?: string;
    name?: string;
    avatar?: string;
    email?: string;
    professionalHeadline?: string;
    bio?: string;
    role?: string;
    mutualCount: number;
}

interface SocialState {
    suggestedUsers: SuggestedUser[];
    followingIds: Set<string>;
    isLoadingSuggested: boolean;
    followingInProgress: Set<string>;
    hasMoreSuggested: boolean;
    currentSuggestedPage: number;

    fetchSuggestedUsers: (limit?: number, page?: number, append?: boolean) => Promise<void>;
    fetchFollowingIds: () => Promise<boolean>;
    toggleFollow: (userId: string) => Promise<void>;
    getContacts: () => Promise<any[]>;
    fetchFollowers: (userId: string) => Promise<any[]>;
    fetchFollowing: (userId: string) => Promise<any[]>;
}

/** Simple retry with exponential backoff for transient network errors. */
async function withRetry<T>(fn: () => Promise<T>, retries = 3, delayMs = 1000): Promise<T> {
    let lastErr: any;
    for (let attempt = 0; attempt <= retries; attempt++) {
        try {
            return await fn()
        } catch (err: any) {
            lastErr = err
            // Only retry on network errors (no response), not on 4xx/5xx
            const isNetworkError = !err.response
            if (!isNetworkError || attempt === retries) break
            // Exponential backoff: 1s, 2s, 4s
            await new Promise((r) => setTimeout(r, delayMs * Math.pow(2, attempt)))
        }
    }
    throw lastErr
}

export const useSocial = create<SocialState>((set, get) => ({
    suggestedUsers: [],
    followingIds: new Set(),
    isLoadingSuggested: false,
    followingInProgress: new Set(),
    hasMoreSuggested: true,
    currentSuggestedPage: 1,

    fetchSuggestedUsers: async (limit = 10, page = 1, append = false) => {
        set({ isLoadingSuggested: true });
        try {
            const { data } = await withRetry(() =>
                apiClient.get<SuggestedUser[]>(`/social/suggested?limit=${limit}&page=${page}`)
            );
            const normalised = data.map((u: any) => ({
                ...u,
                _id: u._id?.toString?.() ?? u._id,
            }));
            
            set((state) => ({
                suggestedUsers: append ? [...state.suggestedUsers, ...normalised] : normalised,
                hasMoreSuggested: normalised.length === limit,
                currentSuggestedPage: page,
            }));
        } catch (err: any) {
            const isNetworkError = !err.response;
            const message = err?.message ?? "Unknown error";
            console.warn("Could not load suggested users:", message);
            
            // Only notify user for network errors, not for auth or expected empty states
            if (isNetworkError) {
                toast.error(
                    "Unable to connect to the backend. Please ensure the server is running.",
                    { duration: 5000 }
                );
            }
        } finally {
            set({ isLoadingSuggested: false });
        }
    },

    fetchFollowingIds: async () => {
        try {
            const { data } = await withRetry(() =>
                apiClient.get<string[]>("/social/following-ids")
            );
            set({ followingIds: new Set(data) });
            return true;
        } catch (err: any) {
            const isNetworkError = !err.response;
            const message = err?.response?.data?.message ?? err?.message ?? "Unknown error";
            console.error("Could not load following IDs:", message);
            
            // Only show user-facing toast for network errors (backend unreachable)
            // since auth errors (401) are handled by the interceptor and other 
            // errors are expected in various UI states
            if (isNetworkError) {
                toast.error(
                    "Unable to connect to the backend. Please ensure the server is running.",
                    { duration: 5000 }
                );
            }
            return false;
        }
    },

    toggleFollow: async (userId: string) => {
        // Optimistic update
        const prev = new Set(get().followingIds);
        const isNowFollowing = !prev.has(userId);
        const next = new Set(prev);
        if (isNowFollowing) next.add(userId); else next.delete(userId);

        set((s) => ({
            followingIds: next,
            followingInProgress: new Set([...s.followingInProgress, userId]),
            suggestedUsers: isNowFollowing
                ? s.suggestedUsers.filter((u) => u._id !== userId)
                : s.suggestedUsers,
        }));

        try {
            const { data } = await withRetry(() =>
                apiClient.post<{ following: boolean; status?: 'pending' | 'accepted' }>(`/social/toggle/${userId}`)
            );
            // Confirm with server truth
            set((s) => {
                const confirmed = new Set(s.followingIds);
                if (data.following) confirmed.add(userId); else confirmed.delete(userId);
                return { followingIds: confirmed };
            });
            if (data.status === 'pending') {
                toast.success("Follow request sent!");
            } else if (data.status === 'accepted') {
                toast.success("Followed!");
            } else {
                toast.success("Unfollowed!");
            }
        } catch (err: any) {
            // Rollback optimistic update
            set((s) => ({
                followingIds: prev,
                // Restore user to suggestions if we rolled back a follow
                suggestedUsers: isNowFollowing
                    ? s.suggestedUsers // can't easily restore, just leave as-is
                    : s.suggestedUsers,
            }));
            const msg = err?.response?.data?.message ?? err?.message;
            if (msg) {
                toast.error(msg);
            } else {
                toast.error("Could not update follow status — please try again.");
            }
        } finally {
            set((s) => {
                const inProgress = new Set(s.followingInProgress);
                inProgress.delete(userId);
                return { followingInProgress: inProgress };
            });
        }
    },

    getContacts: async () => {
        try {
            const { data } = await withRetry(() => apiClient.get("/social/contacts"));
            return data;
        } catch (err: any) {
            const isNetworkError = !err.response;
            const message = err?.message ?? "Unknown error";
            console.warn("Could not fetch contacts:", message);
            
            if (isNetworkError) {
                toast.error(
                    "Unable to connect to the backend. Please ensure the server is running.",
                    { duration: 5000 }
                );
            }
            return [];
        }
    },

    fetchFollowers: async (userId: string) => {
        try {
            const { data } = await withRetry(() =>
                apiClient.get(`/social/followers/${userId}`)
            );
            return data;
        } catch (err: any) {
            const isNetworkError = !err.response;
            const message = err?.message ?? "Unknown error";
            console.warn("Could not fetch followers:", message);
            
            if (isNetworkError) {
                toast.error(
                    "Unable to connect to the backend. Please ensure the server is running.",
                    { duration: 5000 }
                );
            }
            return [];
        }
    },

    fetchFollowing: async (userId: string) => {
        try {
            const { data } = await withRetry(() =>
                apiClient.get(`/social/following/${userId}`)
            );
            return data;
        } catch (err: any) {
            const isNetworkError = !err.response;
            const message = err?.message ?? "Unknown error";
            console.warn("Could not fetch following:", message);
            
            if (isNetworkError) {
                toast.error(
                    "Unable to connect to the backend. Please ensure the server is running.",
                    { duration: 5000 }
                );
            }
            return [];
        }
    },
}));
