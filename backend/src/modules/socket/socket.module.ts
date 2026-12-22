import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SocketGateway } from './socket.gateway.js';
import { MessagingGateway } from './messaging.gateway.js';
import { FreelanceGateway } from './freelance.gateway.js';
import { MessagesModule } from '../messages/messages.module.js';
import { ConversationsModule } from '../conversations/conversations.module.js';
import { InfrastructureModule } from '../../infrastructure/infrastructure.module.js';
import { UsersModule } from '../users/users.module.js';
import { NotificationModule } from '../notification/notification.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { WsJwtGuard } from '../../shared/guards/ws-jwt.guard.js';
import {
  FreelanceOrder,
  FreelanceOrderSchema,
} from '../../database/schemas/freelance-order.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: FreelanceOrder.name, schema: FreelanceOrderSchema },
    ]),
    forwardRef(() => MessagesModule),
    forwardRef(() => ConversationsModule),
    InfrastructureModule,
    UsersModule,
    forwardRef(() => NotificationModule),
    AuthModule,
  ],
  providers: [SocketGateway, MessagingGateway, FreelanceGateway, WsJwtGuard],
  exports: [SocketGateway, MessagingGateway, FreelanceGateway],
})
export class SocketModule {}
