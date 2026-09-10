import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
  WsException,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger, UseGuards } from '@nestjs/common';
import { WsJwtGuard } from '../../auth/guards/ws-jwt.guard.js';
import { getAllowedOrigins } from '../../../config/cors.config.js';

@WebSocketGateway({
  cors: {
    origin: getAllowedOrigins(),
    credentials: true,
  },
  transports: ['websocket'],
  namespace: '/course-chat',
})
@UseGuards(WsJwtGuard)
export class CourseChatGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer() server: Server;
  private logger: Logger = new Logger('CourseChatGateway');

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
    if (client.data.courseId) {
      const courseId = client.data.courseId;
      const room = client.nsp.adapter.rooms.get(`course-chat:${courseId}`);
      const count = room ? room.size : 0;
      this.server
        .to(`course-chat:${courseId}`)
        .emit('viewer-count-updated', count);
    }
  }

  @SubscribeMessage('join-course-chat')
  handleJoinCourse(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { courseId: string },
  ) {
    const user = client.data.user;
    if (!user) throw new WsException('Not authenticated');
    if (!data?.courseId) throw new WsException('courseId is required');

    client.join(`course-chat:${data.courseId}`);
    client.data.courseId = data.courseId;
    this.logger.log(
      `User ${user.firstName || user.sub} joined live chat for course ${data.courseId}`,
    );

    const room = client.nsp.adapter.rooms.get(`course-chat:${data.courseId}`);
    const count = room ? room.size : 0;
    this.server
      .to(`course-chat:${data.courseId}`)
      .emit('viewer-count-updated', count);

    // Broadcast that a user has joined
    this.server.to(`course-chat:${data.courseId}`).emit('user-joined', {
      user: {
        id: user.sub,
        name: `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'User',
        avatar: user.avatar,
      },
      timestamp: new Date(),
    });
  }

  @SubscribeMessage('leave-course-chat')
  handleLeaveCourse(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { courseId: string },
  ) {
    if (!data?.courseId) throw new WsException('courseId is required');
    client.leave(`course-chat:${data.courseId}`);
    this.logger.log(`User left live chat for course ${data.courseId}`);

    const room = client.nsp.adapter.rooms.get(`course-chat:${data.courseId}`);
    const count = room ? room.size : 0;
    this.server
      .to(`course-chat:${data.courseId}`)
      .emit('viewer-count-updated', count);
  }

  @SubscribeMessage('send-course-message')
  handleSendCourseMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { courseId: string; text: string },
  ) {
    const user = client.data.user;
    if (!user) throw new WsException('Not authenticated');
    if (!data?.courseId) throw new WsException('courseId is required');
    if (!data?.text) throw new WsException('text is required');

    const message = {
      id: Date.now(),
      user: `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'User',
      avatar: user.avatar,
      initials: user.firstName?.[0] || 'U',
      time: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
      text: data.text,
      color: 'bg-blue-600',
      userId: user.sub,
    };

    this.logger.log(
      `Message from ${message.user} in course ${data.courseId}: ${data.text}`,
    );

    this.server
      .to(`course-chat:${data.courseId}`)
      .emit('new-course-message', message);
    return message;
  }
}
