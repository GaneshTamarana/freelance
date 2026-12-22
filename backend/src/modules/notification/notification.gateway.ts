import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  WsException,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger, UseGuards } from '@nestjs/common';
import { WsJwtGuard } from '../../shared/guards/ws-jwt.guard.js';
import { getAllowedOrigins } from '../../config/cors.config.js';

@WebSocketGateway({
  cors: {
    origin: getAllowedOrigins(),
    credentials: true,
  },
  transports: ['websocket'],
  namespace: '/notifications',
})
@UseGuards(WsJwtGuard)
export class NotificationGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer() server: Server;
  private logger: Logger = new Logger('NotificationGateway');

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('join_user_room')
  handleJoinUserRoom(
    @MessageBody() data: { userId: string },
    @ConnectedSocket() client: Socket,
  ) {
    if (!data?.userId) throw new WsException('userId is required');

    const authenticatedUserId =
      client.data.user?.sub || client.data.user?.userId;
    if (!authenticatedUserId || authenticatedUserId !== data?.userId) {
      throw new WsException("Forbidden: cannot join another user's room");
    }

    const room = `user:${data.userId}`;
    client.join(room);
    this.logger.log(`Client ${client.id} joined personal room ${room}`);
    return { status: 'joined', room };
  }

  emitNotification(userId: string, notification: any) {
    if (!this.server) {
      this.logger.warn(`emitNotification failed: Server is not initialized`);
      return;
    }
    const room = `user:${userId}`;
    this.server.to(room).emit('notification', notification);
    this.logger.log(`Pushed notification to ${room}`);
  }
}
