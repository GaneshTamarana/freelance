import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { getAllowedOrigins } from '../../config/cors.config.js';

@WebSocketGateway({
  cors: {
    origin: getAllowedOrigins(),
    credentials: true,
  },
  transports: ['websocket'],
})
export class SocketGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer() server: Server;
  private logger: Logger = new Logger('SocketGateway');

  constructor(private readonly jwtService: JwtService) {}

  afterInit(server: Server) {
    this.logger.log('Socket.IO Gateway Initialized');
  }

  async handleConnection(client: Socket, ...args: any[]) {
    try {
      const authHeader =
        client.handshake.auth?.token || client.handshake.headers?.authorization;
      if (!authHeader) {
        throw new Error('No authorization token present in handshake');
      }

      const token = authHeader.split(' ')[1] || authHeader;
      const payload = await this.jwtService.verifyAsync(token);

      client.data.user = payload;
      client.data.userId = payload.sub;

      this.logger.log(
        `Client authenticated successfully on root namespace: ${client.id} (User: ${payload.sub})`,
      );
    } catch (err) {
      this.logger.warn(
        `Root WebSocket connection rejected: Insecure or invalid handshake. ID: ${client.id} | Reason: ${err.message}`,
      );
      client.disconnect(true);
    }
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('support:join')
  handleSupportJoin(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { ticketId: string },
  ) {
    if (data && data.ticketId) {
      client.join(`support_${data.ticketId}`);
      this.logger.log(`Client ${client.id} joined support room: support_${data.ticketId}`);
    }
  }

  @SubscribeMessage('support:leave')
  handleSupportLeave(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { ticketId: string },
  ) {
    if (data && data.ticketId) {
      client.leave(`support_${data.ticketId}`);
      this.logger.log(`Client ${client.id} left support room: support_${data.ticketId}`);
    }
  }
}
