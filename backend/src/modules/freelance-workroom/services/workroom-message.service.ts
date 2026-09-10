import { Injectable, ForbiddenException } from '@nestjs/common';
import { Types } from 'mongoose';
import { WorkroomMessageRepository } from '../repositories/workroom-message.repository.js';
import { WorkroomRepository } from '../repositories/workroom.repository.js';
import { ActivityService } from './activity.service.js';
import { WorkroomMessageDocument } from '../../../database/schemas/workroom-message.schema.js';

@Injectable()
export class WorkroomMessageService {
  constructor(
    private readonly messageRepository: WorkroomMessageRepository,
    private readonly workroomRepository: WorkroomRepository,
    private readonly activityService: ActivityService,
  ) {}

  async sendMessage(
    workroomId: string,
    senderId: string,
    content: string,
    type: 'TEXT' | 'FILE' | 'SYSTEM' = 'TEXT',
  ): Promise<WorkroomMessageDocument> {
    // Check if user is a participant in this workroom
    const workroom = await this.workroomRepository.findById(workroomId);
    if (!workroom) {
      throw new ForbiddenException('Workroom not found or access denied');
    }

    const isParticipant =
      workroom.clientId.toString() === senderId ||
      workroom.freelancerId.toString() === senderId;

    if (!isParticipant) {
      throw new ForbiddenException('Access denied: not a participant of this workroom');
    }

    // 1. Create and save the message
    const message = await this.messageRepository.create({
      workroomId: new Types.ObjectId(workroomId),
      senderId: new Types.ObjectId(senderId),
      type,
      content,
    });

    // 2. Trigger Activity Log (MESSAGE_SENT)
    await this.activityService.create(
      workroomId,
      'MESSAGE_SENT',
      senderId,
      {
        messageId: message._id.toString(),
        type,
      },
    );

    return message;
  }

  async findByWorkroomId(
    workroomId: string,
    userId: string,
  ): Promise<WorkroomMessageDocument[]> {
    const workroom = await this.workroomRepository.findById(workroomId);
    if (!workroom) {
      throw new ForbiddenException('Workroom not found or access denied');
    }

    const isParticipant =
      workroom.clientId.toString() === userId ||
      workroom.freelancerId.toString() === userId;

    if (!isParticipant) {
      throw new ForbiddenException('Access denied');
    }

    return this.messageRepository.findByWorkroomId(workroomId);
  }
}
