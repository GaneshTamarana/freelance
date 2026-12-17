"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { io, Socket } from "socket.io-client";
import { useSession } from "next-auth/react";
import { useActivityStore } from "@/stores/useActivityStore";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

interface SocketContextType {
    socket: Socket | null;
    isConnected: boolean;
}

const SocketContext = createContext<SocketContextType>({
    socket: null,
    isConnected: false,
});

export const useSocket = () => useContext(SocketContext);

export default function SocketProvider({
    children,
}: {
    children: React.ReactNode;
}) {
    const { data: session } = useSession();
    const queryClient = useQueryClient();
    const [socket, setSocket] = useState<Socket | null>(null);
    const [isConnected, setIsConnected] = useState(false);
    const addActivityFromSocket = useActivityStore(s => s.addActivityFromSocket);
    const setUnreadCountFromSocket = useActivityStore(s => s.setUnreadCountFromSocket);

    useEffect(() => {
        if (!session?.user?.id) {
            if (socket) {
                socket.disconnect();
                setSocket(null);
                setIsConnected(false);
            }
            return;
        }

        // Resolve socket URL: connect directly to backend on local dev to bypass
        // Turbopack/Next.js dev proxy (which drops long-lived polling connections).
        // In production use the same-origin URL so traffic goes through the
        // reverse-proxy / load-balancer (no CORS, no mixed-content issues).
        const envUrl = process.env.NEXT_PUBLIC_API_URL;
        const isLocalDev = !envUrl || envUrl.includes('localhost') || envUrl.includes('127.0.0.1');
        const isProdDomain = typeof window !== 'undefined'
            && !window.location.hostname.includes('localhost')
            && !window.location.hostname.includes('127.0.0.1');

        let url: string;
        if (!isLocalDev || isProdDomain) {
            // Production: same-origin so NGINX/load-balancer routes the WS upgrade.
            url = typeof window !== 'undefined'
                ? `${window.location.protocol}//${window.location.host}`
                : (envUrl || 'http://localhost:3000');
        } else {
            // Local dev: bypass Next.js proxy, hit backend directly.
            url = (envUrl || 'http://127.0.0.1:4000')
                .replace(/\/api\/v1\/?$/, '')
                .replace(/\/api\/?$/, '');
        }

        const socketInstance = io(url, {
            auth: {
                token: (session as any).accessToken, // Adjust based on your session structure
            },
            query: {
                userId: session.user.id,
            },
            transports: ["websocket"],
            autoConnect: false,
            reconnection: true,
            reconnectionAttempts: 5,
            reconnectionDelay: 2000,
            reconnectionDelayMax: 30000,
            timeout: 10000,
        });

        socketInstance.connect();

        socketInstance.on("connect", () => {
            console.log("Socket connected:", socketInstance.id);
            setIsConnected(true);
        });

        socketInstance.on("disconnect", () => {
            console.log("Socket disconnected");
            setIsConnected(false);
        });

        socketInstance.on("activity:new", (activity) => {
            addActivityFromSocket(activity);

            if (activity.type !== 'direct_message') {
                const actorName = activity.actorId?.firstName
                    ? `${activity.actorId.firstName} ${activity.actorId.lastName || ''}`.trim()
                    : activity.actorId?.name || activity.actorId?.username || 'FreelanceHub';

                toast(actorName, {
                    description: activity.content || `New ${activity.type.replace(/_/g, ' ')}`,
                    icon: '🔔'
                });
            }
        });

        socketInstance.on("activity:unread_count", ({ count }) => {
            setUnreadCountFromSocket(count);
        });

        socketInstance.on("follow-update", (payload: { followerId: string; followingId: string; action: 'follow' | 'unfollow' }) => {
            if (payload.followerId === session.user.id) {
                queryClient.invalidateQueries({ queryKey: ['stories', 'feed'] });
            }
        });

        setSocket(socketInstance);

        return () => {
            socketInstance.disconnect();
        };
    }, [session?.user?.id]); // Re-connect only if user changes

    return (
        <SocketContext.Provider value={{ socket, isConnected }}>
            {children}
        </SocketContext.Provider>
    );
}

