import { create } from 'zustand';
import { OrderDetails, Message, ActivityLog, Milestone } from '../types';

interface WorkroomState {
    order: (OrderDetails & { isClient?: boolean; _id?: string }) | null;
    messages: Message[];
    activities: ActivityLog[];
    isSubmittingDelivery: boolean;
    isReviewingRevision: boolean;
    activeMilestoneId: string | null;

    // Actions
    setOrder: (order: OrderDetails & { isClient?: boolean; _id?: string }) => void;
    setMessages: (messages: Message[]) => void;
    setActivities: (activities: ActivityLog[]) => void;
    setMilestoneFilter: (id: string | null) => void;
    addMessage: (message: Message) => void;
    addActivity: (activity: ActivityLog) => void;
    updateMilestoneStatus: (id: string, status: Milestone['status']) => void;
    setSubmittingDelivery: (isOpen: boolean) => void;
    setReviewingRevision: (isOpen: boolean) => void;
    setShowRevisionModal: (isOpen: boolean) => void;
}

// Granular selector hooks — components subscribing to these will only re-render
// when their specific slice changes, not on every unrelated store mutation.
export const useWorkroomOrder = () => useWorkroomStore((s) => s.order);
export const useWorkroomMessages = () => useWorkroomStore((s) => s.messages);
export const useWorkroomActivities = () => useWorkroomStore((s) => s.activities);
export const useWorkroomUI = () =>
  useWorkroomStore((s) => ({
    isSubmittingDelivery: s.isSubmittingDelivery,
    isReviewingRevision: s.isReviewingRevision,
    activeMilestoneId: s.activeMilestoneId,
  }));

export const useWorkroomStore = create<WorkroomState>((set) => ({
    order: null,
    messages: [],
    activities: [],
    isSubmittingDelivery: false,
    isReviewingRevision: false,
    activeMilestoneId: null,

    setOrder: (order) => set({ order }),
    setMessages: (messages) => set({ messages }),
    setActivities: (activities) => set({ activities }),
    setMilestoneFilter: (id) => set({ activeMilestoneId: id }),
    addMessage: (message) => set((state) => ({ messages: [...state.messages, message] })),
    addActivity: (activity) => set((state) => ({ activities: [activity, ...state.activities] })),
    updateMilestoneStatus: (id, status) => set((state) => ({
        order: state.order ? {
            ...state.order,
            milestones: state.order.milestones.map(m => m.id === id ? { ...m, status } : m)
        } : null
    })),
    setSubmittingDelivery: (isOpen) => set({ isSubmittingDelivery: isOpen }),
    setReviewingRevision: (isOpen) => set({ isReviewingRevision: isOpen }),
    setShowRevisionModal: (isOpen) => set({ isReviewingRevision: isOpen }),
}));
