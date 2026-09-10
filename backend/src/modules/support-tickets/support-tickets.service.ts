import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  SupportTicket,
  SupportTicketDocument,
} from './schemas/support-ticket.schema.js';
import { SocketGateway } from '../socket/socket.gateway.js';

@Injectable()
export class SupportTicketsService {
  constructor(
    @InjectModel(SupportTicket.name)
    private ticketModel: Model<SupportTicketDocument>,
    private readonly socketGateway: SocketGateway,
  ) {}

  async createTicket(
    userId: string,
    data: { category: string; message: string; type: string },
  ) {
    const ticket = new this.ticketModel({
      userId: new Types.ObjectId(userId),
      ...data,
      status: 'open',
      history: [
        {
          status: 'open',
          note: 'Ticket created',
          changedBy: new Types.ObjectId(userId),
          at: new Date(),
        },
      ],
    });
    return ticket.save();
  }

  async getMyTickets(userId: string) {
    return this.ticketModel
      .find({ userId: new Types.ObjectId(userId) })
      .sort({ createdAt: -1 });
  }

  async replyTicket(ticketId: string, message: string, userId: string) {
    const ticket = await this.ticketModel.findById(ticketId);
    if (!ticket) throw new NotFoundException('Ticket not found');
    if (ticket.userId.toString() !== String(userId)) {
      throw new NotFoundException(`Ticket ownership mismatch: ticket.userId=${ticket.userId.toString()} vs req.user=${userId}`);
    }

    const newHistoryEntry = {
      status: ticket.status,
      note: `User Reply: ${message}`,
      changedBy: new Types.ObjectId(userId),
      at: new Date(),
    };

    ticket.history.push(newHistoryEntry);
    ticket.markModified('history');
    await ticket.save();

    this.socketGateway.server.to(`support_${ticketId}`).emit('support:message', {
      ticketId,
      message: {
        id: `reply-${ticket.history.length - 1}`,
        sender: 'User',
        name: 'User',
        time: newHistoryEntry.at.toLocaleString(),
        text: message
      }
    });

    return ticket;
  }

  async getAllTickets() {
    return this.ticketModel
      .find()
      .populate('userId', 'firstName lastName avatar email')
      .sort({ createdAt: -1 });
  }

  async updateTicketStatus(
    ticketId: string,
    status: string,
    changedBy: string,
    note: string,
  ) {
    const ticket = await this.ticketModel.findById(ticketId);
    if (!ticket) throw new NotFoundException('Ticket not found');

    ticket.status = status;
    ticket.history.push({
      status,
      note,
      changedBy: new Types.ObjectId(changedBy),
      at: new Date(),
    });

    return ticket.save();
  }
}
