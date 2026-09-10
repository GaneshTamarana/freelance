import { useEffect, useRef } from "react";
import { socketService } from "@/lib/socket";
import { useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { useWorkroomStore } from "../store/workroomStore";

export function useWorkroomSocket(orderId: string, orderDisplayId?: string) {
    const queryClient = useQueryClient();
    const socketRef = useRef<any>(null);
    const { data: session } = useSession();

    useEffect(() => {
        const userId = (session?.user as any)?.id;
        if (!userId || !orderId) return;

        const socket = socketService.getSocket('/freelance', (session as any).accessToken);

        socketRef.current = socket;

        const handleConnect = () => {
            // Join the order room (display ID, e.g. ORD-xxx)
            if (orderDisplayId) {
                socket.emit('join_order', { orderId: orderDisplayId });
            }
            // Join the user's personal room so emitToUser() events reach us
            socket.emit('join_user', { userId });
        };
        socket.on('connect', handleConnect);

        /** Force a full data refresh from the server. */
        const invalidateOrder = () => {
            queryClient.invalidateQueries({ queryKey: ['order', orderId] });
            queryClient.invalidateQueries({ queryKey: ['milestones', orderId] });

            // Also invalidate global dashboard queries to ensure stats are in sync
            queryClient.invalidateQueries({ queryKey: ['seller-orders'] });
            queryClient.invalidateQueries({ queryKey: ['seller-analytics'] });
            queryClient.invalidateQueries({ queryKey: ['client-orders'] });
            queryClient.invalidateQueries({ queryKey: ['client-analytics'] });
        };

        /**
         * For status transitions we also patch the Zustand store immediately so the
         * UI responds before the network round-trip completes.
         */
        const handleOrderUpdate = (payload?: any) => {
            if (payload?.status) {
                useWorkroomStore.setState((state) => ({
                    order: state.order ? {
                        ...state.order,
                        status: payload.status!,
                        deliveryNote: payload.deliveryNote !== undefined ? payload.deliveryNote : state.order.deliveryNote,
                        deliveryUrl: payload.deliveryUrl !== undefined ? payload.deliveryUrl : state.order.deliveryUrl,
                        deliveryFiles: payload.deliveryFiles !== undefined ? payload.deliveryFiles : state.order.deliveryFiles,
                        deliveredAt: payload.deliveredAt !== undefined ? payload.deliveredAt : state.order.deliveredAt,
                    } : null,
                }));
            }
            invalidateOrder();
        };

        const handleNewMessage = (payload?: any) => {
            if (payload) {
                // Optimistically append the incoming message to the store
                useWorkroomStore.setState((state) => {
                    const msg = {
                        ...payload,
                        id: payload._id?.toString() || payload.id || `msg-${Date.now()}`,
                    };
                    const exists = state.messages.some((m) => m.id === msg.id);
                    return exists ? {} : { messages: [...state.messages, msg] };
                });
            }
            queryClient.invalidateQueries({ queryKey: ['order', orderId] });
            queryClient.invalidateQueries({ queryKey: ['messages', orderId] });
        };

        const handleDeliverySubmitted = (payload?: any) => {
            toast.info("A new delivery has been submitted!");
            handleOrderUpdate(payload);
        };

        const handleDeliveryApproved = (payload?: any) => {
            toast.success("Delivery approved and funds released!");
            handleOrderUpdate(payload);
        };

        const handleFundsReleased = (payload?: any) => {
            handleOrderUpdate(payload);
        };

        // payment:verified is sent to the user's personal room after checkout — use it
        // to refresh the workroom without requiring a manual page reload.
        const handlePaymentVerified = () => {
            invalidateOrder();
        };

        socket.on('order_updated', handleOrderUpdate);
        socket.on('new_message', handleNewMessage);
        socket.on('delivery.submitted', handleDeliverySubmitted);
        socket.on('delivery.approved', handleDeliveryApproved);
        socket.on('payment:funds_released', handleFundsReleased);
        socket.on('workroom.activated', handleOrderUpdate);
        socket.on('dispute.raised', handleOrderUpdate);
        socket.on('payment:verified', handlePaymentVerified);

        return () => {
            socket.off('order_updated', handleOrderUpdate);
            socket.off('new_message', handleNewMessage);
            socket.off('delivery.submitted', handleDeliverySubmitted);
            socket.off('delivery.approved', handleDeliveryApproved);
            socket.off('payment:funds_released', handleFundsReleased);
            socket.off('workroom.activated', handleOrderUpdate);
            socket.off('dispute.raised', handleOrderUpdate);
            socket.off('payment:verified', handlePaymentVerified);
            if (orderDisplayId) socket.emit('leave_order', { orderId: orderDisplayId });
            socket.off('connect', handleConnect);
        };
    }, [orderId, orderDisplayId, session?.user?.id]);

    return socketRef.current;
}
