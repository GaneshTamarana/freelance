import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  OnModuleInit,
} from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import { MessagesService } from './messages.service.js';
import { MessagingGateway } from '../socket/messaging.gateway.js';
import { CreateMessageDto } from './dto/create-message.dto.js';
import { JwtAuthGuard } from '../../modules/auth/guards/jwt-auth.guard.js';
import { SkipThrottle } from '@nestjs/throttler';

@Controller('messages')
@UseGuards(JwtAuthGuard)
export class MessagesController implements OnModuleInit {
  private messagingGateway: MessagingGateway;

  constructor(
    private readonly messagesService: MessagesService,
    private moduleRef: ModuleRef,
  ) {}

  onModuleInit() {
    this.messagingGateway = this.moduleRef.get(MessagingGateway, {
      strict: false,
    });
  }

  @Post()
  async create(@Body() createMessageDto: CreateMessageDto, @Request() req) {
    const senderId = req.user.userId;
    const message = await this.messagesService.create(
      createMessageDto,
      senderId,
    );

    const messageObj = (message as any).toObject
      ? (message as any).toObject()
      : message;

    // Broadcast via socket
    if (this.messagingGateway) {
      this.messagingGateway.broadcastMessage(messageObj);

      // Carry the plaintext preview — sent by client but NOT stored in DB — through
      // to the push notification builder so the notification shows real text.
      if (createMessageDto.plaintext) {
        messageObj.plaintext = createMessageDto.plaintext;
      }

      // Call push notification
      let pushType: 'message' | 'reply' | 'forward' | 'pin' = 'message';
      if (messageObj.isForwarded) pushType = 'forward';
      else if (messageObj.replyTo) pushType = 'reply';

      this.messagingGateway
        .sendMessagePushNotification(messageObj, senderId, pushType)
        .catch((e) => console.error('Push notification failed:', e));
    }

    return messageObj;
  }

  @Patch(':messageId')
  async editMessage(
    @Param('messageId') messageId: string,
    @Body() body: { content: string; initializationVector?: string; encryptionKeyId?: string; isEncrypted?: boolean; plaintext?: string },
    @Request() req,
  ) {
    const userId = req.user.userId;
    const message = await this.messagesService.editMessage(
      messageId,
      userId,
      body.content,
      body.initializationVector,
      body.encryptionKeyId,
      body.isEncrypted
    );

    const messageObj = (message as any).toObject
      ? (message as any).toObject()
      : message;

    if (this.messagingGateway?.server) {
      this.messagingGateway.server
        .to(`conversation:${messageObj.conversationId}`)
        .emit('message:edited', {
          conversationId: messageObj.conversationId,
          messageId,
          content: body.content,
          initializationVector: body.initializationVector,
          encryptionKeyId: body.encryptionKeyId,
          isEncrypted: body.isEncrypted,
          isEdited: true,
        });
    }

    return messageObj;
  }

  @Post(':messageId/reactions')
  async addReaction(
    @Param('messageId') messageId: string,
    @Body() body: { emoji: string },
    @Request() req,
  ) {
    const userId = req.user.userId;
    const message = await this.messagesService.addReaction(
      messageId,
      userId,
      body.emoji,
    );

    const messageObj = (message as any).toObject
      ? (message as any).toObject()
      : message;

    // Broadcast
    if (this.messagingGateway?.server) {
        this.messagingGateway.server
          .to(`conversation:${messageObj.conversationId}`)
          .emit('message:reaction', {
            conversationId: messageObj.conversationId,
            messageId,
            reactions: messageObj.reactions,
          });
    }

    return messageObj;
  }

  @Delete(':messageId/reactions')
  async removeReaction(
    @Param('messageId') messageId: string,
    @Body() body: { emoji: string },
    @Request() req,
  ) {
    const userId = req.user.userId;
    const message = await this.messagesService.removeReaction(
      messageId,
      userId,
      body.emoji,
    );

    const messageObj = (message as any).toObject
      ? (message as any).toObject()
      : message;

    // Broadcast
    if (this.messagingGateway?.server) {
        this.messagingGateway.server
          .to(`conversation:${messageObj.conversationId}`)
          .emit('message:reaction', {
            conversationId: messageObj.conversationId,
            messageId,
            reactions: messageObj.reactions,
          });
    }

    return messageObj;
  }

  @Get('upload-signature')
  async getUploadSignature(
    @Query('folder') folder: string,
    @Query('format') format: string,
    @Query('background') background: string,
    @Request() req,
  ) {
    const userId = req.user?.userId || req.query?.mockUserId;
    return this.messagesService.getUploadSignature(
      userId,
      folder,
      format,
      background,
    );
  }

  @Patch('bulk/star')
  async starMessages(@Body() body: { messageIds: string[] }, @Request() req) {
    const userId = req.user.userId;
    await this.messagesService.starMessages(body.messageIds, userId);
    return { success: true };
  }

  @Patch('bulk/unstar')
  async unstarMessages(@Body() body: { messageIds: string[] }, @Request() req) {
    const userId = req.user.userId;
    await this.messagesService.unstarMessages(body.messageIds, userId);
    return { success: true };
  }

  @Post('bulk-delete')
  async deleteMessages(@Body() body: { messageIds: string[] }, @Request() req) {
    const userId = req.user.userId;
    const conversationIds = await this.messagesService.deleteMessages(body.messageIds, userId);
    
    // Broadcast deletion to all relevant conversations, including who deleted them
    if (this.messagingGateway?.server && conversationIds && conversationIds.length > 0) {
      for (const convId of conversationIds) {
        this.messagingGateway.server
          .to(`conversation:${convId}`)
          .emit('messages:deleted', {
            conversationId: convId,
            messageIds: body.messageIds,
            deletedBy: userId,
          });
      }
    }
    
    return { success: true };
  }

  @Delete('conversation/:conversationId/clear')
  async clearChat(
    @Param('conversationId') conversationId: string,
    @Request() req,
  ) {
    const userId = req.user.userId;
    await this.messagesService.clearChat(conversationId, userId);
    return { success: true };
  }

  @Get(':conversationId')
  @SkipThrottle()
  async findByConversation(
    @Param('conversationId') conversationId: string,
    @Query('cursor') cursor: string,
    @Query('limit') limit: string,
    @Query('order') order: 'asc' | 'desc', // Added order param
    @Request() req,
  ) {
    const userId = req.user.userId;
    const cursorDate = cursor && cursor !== 'undefined' ? new Date(cursor) : undefined;
    const parsedLimit = limit && limit !== 'undefined' ? parseInt(limit, 10) : 30;
    const pageLimit = isNaN(parsedLimit) ? 30 : parsedLimit;
    return this.messagesService.getByConversation(
      conversationId,
      userId,
      cursorDate,
      pageLimit,
      order, // Pass order to service
    );
  }
}
