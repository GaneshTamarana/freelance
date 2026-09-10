import { io, Socket } from 'socket.io-client';
import { getSocketUrl } from './api-client';

const SOCKET_URL = getSocketUrl();


class SocketService {
    private sockets: Map<string, Socket> = new Map();

    getSocket(namespace: string = '/', token?: string): Socket {
        const existing = this.sockets.get(namespace);

        // If a cached socket exists but is already disconnected (e.g. after a
        // page reload or tab switch), remove it so we create a fresh connection.
        // Reusing a dead socket means the 'connect' event never re-fires and
        // START_SESSION is never emitted, causing the "Initializing Session..."
        // hang.
        if (existing) {
            if (existing.connected) {
                return existing;
            }
            // Socket is dead — clean it up before making a new one.
            existing.removeAllListeners();
            existing.disconnect();
            this.sockets.delete(namespace);
        }

        const socket = io(`${SOCKET_URL}${namespace === '/' ? '' : namespace}`, {
            withCredentials: true,
            autoConnect: true,
            auth: { token }, // Pass JWT token on handshake
            reconnection: true,
            reconnectionAttempts: 20, // Sturdier reconnect ceiling to absorb transient outages
            reconnectionDelay: 1000, // Initial delay
            reconnectionDelayMax: 10000, // Exponential backoff max delay
            randomizationFactor: 0.5, // 50% random jitter to distribute reconnect storm waves
            timeout: 10000,
            // Use websocket transport primarily to avoid HTTP 400 polling errors on session mismatch
            transports: ['websocket'],
        });

        this.sockets.set(namespace, socket);
        return socket;
    }

    disconnect(namespace: string = '/') {
        const socket = this.sockets.get(namespace);
        if (socket) {
            socket.removeAllListeners();
            socket.disconnect();
            this.sockets.delete(namespace);
        }
    }
}

export const socketService = new SocketService();

