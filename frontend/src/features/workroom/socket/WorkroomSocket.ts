import { useEffect, useRef, useState } from 'react';
import { socketService } from '@/lib/socket';
import { Socket } from 'socket.io-client';

export function useWorkroomSocket(workroomId: string, token?: string) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (!workroomId || !token) return;

    const ws = socketService.getSocket('/work', token);
    setSocket(ws);

    const handleConnect = () => {
      setIsConnected(true);
      ws.emit('workroom:join', { workroomId });
    };

    const handleDisconnect = () => {
      setIsConnected(false);
    };

    if (ws.connected) {
      handleConnect();
    }

    ws.on('connect', handleConnect);
    ws.on('disconnect', handleDisconnect);

    return () => {
      ws.off('connect', handleConnect);
      ws.off('disconnect', handleDisconnect);
      if (ws.connected) {
        ws.emit('workroom:leave', { workroomId });
      }
    };
  }, [workroomId, token]);

  return { socket, isConnected };
}
