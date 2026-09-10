import {
  Injectable,
  OnModuleInit,
  ForbiddenException,
  Optional,
  BadRequestException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ModuleRef } from '@nestjs/core';
import { Message, MessageType } from './schemas/message.schema.js';
import { CreateMessageDto } from './dto/create-message.dto.js';
import { ConversationsService } from '../conversations/conversations.service.js';
import { ConversationStatus, ConversationType, FreelanceConversationStatus } from '../conversations/schemas/conversation.schema.js';
import { CloudinaryService } from '../../infrastructure/storage/cloudinary.service.js';
import { ActivityService } from '../activity/activity.service.js';
import { UsersService } from '../users/users.service.js';
import { DoodleService } from '../doodle/doodle.service.js';
import { ModerationEngineService } from './moderation/moderation-engine.service.js';
import { Logger } from '@nestjs/common';

@Injectable()
export class MessagesService implements OnModuleInit {
  private readonly logger = new Logger(MessagesService.name);
  private conversationsService: ConversationsService;
  private activityService: ActivityService;
  private moderationEngineService: ModerationEngineService;

  constructor(
    @InjectModel(Message.name) private messageModel: Model<Message>,
    private moduleRef: ModuleRef,
    private cloudinaryService: CloudinaryService,
    private usersService: UsersService,
    @Optional() @InjectQueue('messaging') private messagingQueue: Queue | null,
    private doodleService: DoodleService,
  ) { }

  onModuleInit() {
    this.conversationsService = this.moduleRef.get(ConversationsService, {
      strict: false,
    });
    this.activityService = this.moduleRef.get(ActivityService, {
      strict: false,
    });
    try {
      this.moderationEngineService = this.moduleRef.get(ModerationEngineService, {
        strict: false,
      });
    } catch {
      this.moderationEngineService = new ModerationEngineService();
    }
    if (!this.moderationEngineService) {
      this.moderationEngineService = new ModerationEngineService();
    }
  }

  async getUploadSignature(
    userId: string,
    folder: string = 'messaging',
    format?: string,
    background?: string,
  ) {
    const ALLOWED_FOLDERS = [
      'messaging',
      'chat-files',
      'chat-images',
      'chat-attachments',
      'workroom-shared-files',
      'doodles',
      'group_avatars',
      'community_avatars',
      'live-streams',
      'recruiter_verifications',
      'course-library',
    ];

    if (folder && !ALLOWED_FOLDERS.includes(folder)) {
      throw new BadRequestException('Invalid folder parameter for message uploads.');
    }

    // Use the centralized CloudinaryService for consistent signature generation
    // We include common parameters used by the messaging system
    const params: any = {
      folder: folder || 'messaging',
      use_filename: 'true',
      unique_filename: 'true',
      type: 'upload',
    };

    if (format) {
      params.format = format;
    }

    if (background) {
      params.background = background;
    }

    return this.cloudinaryService.getUploadSignature(params);
  }

  async create(
    createMessageDto: CreateMessageDto,
    senderId: string,
  ): Promise<Message> {
    console.log(
      `[MessagesService] Creating message for conversation: ${createMessageDto.conversationId} by sender: ${senderId}`,
    );
    if (
      createMessageDto.attachments &&
      createMessageDto.attachments.length > 0
    ) {
      console.log(
        `[MessagesService] Attachments found:`,
        JSON.stringify(createMessageDto.attachments, null, 2),
      );
    }
    try {
      // ── Announcement group guard ─────────────────────────────────────────────
      // Only admins can post in announcement-type conversations.
      const conversation = await this.conversationsService.findById(
        createMessageDto.conversationId,
      );
      if (conversation && (conversation as any).type === 'announcement') {
        const isAdmin = (conversation as any).participants?.some(
          (p: any) =>
            (p.userId?._id?.toString() ?? p.userId?.toString()) === senderId &&
            p.role === 'admin',
        );
        if (!isAdmin) {
          throw new ForbiddenException(
            'Only admins can post in announcement groups.',
          );
        }
      }

      // ── Group Permissions guard ──────────────────────────────────────────────
      if (conversation && (conversation as any).settings?.groupPermissions) {
        const perms = (conversation as any).settings.groupPermissions;
        if (perms.sendMessages === false) {
          const isAdmin = (conversation as any).participants?.some(
            (p: any) =>
              (p.userId?._id?.toString() ?? p.userId?.toString()) === senderId &&
              p.role === 'admin',
          );
          if (!isAdmin) {
            throw new ForbiddenException(
              'Only admins can send messages in this group.',
            );
          }
        }
      }
      // ────────────────────────────────────────────────────────────────────────
      // ── Archived freelance conversation guard ────────────────────────────────
      // When an order activates, the old GENERAL_CHAT is soft-archived.
      // It remains visible and readable, but sending is blocked unless unarchived.
      if ((conversation as any)?.freelanceStatus === 'archived') {
        const currentParticipant = (conversation as any).participants?.find(
          (p: any) =>
            p.userId?._id?.toString() === senderId.toString() ||
            p.userId?.toString() === senderId.toString(),
        );
        if (currentParticipant && currentParticipant.isArchived === false) {
          // Participant explicitly unarchived this conversation!
          // Unblock sending and restore freelanceStatus to active
          (conversation as any).freelanceStatus = FreelanceConversationStatus.ACTIVE;
          if (this.conversationsService) {
            await this.conversationsService.setFreelanceStatus(
              (conversation as any)._id.toString(),
              FreelanceConversationStatus.ACTIVE,
            );
          }
        } else {
          throw new ForbiddenException(
            'This conversation is archived. Please continue in the Workroom.',
          );
        }
      }
      // ────────────────────────────────────────────────────────────────────────

      // ── Pre-hire conversation moderation constraints ───────────────────────
      if (conversation && (conversation as any).type !== ConversationType.WORKROOM_CHAT) {
        // 1. Evaluate message content through NestJS Moderation Engine
        if (createMessageDto.content) {
          const modResult = await this.moderationEngineService.evaluate(
            createMessageDto.content,
            {
              conversationId: createMessageDto.conversationId,
              senderId,
              moduleScope: (conversation as any).moduleScope || 'freelance',
              conversationType: (conversation as any).type,
            },
          );

          if (modResult.matched && modResult.action === 'BLOCK') {
            throw new ForbiddenException(
              modResult.reason || 'Message blocked by security & moderation policy.',
            );
          }

          createMessageDto.content = maskContactDetails(createMessageDto.content);
        }
      }

      if (conversation && (conversation as any).type === ConversationType.GENERAL_CHAT) {

        // 2. Count existing messages sent by this sender in the conversation
        const sender = await this.usersService.findById(senderId);
        const isPremium = sender && (sender as any).isPremium === true;
        if (!isPremium) {
          const messageCount = await this.messageModel.countDocuments({
            conversationId: conversation._id,
            senderId: new Types.ObjectId(senderId),
            type: { $nin: ['call_log', 'system'] } as any,
          });
          if (messageCount >= 20 && createMessageDto.type !== 'call_log' && createMessageDto.type !== 'system') {
            throw new ForbiddenException(
              'Message limit reached. Please start a contract to continue communicating.',
            );
          }
        }

        // 3. Attachment validation (PDF/Images only, size < 5MB)
        if (createMessageDto.attachments && createMessageDto.attachments.length > 0) {
          for (const attachment of createMessageDto.attachments) {
            const mime = attachment.mimeType || '';
            const isAllowedMime =
              mime.startsWith('image/') || mime === 'application/pdf';
            const isAllowedSize = attachment.fileSize
              ? attachment.fileSize <= 5 * 1024 * 1024
              : true;

            if (!isAllowedMime || !isAllowedSize) {
              throw new ForbiddenException(
                'Attachments in pre-hire chats are limited to images and PDFs under 5MB.',
              );
            }
          }
        }
      }
      // ────────────────────────────────────────────────────────────────────────

      // ── Blocked user guard ──────────────────────────────────────────────────
      if (conversation && (conversation as any).type === 'direct') {
        const participants = (conversation as any).participants || [];
        const otherParticipant = participants.find(
          (p: any) =>
            (p.userId?._id?.toString() ?? p.userId?.toString()) !== senderId,
        );
        if (otherParticipant) {
          const otherUserId =
            otherParticipant.userId?._id?.toString() ??
            otherParticipant.userId?.toString();

          // Check if OTHER user blocked SENDER
          const otherUser = await this.usersService.findById(otherUserId);
          if (
            otherUser &&
            (otherUser.blockedUsers as any)?.some(
              (id: any) => (id?._id || id?.id || id)?.toString() === senderId?.toString(),
            )
          ) {
            // WhatsApp-style block: The message saves successfully for the sender,
            // but is marked deleted for the recipient so they never receive or see it.
            (createMessageDto as any).deletedFor = [new Types.ObjectId(otherUserId)];
            (createMessageDto as any)._isBlockedByRecipient = true;
          }

          // Check if SENDER blocked OTHER user
          const sender = await this.usersService.findById(senderId);
          if (
            sender &&
            (sender.blockedUsers as any)?.some(
              (id: any) => (id?._id || id?.id || id)?.toString() === otherUserId?.toString(),
            )
          ) {
            throw new ForbiddenException(
              'You have blocked this user. Unblock to send messages.',
            );
          }
        }
      }
      // ────────────────────────────────────────────────────────────────────────

      // ── Pending direct chat guard ──────────────────────────────────────────
      if (
        conversation &&
        (conversation as any).type === 'direct' &&
        (conversation as any).status === ConversationStatus.PENDING
      ) {
        const isCreator =
          (conversation as any).createdBy?.toString() === senderId;
        if (isCreator) {
          const messageCount = await this.messageModel.countDocuments({
            conversationId: conversation._id,
            type: { $nin: ['call_log', 'system'] } as any,
          });
          if (messageCount >= 10 && createMessageDto.type !== 'call_log' && createMessageDto.type !== 'system') {
            throw new ForbiddenException(
              'You have reached the limit of messages for this pending invitation. Please wait for the recipient to accept.',
            );
          }
        } else {
          // Auto-accept the invitation when the recipient sends a message
          try {
            await this.conversationsService.acceptInvite(
              conversation._id.toString(),
              senderId,
            );
          } catch (e) {
            console.warn(
              '[MessagesService] Auto-accept invitation failed:',
              e.message,
            );
            // Even if auto-accept fails (e.g. already accepted), we continue if the status allows
          }
        }
      }
      // ────────────────────────────────────────────────────────────────────────

      let expiresAt: Date | null = null;
      if (
        createMessageDto.type !== 'system' &&
        conversation &&
        (conversation as any).settings?.disappearingMessages?.enabled &&
        (conversation as any).settings?.disappearingMessages?.duration > 0
      ) {
        expiresAt = new Date(
          Date.now() +
          (conversation as any).settings.disappearingMessages.duration * 1000,
        );
      }

      const newMessage = new this.messageModel({
        ...createMessageDto,
        senderId: new Types.ObjectId(senderId),
        conversationId: new Types.ObjectId(createMessageDto.conversationId),
        replyTo:
          createMessageDto.replyTo &&
            Types.ObjectId.isValid(createMessageDto.replyTo)
            ? new Types.ObjectId(createMessageDto.replyTo)
            : null,
        meetingId:
          createMessageDto.meetingId &&
            Types.ObjectId.isValid(createMessageDto.meetingId)
            ? new Types.ObjectId(createMessageDto.meetingId)
            : null,
        orderId:
          createMessageDto.orderId &&
            Types.ObjectId.isValid(createMessageDto.orderId)
            ? new Types.ObjectId(createMessageDto.orderId)
            : null,
        postId:
          createMessageDto.postId &&
            Types.ObjectId.isValid(createMessageDto.postId)
            ? new Types.ObjectId(createMessageDto.postId)
            : null,
        courseId:
          createMessageDto.courseId &&
            Types.ObjectId.isValid(createMessageDto.courseId)
            ? new Types.ObjectId(createMessageDto.courseId)
            : null,
        jobId:
          createMessageDto.jobId &&
            Types.ObjectId.isValid(createMessageDto.jobId)
            ? new Types.ObjectId(createMessageDto.jobId)
            : null,
        gigId:
          createMessageDto.gigId &&
            Types.ObjectId.isValid(createMessageDto.gigId)
            ? new Types.ObjectId(createMessageDto.gigId)
            : null,
        snippetId:
          createMessageDto.snippetId &&
            Types.ObjectId.isValid(createMessageDto.snippetId)
            ? new Types.ObjectId(createMessageDto.snippetId)
            : null,
        milestoneId: createMessageDto.milestoneId || null,
        role: createMessageDto.role || null,
        expiresAt,
      });

      const savedMessage = await newMessage.save();
      console.log(
        `[MessagesService] Message saved successfully: ${savedMessage._id}`,
      );

      // ── Handle Doodle Canvas Creation (Disabled for Instagram-style static image drawings) ──
      // Collaborative canvases are no longer saved or tracked. Only the generated PNG image is stored.
      // ────────────────────────────────────────────────────────────────────────

      // Attempt to update last message in conversation
      if (this.conversationsService) {
        try {
          const blockedUserIds: string[] = [];
          if (savedMessage.deletedFor && Array.isArray(savedMessage.deletedFor)) {
            savedMessage.deletedFor.forEach((id: any) => {
              if (id) blockedUserIds.push((id._id || id).toString());
            });
          }
          await this.conversationsService.updateLastMessage(
            createMessageDto.conversationId,
            savedMessage._id.toString(),
            senderId,
            blockedUserIds,
          );
        } catch (convErr) {
          this.logger.error(
            `Failed to update lastMessage in conversation: ${convErr.message}`,
          );
        }
      } else {
        this.logger.warn(
          `conversationsService is not initialized, lastMessage not updated.`,
        );
      }

      await savedMessage.populate(
        'senderId',
        'firstName lastName name avatar email username',
      );

      if (savedMessage.gigId) await savedMessage.populate('gigId');

      // Populate replyTo so socket broadcast includes full reply preview
      if (savedMessage.replyTo) {
        await savedMessage.populate({
          path: 'replyTo',
          select: 'content senderId attachments type isEncrypted initializationVector encryptionKeyId',
          populate: {
            path: 'senderId',
            select: 'firstName lastName name avatar',
          },
        });
      }

      // Sign PDFs - No longer needed with Firebase Storage
      // await this.signPdfAttachments(savedMessage);
      // if (savedMessage.replyTo) {
      //   await this.signPdfAttachments(savedMessage.replyTo as any);
      // }

      // Trigger Activities asynchronously via BullMQ
      if (this.messagingQueue) {
        this.messagingQueue
          .add('handle-activity-triggers', {
            messageId: savedMessage._id.toString(),

          senderId,
          conversationId:
            createMessageDto.conversationId,
          content: createMessageDto.isEncrypted
            // Use the plaintext preview for notifications — not the ciphertext, not a generic fallback
            ? (createMessageDto.plaintext?.trim() || '📨 New message')
            : createMessageDto.content,
          replyTo: createMessageDto.replyTo,
        }).catch(err => this.logger.error(`Failed to add activity job: ${err.message}`));
      }

      return savedMessage;
    } catch (error) {
      this.logger.error(`Error in create: ${error.message}`);
      throw error;
    }
  }

  async getByConversation(
    conversationId: string,
    userId: string,
    cursor?: Date,
    limit = 30,
    order: 'asc' | 'desc' = 'asc',
  ): Promise<{
    messages: Message[];
    nextCursor: string | null;
    hasMore: boolean;
  }> {
    if (!conversationId || !Types.ObjectId.isValid(conversationId)) {
      this.logger.warn(
        `getByConversation called with invalid conversationId: ${conversationId}`,
      );
      return { messages: [], nextCursor: null, hasMore: false };
    }

    const PAGE_SIZE = Math.min(limit, 100); // cap at 100 for safety

    // Fetch conversation metadata to get clearedAt for this user
    let clearedAt: Date | null = null;
    try {
      const conv = await this.conversationsService.findById(
        conversationId,
        userId,
      );
      if (conv?.participants) {
        const me = conv.participants.find(
          (p) => (p.userId?._id || p.userId)?.toString() === userId,
        );
        if (me?.clearedAt) clearedAt = new Date(me.clearedAt);
      }
    } catch (e) {
      this.logger.warn(`Failed to fetch clearedAt for query: ${e.message}`);
    }

    const userObjId = Types.ObjectId.isValid(userId) ? new Types.ObjectId(userId) : null;
    const query: any = {
      conversationId: new Types.ObjectId(conversationId),
      deletedFor: { $nin: [userObjId, userId, userId?.toString()].filter(Boolean) },
    };

    if (clearedAt) {
      query.createdAt = { $gt: clearedAt };
    }

    if (cursor && !isNaN(cursor.getTime())) {
      // If we have a cursor, we need both conditions
      if (query.createdAt) {
        query.createdAt = { ...query.createdAt, $lt: cursor };
      } else {
        query.createdAt = { $lt: cursor };
      }
      // this.logger.log(`Paginated query with cursor: ${cursor.toISOString()}`);
    } else {
      // this.logger.log(`Initial load query for: ${conversationId}`);
    }

    try {
      // Fetch PAGE_SIZE + 1 to know if there are more messages
      const rawMessages = await this.messageModel
        .find(query)
        .sort({ createdAt: -1 })
        .limit(PAGE_SIZE + 1)
        .populate('senderId', 'firstName lastName name avatar email')
        .populate('gigId')
        .populate({
          path: 'replyTo',
          select: 'content senderId attachments type isEncrypted initializationVector encryptionKeyId',
          populate: {
            path: 'senderId',
            select: 'firstName lastName name avatar',
          },
        })
        .exec();

      const hasMore = rawMessages.length > PAGE_SIZE;
      const messages = hasMore ? rawMessages.slice(0, PAGE_SIZE) : rawMessages;

      // Default behavior is chronological (asc) for compatibility, but if 'desc' is requested, skip reversal
      const sortedMessages =
        order === 'desc' ? messages : [...messages].reverse();

      // The next cursor is the createdAt of the oldest message in this page
      const nextCursor =
        hasMore && sortedMessages.length > 0
          ? order === 'desc'
            ? (
              sortedMessages[sortedMessages.length - 1] as any
            ).createdAt.toISOString()
            : (sortedMessages[0] as any).createdAt.toISOString()
          : null;

      // Sign PDFs in batch - No longer needed with Firebase Storage
      // await Promise.all(chronological.map(async (msg) => {
      //   await this.signPdfAttachments(msg);
      //   if (msg.replyTo) {
      //     await this.signPdfAttachments(msg.replyTo as any);
      //   }
      // }));

      // this.logger.log(`FOUND ${sortedMessages.length} messages (hasMore=${hasMore}) for Conversation ${conversationId}`);
      return { messages: sortedMessages, nextCursor, hasMore };
    } catch (error) {
      this.logger.error(
        `getByConversation Error for ${conversationId}: ${error.message}`,
      );
      return { messages: [], nextCursor: null, hasMore: false };
    }
  }

  async markAsRead(messageId: string, userId: string): Promise<any> {
    return this.messageModel
      .findByIdAndUpdate(messageId, {
        $addToSet: {
          readBy: { userId: new Types.ObjectId(userId), readAt: new Date() },
        },
      })
      .exec();
  }

  async markAllAsRead(conversationId: string, userId: string): Promise<any> {
    return this.messageModel
      .updateMany(
        {
          conversationId: new Types.ObjectId(conversationId),
          senderId: { $ne: new Types.ObjectId(userId) },
          'readBy.userId': { $ne: new Types.ObjectId(userId) },
        },
        {
          $addToSet: {
            readBy: { userId: new Types.ObjectId(userId), readAt: new Date() },
          },
        },
      )
      .exec();
  }

  async starMessages(messageIds: string[], userId: string): Promise<any> {
    return this.messageModel.updateMany(
      { _id: { $in: messageIds.map((id) => new Types.ObjectId(id)) } },
      { $addToSet: { starredBy: new Types.ObjectId(userId) } },
    );
  }

  async unstarMessages(messageIds: string[], userId: string): Promise<any> {
    return this.messageModel.updateMany(
      { _id: { $in: messageIds.map((id) => new Types.ObjectId(id)) } },
      { $pull: { starredBy: new Types.ObjectId(userId) } },
    );
  }

  async deleteMessages(messageIds: string[], userId: string): Promise<string[]> {
    // Fetch messages first to collect conversation IDs
    const messages = await this.messageModel.find({
      _id: { $in: messageIds.map((id) => new Types.ObjectId(id)) },
    });

    const conversationIds = [...new Set(messages.map(m => m.conversationId.toString()))];

    // Mark the messages as deleted only for the user who clicked delete
    await this.messageModel.updateMany(
      { _id: { $in: messageIds.map((id) => new Types.ObjectId(id)) } },
      { $addToSet: { deletedFor: new Types.ObjectId(userId) } }
    );

    if (this.conversationsService) {
      for (const convId of conversationIds) {
        await this.conversationsService.unpinMessages(convId, messageIds);
      }
    }

    return conversationIds;
  }

  async deleteForMe(messageId: string, userId: string): Promise<any> {
    const res = await this.messageModel
      .findByIdAndUpdate(messageId, {
        $addToSet: { deletedFor: new Types.ObjectId(userId) },
      })
      .exec();

    if (this.conversationsService && res?.conversationId) {
      await this.conversationsService.unpinMessages(res.conversationId.toString(), [messageId]);
    }
    return res;
  }

  async deleteForEveryone(
    messageId: string,
    userId: string,
  ): Promise<Message | null> {
    const message = await this.messageModel.findOne({
      _id: new Types.ObjectId(messageId),
      senderId: new Types.ObjectId(userId),
    });
    if (!message) return null;

    if (message.attachments && message.attachments.length > 0) {
      for (const attachment of message.attachments) {
        if (attachment.storageProvider === 'cloudinary' && attachment.url) {
          try {
            const parsed = this.cloudinaryService.parseUrl(attachment.url);
            if (parsed && parsed.public_id) {
              await this.cloudinaryService.deleteFile(parsed.public_id, parsed.resource_type || 'image');
            }
          } catch (e) {
            this.logger.error(`Failed to delete attachment from Cloudinary: ${e.message}`);
          }
        }
      }
    }

    if (message.doodleUrl) {
      try {
        const parsed = this.cloudinaryService.parseUrl(message.doodleUrl);
        if (parsed && parsed.public_id) {
          await this.cloudinaryService.deleteFile(parsed.public_id, 'image');
        }
      } catch (e) {
        this.logger.error(`Failed to delete doodle from Cloudinary: ${e.message}`);
      }
    }

    await this.messageModel.deleteOne({ _id: message._id });

    if (this.conversationsService && message.conversationId) {
      await this.conversationsService.unpinMessages(message.conversationId.toString(), [messageId]);
      await this.conversationsService.resetLastMessageIfNeeded(message.conversationId.toString(), messageId);
    }

    return message;
  }

  async clearChat(conversationId: string, userId: string) {
    if (this.conversationsService) {
      await this.conversationsService.clearForUser(conversationId, userId);
    }
  }

  async addReaction(messageId: string, userId: string, emoji: string) {
    const message = await this.messageModel.findById(messageId);
    if (!message) throw new Error('Message not found');

    const conversation = await this.conversationsService.findById(
      message.conversationId.toString(),
      userId,
    );
    if (!conversation) {
      throw new ForbiddenException(
        'You are not a participant in this conversation',
      );
    }

    const isDirect = conversation.type === 'direct';

    if (isDirect) {
      // Direct (Single) Chat: One message can have only one reaction TOTAL
      // Replace any existing reactions (from any user) with the new one
      message.reactions = [
        {
          userId: new Types.ObjectId(userId),
          emoji,
        },
      ];
    } else {
      // Group Chat: One user can give only one reaction
      // Replace previous reaction by the same user
      message.reactions = message.reactions.filter(
        (r: any) => r.userId.toString() !== userId.toString(),
      );
      message.reactions.push({
        userId: new Types.ObjectId(userId),
        emoji,
      });
    }

    await message.save();
    return message;
  }

  async removeReaction(messageId: string, userId: string, emoji: string) {
    const message = await this.messageModel.findById(messageId);
    if (!message) throw new Error('Message not found');

    const conversation = await this.conversationsService.findById(
      message.conversationId.toString(),
      userId,
    );
    if (!conversation) {
      throw new ForbiddenException(
        'You are not a participant in this conversation',
      );
    }

    const originalLength = message.reactions.length;
    message.reactions = message.reactions.filter(
      (r: any) =>
        !(r.userId.toString() === userId.toString() && r.emoji === emoji),
    );

    if (message.reactions.length !== originalLength) {
      await message.save();
    }
    return message;
  }

  /* 
   Legacy PDF signing removed in favor of Firebase Storage architecture.
  */

  private async handleActivityTriggers(
    message: any,
    senderId: string,
    conversationId: string,
  ) {
    try {
      const conversation =
        await this.conversationsService.findById(conversationId);
      if (!conversation) return;

      const isGroup = conversation.type === 'group';

      // 1. Handle Mentions
      const mentionRegex = /@(\w+)/g;
      const matches = message.content.matchAll(mentionRegex);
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
            entityId: message._id.toString(),
            content: message.content,
            metadata: { conversationId, messageId: message._id.toString() },
          });
        }
      }

      // 2. Handle Replies
      if (message.replyTo) {
        const repliedMessage = await this.messageModel.findById(
          message.replyTo,
        );
        const recipientId = repliedMessage?.senderId?.toString();
        if (recipientId && recipientId !== senderId) {
          await this.activityService.create({
            userId: recipientId,
            actorId: senderId,
            type: 'reply',
            entityType: 'message',
            entityId: message._id.toString(),
            content: message.content,
            metadata: { conversationId, messageId: message._id.toString() },
          });
        }
      }

      // 3. Handle Direct Messages (if no mention/reply already handled it, or maybe always for the other person in DM)
      if (!isGroup) {
        const otherParticipant = conversation.participants.find(
          (p) =>
            (p.userId?._id?.toString() || p.userId?.toString()) !== senderId,
        );
        const recipientId =
          otherParticipant?.userId?._id?.toString() ||
          otherParticipant?.userId?.toString();

        if (recipientId && !mentionedUsernames.length && !message.replyTo) {
          await this.activityService.create({
            userId: recipientId,
            actorId: senderId,
            type: 'direct_message',
            entityType: 'message',
            entityId: message._id.toString(),
            content: message.content,
            metadata: { conversationId, messageId: message._id.toString() },
          });
        }
      }
    } catch (err) {
      console.error(
        '[MessagesService] Failed to handle activity triggers:',
        err,
      );
    }
  }

  async getLastMessageForUser(
    conversationId: string,
    userId: string,
  ): Promise<Message | null> {
    if (!conversationId || !Types.ObjectId.isValid(conversationId)) {
      return null;
    }
    const userObjId = Types.ObjectId.isValid(userId) ? new Types.ObjectId(userId) : null;
    return this.messageModel
      .findOne({
        conversationId: new Types.ObjectId(conversationId),
        deletedFor: { $nin: [userObjId, userId, userId?.toString()].filter(Boolean) },
      })
      .sort({ createdAt: -1 })
      .populate('senderId', 'firstName lastName name avatar email username')
      .exec();
  }

  async editMessage(
    messageId: string, 
    userId: string, 
    content: string,
    initializationVector?: string,
    encryptionKeyId?: string,
    isEncrypted?: boolean
  ): Promise<Message> {
    const message = await this.messageModel.findOne({
      _id: new Types.ObjectId(messageId),
      senderId: new Types.ObjectId(userId),
    });

    if (!message) {
      throw new ForbiddenException('You can only edit your own messages');
    }

    if (message.readBy && message.readBy.length > 0) {
      throw new BadRequestException('Cannot edit a message that has already been read');
    }

    message.content = content;
    if (initializationVector !== undefined) message.initializationVector = initializationVector;
    if (encryptionKeyId !== undefined) message.encryptionKeyId = encryptionKeyId;
    if (isEncrypted !== undefined) message.isEncrypted = isEncrypted;
    message.isEdited = true;
    return message.save();
  }
}

function maskContactDetails(text: string): string {
  if (!text) return text;
  const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/gi;
  const phoneRegex = /(\+?\d{1,4}[-.\s]?)?\(?\d{3,4}\)?[-.\s]?\d{3,4}[-.\s]?\d{4}|\b\d{8,12}\b/g;
  const linkRegex = /https?:\/\/[^\s]+|www\.[^\s]+|\b(whatsapp|telegram|discord|skype|zoom|meet|google meet)\b/gi;

  return text
    .replace(emailRegex, '**********')
    .replace(phoneRegex, '**********')
    .replace(linkRegex, '**********');
}

