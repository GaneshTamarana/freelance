import { Module, forwardRef } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { MongooseModule } from '@nestjs/mongoose';
import { isValidRedisUrl } from '../../infrastructure/redis/redis-url.util.js';
import { MessagesController } from './messages.controller.js';
import { VoiceMessageController } from './voice.controller.js';
import { MessagesService } from './messages.service.js';
import { VoiceMessageService } from './voice.service.js';
import { MessagingProcessor } from './processors/messaging.processor.js';
import { Message, MessageSchema } from './schemas/message.schema.js';
import { ConversationsModule } from '../conversations/conversations.module.js';
import { SocketModule } from '../socket/socket.module.js';
import { InfrastructureModule } from '../../infrastructure/infrastructure.module.js';
import { UsersModule } from '../users/users.module.js';
import { DoodleModule } from '../doodle/doodle.module.js';
import { ModerationModule } from './moderation/moderation.module.js';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Message.name, schema: MessageSchema }]),
    ...(process.env.REDIS_AVAILABLE === 'true'
      ? [BullModule.registerQueue({ name: 'messaging' })]
      : []),
    forwardRef(() => ConversationsModule),
    forwardRef(() => SocketModule),
    InfrastructureModule,
    UsersModule,
    DoodleModule,
    ModerationModule,
  ],
  controllers: [MessagesController, VoiceMessageController],
  providers: [
    MessagesService,
    VoiceMessageService,
    ...(process.env.REDIS_AVAILABLE === 'true' ? [MessagingProcessor] : []),
  ],
  exports: [MessagesService, VoiceMessageService],
})
export class MessagesModule {}
