import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SupportTicketsController } from './support-tickets.controller.js';
import { SupportTicketsService } from './support-tickets.service.js';
import {
  SupportTicket,
  SupportTicketSchema,
} from './schemas/support-ticket.schema.js';

import { MailModule } from '../../infrastructure/mail/mail.module.js';
import { SocketModule } from '../socket/socket.module.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: SupportTicket.name, schema: SupportTicketSchema },
    ]),
    MailModule,
    SocketModule,
  ],
  controllers: [SupportTicketsController],
  providers: [SupportTicketsService],
  exports: [SupportTicketsService],
})
export class SupportTicketsModule {}
