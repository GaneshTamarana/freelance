import { Module } from '@nestjs/common';
import { CourseChatGateway } from './gateways/course-chat.gateway.js';
import { AuthModule } from '../auth/auth.module.js';

@Module({
  imports: [AuthModule],
  providers: [CourseChatGateway],
  exports: [CourseChatGateway],
})
export class ChatModule {}
