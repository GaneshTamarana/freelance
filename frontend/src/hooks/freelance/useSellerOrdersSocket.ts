'use client';

import { useEffect, useRef } from "react";
import { socketService } from "@/lib/socket";
import { useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { toast } from "sonner";

export function useSellerOrdersSocket() {
    const queryClient = useQueryClient();
    const socketRef = useRef<any>(null);
    const { data: session } = useSession();

    useEffect(() => {
        if (!session?.user?.id) return;

        const socket = socketService.getSocket('/freelance', (session as any).accessToken);

        socketRef.current = socket;

        const handleConnect = () => {
            socket.emit('join_user', { userId: session.user.id });
        };
        socket.on('connect', handleConnect);

        // Debounce order-related invalidations so rapid events don't cascade
        // into multiple simultaneous network requests.
        let orderDebounceTimer: ReturnType<typeof setTimeout> | null = null;
        const invalidateOrdersDebounced = () => {
            if (orderDebounceTimer) clearTimeout(orderDebounceTimer);
            orderDebounceTimer = setTimeout(() => {
                queryClient.invalidateQueries({ queryKey: ['seller-orders'] });
                queryClient.invalidateQueries({ queryKey: ['seller-analytics'] });
            }, 300);
        };

        const handleNotification = (payload: any) => {
            if (payload.type === 'order.request.received' || payload.type === 'order.accepted' || payload.type === 'order.cancelled') {
                toast.info(payload.title || "New update received", { description: payload.message });
                invalidateOrdersDebounced();
            } else if (payload.type === 'gig.published') {
                toast.info(payload.title || "Gig update", { description: payload.message });
                queryClient.invalidateQueries({ queryKey: ['my-gigs'] });
            }
        };

        const handleRequestReceived = () => {
            toast.info("You received a new gig request!", { description: "Check your workroom to accept or decline." });
            invalidateOrdersDebounced();
        };

        const handleOrderAccepted = () => { invalidateOrdersDebounced(); };

        const handleWorkroomActivated = () => {
            toast.success("Order funded! You can now start working.");
            invalidateOrdersDebounced();
        };

        const handleOrderUpdated = () => { invalidateOrdersDebounced(); };

        // gig_updated only affects the gig list — not orders or analytics
        const handleGigUpdated = (data: any) => {
            queryClient.invalidateQueries({ queryKey: ['my-gigs'] });
            if (data?.type === 'gig.published') {
                toast.success("Your gig is now live!");
            }
        };

        socket.on('notification', handleNotification);
        socket.on('order.request.received', handleRequestReceived);
        socket.on('order.accepted', handleOrderAccepted);
        socket.on('workroom.activated', handleWorkroomActivated);
        socket.on('order_updated', handleOrderUpdated);
        socket.on('gig_updated', handleGigUpdated);

        return () => {
            if (orderDebounceTimer) clearTimeout(orderDebounceTimer);
            socket.off('connect', handleConnect);
            socket.off('notification', handleNotification);
            socket.off('order.request.received', handleRequestReceived);
            socket.off('order.accepted', handleOrderAccepted);
            socket.off('workroom.activated', handleWorkroomActivated);
            socket.off('order_updated', handleOrderUpdated);
            socket.off('gig_updated', handleGigUpdated);
        };
    }, [session?.user?.id, queryClient]);

    return socketRef.current;
}

