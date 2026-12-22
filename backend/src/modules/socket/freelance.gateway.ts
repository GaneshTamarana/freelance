import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger, UseGuards } from '@nestjs/common';
import { WsException } from '@nestjs/websockets';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { WsJwtGuard } from '../../shared/guards/ws-jwt.guard.js';
import { getAllowedOrigins } from '../../config/cors.config.js';
import {
  FreelanceOrder,
  FreelanceOrderDocument,
} from '../../database/schemas/freelance-order.schema.js';

@WebSocketGateway({
  cors: {
    origin: getAllowedOrigins(),
    credentials: true,
  },
  transports: ['websocket'],
  namespace: 'freelance',
})
export class FreelanceGateway {
  @WebSocketServer() server: Server;
  private logger: Logger = new Logger('FreelanceGateway');

  constructor(
    @InjectModel(FreelanceOrder.name)
    private orderModel: Model<FreelanceOrderDocument>,
  ) {}

  @UseGuards(WsJwtGuard)
  @SubscribeMessage('join_order')
  async handleJoinOrder(
    @MessageBody() data: { orderId: string },
    @ConnectedSocket() client: Socket,
  ) {
    if (!data?.orderId) throw new WsException('orderId is required');

    const authenticatedUserId: string =
      client.data.user?.userId || client.data.user?.sub;
    if (!authenticatedUserId) throw new WsException('Not authenticated');

    // Verify the requesting user is actually a participant in this order
    const order = await this.orderModel
      .findOne({ orderId: data.orderId })
      .select('clientId freelancerId')
      .lean();

    if (!order) throw new WsException('Order not found');

    const isParticipant =
      order.clientId.toString() === authenticatedUserId ||
      order.freelancerId.toString() === authenticatedUserId;

    if (!isParticipant) {
      throw new WsException(
        'Access denied: you are not a participant in this order',
      );
    }

    const room = `order:${data.orderId}`;
    client.join(room);
    this.logger.log(`User ${authenticatedUserId} joined room ${room}`);
    return { status: 'joined', room };
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage('leave_order')
  handleLeaveOrder(
    @MessageBody() data: { orderId: string },
    @ConnectedSocket() client: Socket,
  ) {
    if (!data?.orderId) throw new WsException('orderId is required');
    const room = `order:${data.orderId}`;
    client.leave(room);
    this.logger.log(`Client ${client.id} left room ${room}`);
    return { status: 'left', room };
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage('join_user')
  handleJoinUser(
    @MessageBody() data: { userId: string },
    @ConnectedSocket() client: Socket,
  ) {
    const authenticatedUserId: string =
      client.data.user?.userId || client.data.user?.sub;
    if (!authenticatedUserId || authenticatedUserId !== data?.userId) {
      throw new WsException("Forbidden: cannot join another user's room");
    }
    const room = `user:${data.userId}`;
    client.join(room);
    this.logger.log(`User ${data.userId} joined room ${room}`);
    return { status: 'joined', room };
  }

  /** Send a direct notification to a specific user */
  emitToUser(userId: string, event: string, payload: any) {
    if (!this.server) {
      this.logger.warn(`emitToUser failed: WebSocket server not initialized`);
      return;
    }
    const room = `user:${userId}`;
    this.server.to(room).emit(event, payload);
    this.logger.log(`Emitted ${event} to user room ${room}`);
  }

  /** Broadcast an update (e.g. status change, new delivery) to all participants in an order room */
  emitOrderUpdate(orderId: string, event: string, payload: any) {
    if (!this.server) {
      this.logger.warn(`emitOrderUpdate failed: WebSocket server not initialized`);
      return;
    }
    const room = `order:${orderId}`;
    // For generic order_updated signals, strip to minimal fields — clients refetch full data themselves
    const emitPayload =
      event === 'order_updated'
        ? {
            orderId,
            status: payload?.status,
            updatedAt: payload?.updatedAt ?? new Date(),
          }
        : payload;
    this.server.to(room).emit(event, emitPayload);
    this.logger.log(`Emitted ${event} to ${room}`);
  }
}
