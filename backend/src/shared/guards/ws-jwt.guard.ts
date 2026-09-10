import {
  CanActivate,
  ExecutionContext,
  Injectable,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { WsException } from '@nestjs/websockets';
import { Socket } from 'socket.io';

@Injectable()
export class WsJwtGuard implements CanActivate {
  private readonly logger = new Logger(WsJwtGuard.name);

  constructor(private jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    try {
      const client: Socket = context.switchToWs().getClient<Socket>();

      // Extract token from handshake auth or headers
      const authHeader =
        client.handshake.auth?.token || client.handshake.headers?.authorization;

      if (!authHeader) {
        this.logger.error(
          `WS Auth Failed: No token provided for client ${client.id}`,
        );
        throw new WsException('Missing authentication token');
      }

      const token = authHeader.split(' ')[1] || authHeader;
      const payload = await this.jwtService.verifyAsync(token);

      // Attach user payload to socket data for access in gateway handlers
      // We use both 'user' and 'userId' for compatibility with existing logic
      client.data.user = payload;
      client.data.userId = payload.sub;

      return true;
    } catch (err) {
      this.logger.error(`WebSocket Authentication failed: ${err.message}`);
      throw new WsException('Unauthorized access to real-time events');
    }
  }
}
