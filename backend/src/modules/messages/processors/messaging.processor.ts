import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Message } from '../schemas/message.schema.js';
import { ConversationsService } from '../../conversations/conversations.service.js';
import { UsersService } from '../../users/users.service.js';
import { ActivityService } from '../../activity/activity.service.js';
import { Logger } from '@nestjs/common';

@Processor('messaging')
export class MessagingProcessor extends WorkerHost {
  private readonly logger = new Logger(MessagingProcessor.name);

  constructor(
    @InjectModel(Message.name) private messageModel: Model<Message>,
    private conversationsService: ConversationsService,
    private usersService: UsersService,
    private activityService: ActivityService,
  ) {
    super();
  }

  async process(job: Job<any, any, string>): Promise<any> {
    switch (job.name) {
      case 'handle-activity-triggers':
        return this.handleActivityTriggers(job.data);
      default:
        this.logger.warn(`Unknown job name: ${job.name}`);
    }
  }

  private async handleActivityTriggers(data: {
    messageId: string;
    senderId: string;
    conversationId: string;
    content: string;
    replyTo?: string;
  }) {
    const { messageId, senderId, conversationId, content, replyTo } = data;

    try {
      const conversation =
        await this.conversationsService.findById(conversationId);
      if (!conversation) return;

      const isGroup = conversation.type === 'group';

      // 1. Handle Mentions
      const mentionRegex = /@(\w+)/g;
      const matches = content.matchAll(mentionRegex);
      const mentionedUsernames = Array.from(matches).map(
        (m: RegExpMatchArray) => m[1],
      );

      for (const username of mentionedUsernames) {
        const user = await this.usersService.findByUsername(username);
        if (user && user._id.toString() !== senderId) {
          await this.activityService.create({
            userId: user._id.toString(),
            actorId: senderId,
            type: 'mention',
            entityType: 'message',
            entityId: messageId,
            content: content,
            metadata: { conversationId, messageId },
          });
        }
      }

      // 2. Handle Replies
      if (replyTo) {
        const repliedMessage = await this.messageModel.findById(replyTo);
        const recipientId = repliedMessage?.senderId?.toString();
        if (recipientId && recipientId !== senderId) {
          await this.activityService.create({
            userId: recipientId,
            actorId: senderId,
            type: 'reply',
            entityType: 'message',
            entityId: messageId,
            content: content,
            metadata: { conversationId, messageId },
          });
        }
      }

      // 3. Handle Direct Messages
      if (!isGroup) {
        const otherParticipant = conversation.participants.find(
          (p) =>
            (p.userId?._id?.toString() || p.userId?.toString()) !== senderId,
        );
        const recipientId =
          otherParticipant?.userId?._id?.toString() ||
          otherParticipant?.userId?.toString();

        if (recipientId && !mentionedUsernames.length && !replyTo) {
          await this.activityService.create({
            userId: recipientId,
            actorId: senderId,
            type: 'direct_message',
            entityType: 'message',
            entityId: messageId,
            content: content,
            metadata: { conversationId, messageId },
          });
        }
      }
    } catch (err) {
      this.logger.error(
        `Failed to handle activity triggers for message ${messageId}:`,
        err,
      );
      throw err; // Allow BullMQ to retry if needed
    }
  }
}
