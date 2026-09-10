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
import { WsJwtGuard } from '../../../shared/guards/ws-jwt.guard.js';
import { WorkroomService } from '../services/workroom.service.js';
import { WorkroomMessageService } from '../services/workroom-message.service.js';
import { CreateMessageDto } from '../dto/create-message.dto.js';
import { JoinWorkroomDto } from '../dto/join-workroom.dto.js';
import { LeaveWorkroomDto } from '../dto/leave-workroom.dto.js';
import { getAllowedOrigins } from '../../../config/cors.config.js';

@WebSocketGateway({
  cors: {
    origin: getAllowedOrigins(),
    credentials: true,
  },
  transports: ['websocket'],
  namespace: 'work',
})
@UseGuards(WsJwtGuard)
export class WorkroomGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server: Server;
  private logger = new Logger('WorkroomGateway');

  constructor(
    private readonly workroomService: WorkroomService,
    private readonly messageService: WorkroomMessageService,
  ) {}

  async handleConnection(client: Socket) {
    this.logger.log(`Client connected to /work: ${client.id}`);
  }

  async handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected from /work: ${client.id}`);
  }

  @SubscribeMessage('workroom:join')
  async handleJoinWorkroom(
    @MessageBody() data: JoinWorkroomDto,
    @ConnectedSocket() client: Socket,
  ) {
    const userId = client.data.user?.userId || client.data.user?.sub;
    if (!userId) throw new WsException('Unauthorized');

    const workroom = await this.workroomService.findById(data.workroomId);
    if (!workroom) throw new WsException('Workroom not found');

    const isParticipant =
      workroom.clientId.toString() === userId ||
      workroom.freelancerId.toString() === userId;

    if (!isParticipant) {
      throw new WsException('Access denied: not a participant');
    }

    const room = `workroom_${data.workroomId}`;
    client.join(room);
    this.logger.log(`User ${userId} joined room ${room}`);
    return { status: 'joined', room };
  }

  @SubscribeMessage('workroom:leave')
  handleLeaveWorkroom(
    @MessageBody() data: LeaveWorkroomDto,
    @ConnectedSocket() client: Socket,
  ) {
    const room = `workroom_${data.workroomId}`;
    client.leave(room);
    this.logger.log(`Client ${client.id} left room ${room}`);
    return { status: 'left', room };
  }

  @SubscribeMessage('message:send')
  async handleSendMessage(
    @MessageBody() data: CreateMessageDto,
    @ConnectedSocket() client: Socket,
  ) {
    const userId = client.data.user?.userId || client.data.user?.sub;
    if (!userId) throw new WsException('Unauthorized');

    const message = await this.messageService.sendMessage(
      data.workroomId,
      userId,
      data.content,
      (data.type || 'TEXT') as any,
    );

    const room = `workroom_${data.workroomId}`;
    // Broadcast the new message to all clients in the room
    this.server.to(room).emit('message:new', message);

    // Also broadcast the activity event
    this.server.to(room).emit('activity:new', {
      workroomId: data.workroomId,
      type: 'MESSAGE_SENT',
      actorId: message.senderId, // Populated sender details included
      metadata: {
        messageId: message._id.toString(),
        type: data.type || 'TEXT',
      },
      createdAt: message.createdAt || new Date(),
    });

    return message;
  }

  @SubscribeMessage('typing:start')
  handleTypingStart(
    @MessageBody() data: { workroomId: string },
    @ConnectedSocket() client: Socket,
  ) {
    const userId = client.data.user?.userId || client.data.user?.sub;
    if (!userId) return;

    const room = `workroom_${data.workroomId}`;
    client.to(room).emit('typing:update', {
      workroomId: data.workroomId,
      userId,
      isTyping: true,
    });
  }

  @SubscribeMessage('typing:stop')
  handleTypingStop(
    @MessageBody() data: { workroomId: string },
    @ConnectedSocket() client: Socket,
  ) {
    const userId = client.data.user?.userId || client.data.user?.sub;
    if (!userId) return;

    const room = `workroom_${data.workroomId}`;
    client.to(room).emit('typing:update', {
      workroomId: data.workroomId,
      userId,
      isTyping: false,
    });
  }

  emitActivity(workroomId: string, activity: any) {
    const room = `workroom_${workroomId}`;
    this.server.to(room).emit('activity:new', activity);
  }
}
