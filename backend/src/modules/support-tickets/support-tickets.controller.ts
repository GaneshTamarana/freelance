import {
  Controller,
  Get,
  Post,
  Body,
  UseGuards,
  Req,
  Param,
  Patch,
  Query,
} from '@nestjs/common';
import { SupportTicketsService } from './support-tickets.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { Public } from '../auth/decorators/public.decorator.js';
import { EmailService } from '../../infrastructure/mail/email.service.js';

@Controller('support-tickets')
@UseGuards(JwtAuthGuard)
export class SupportTicketsController {
  constructor(
    private readonly ticketsService: SupportTicketsService,
    private readonly emailService: EmailService,
  ) {}

  @Public()
  @Post('contact')
  async publicContact(
    @Body()
    data: {
      name: string;
      email: string;
      subject: string;
      message: string;
    },
  ) {
    const emailSubject = `Contact Inquiry: ${data.subject || 'General Inquiry'}`;
    const emailMessage = `
      <h3>New Contact Submission from Landing Page</h3>
      <p><strong>Name:</strong> ${data.name}</p>
      <p><strong>Email:</strong> ${data.email}</p>
      <p><strong>Subject:</strong> ${data.subject || 'General Inquiry'}</p>
      <p><strong>Message:</strong></p>
      <p style="white-space: pre-wrap; background: #f5f5f5; padding: 15px; border-radius: 5px;">${data.message}</p>
    `;

    await this.emailService.sendAdminNotification(emailSubject, emailMessage);
    return { success: true, message: 'Message sent successfully' };
  }

  @Post()
  async createTicket(
    @Req() req,
    @Body() data: { category: string; message: string; type: 'email' | 'chat' },
  ) {
    const userId = req.user.userId || req.user.id || req.user._id;
    return this.ticketsService.createTicket(userId, data);
  }

  @Get('me')
  async getMyTickets(@Req() req) {
    const userId = req.user.userId || req.user.id || req.user._id;
    return this.ticketsService.getMyTickets(userId);
  }

  @Post(':id/reply')
  async replyTicket(
    @Param('id') ticketId: string,
    @Body() data: { message: string },
    @Req() req,
  ) {
    const userId = req.user.userId || req.user.id || req.user._id;
    return this.ticketsService.replyTicket(ticketId, data.message, userId);
  }

  @Get('all')
  async getAllTickets() {
    return this.ticketsService.getAllTickets();
  }

  @Patch(':id/status')
  async updateStatus(
    @Param('id') ticketId: string,
    @Body() data: { status: string; note: string },
    @Req() req,
  ) {
    const userId = req.user.userId || req.user.id || req.user._id;
    return this.ticketsService.updateTicketStatus(
      ticketId,
      data.status,
      userId,
      data.note,
    );
  }
}
