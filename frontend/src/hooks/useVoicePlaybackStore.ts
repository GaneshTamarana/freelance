import { create } from 'zustand';

interface TypingUser {
    name: string;
    avatar?: string;
    timestamp: number;
}

interface VoicePlaybackState {
    activeAudioId: string | null;
    isPlaying: boolean;
    currentTime: number;
    duration: number;
    playbackRate: number;
    typingUsers: Map<string, Map<string, TypingUser>>;
    setActiveAudio: (id: string | null, duration?: number) => void;
    setPlaying: (playing: boolean) => void;
    setCurrentTime: (time: number) => void;
    setPlaybackRate: (rate: number) => void;
    setTyping: (conversationId: string, userId: string, info: TypingUser) => void;
    removeTyping: (conversationId: string, userId: string) => void;
}

export const useVoicePlaybackStore = create<VoicePlaybackState>((set) => ({
    activeAudioId: null,
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    playbackRate: 1,
    typingUsers: new Map(),
    setActiveAudio: (id, duration = 0) => set((state) => {
        if (state.activeAudioId !== id) {
            return { activeAudioId: id, currentTime: 0, duration, isPlaying: !!id };
        }
        return {};
    }),
    setPlaying: (playing) => set({ isPlaying: playing }),
    setCurrentTime: (time) => set({ currentTime: time }),
    setPlaybackRate: (rate) => set({ playbackRate: rate }),
    setTyping: (conversationId, userId, info) => set((state) => {
        const nextMap = new Map(state.typingUsers);
        const convUsers = new Map(nextMap.get(conversationId) || new Map());
        convUsers.set(userId, info);
        nextMap.set(conversationId, convUsers);
        return { typingUsers: nextMap };
    }),
    removeTyping: (conversationId, userId) => set((state) => {
        const nextMap = new Map(state.typingUsers);
        const convUsers = new Map(nextMap.get(conversationId) || new Map());
        convUsers.delete(userId);
        if (convUsers.size === 0) {
            nextMap.delete(conversationId);
        } else {
            nextMap.set(conversationId, convUsers);
        }
        return { typingUsers: nextMap };
    }),
}));
