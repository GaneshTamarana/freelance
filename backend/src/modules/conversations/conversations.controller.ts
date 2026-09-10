import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  UseGuards,
  Request,
  Query,
  Delete,
} from '@nestjs/common';
import { ConversationsService } from './conversations.service.js';
import { CreateConversationDto } from './dto/create-conversation.dto.js';
import { JwtAuthGuard } from '../../modules/auth/guards/jwt-auth.guard.js';
import { SkipThrottle } from '@nestjs/throttler';
import fs from 'fs';
import path from 'path';

@Controller('conversations')
@UseGuards(JwtAuthGuard)
export class ConversationsController {
  constructor(private readonly conversationsService: ConversationsService) { }

  @Post()
  create(@Body() createConversationDto: CreateConversationDto, @Request() req) {
    // Mock user id for now if auth not ready, or use req.user.userId
    const userId = req.user?.userId || req.body?.mockUserId;
    return this.conversationsService.create(createConversationDto, userId);
  }

  @Get()
  @SkipThrottle()
  async findAll(
    @Request() req,
    @Query('page') pageNum: string,
    @Query('limit') limitNum: string,
    @Query('filter') filter: 'all' | 'groups' | 'unread' | 'favorites' = 'all',
    @Query('type') type?: string,
    @Query('scope') scope?: 'main' | 'freelance' | 'all',
    @Query('role') role?: 'client' | 'seller',
  ) {
    try {
      const userId = req.user?.userId || req.user?.id || req.user?._id || req.query?.mockUserId;
      const page = Number(pageNum) || 1;
      const limit = Number(limitNum) || 20;
      return await this.conversationsService.getForUser(
        userId,
        page,
        limit,
        filter,
        type,
        scope,
        role,
      );
    } catch (err: any) {
      console.error('[ConversationsController] error in findAll:', err);
      try {
        const logPath = path.join(process.cwd(), 'backend-error.log');
        const logEntry = `[${new Date().toISOString()}] userId: ${req.user?.userId}, error: ${err.stack || err.message || err}\n`;
        fs.appendFileSync(logPath, logEntry);
      } catch (_) { }
      return { conversations: [], total: 0, hasMore: false };
    }
  }

  @Patch(':id/toggle-pin')
  togglePin(@Param('id') id: string, @Request() req) {
    const userId = req.user?.userId || req.body?.mockUserId;
    return this.conversationsService.togglePin(id, userId);
  }

  @Patch(':id/toggle-archive')
  toggleArchive(
    @Param('id') id: string,
    @Body() body: { isArchived?: boolean },
    @Request() req,
  ) {
    const userId = req.user?.userId || req.body?.mockUserId;
    return this.conversationsService.toggleArchive(id, userId, body?.isArchived);
  }

  @Get('order/:orderId')
  @SkipThrottle()
  async findByOrder(@Param('orderId') orderId: string) {
    return await this.conversationsService.findWorkroomConversation(orderId);
  }

  @Get(':id')
  @SkipThrottle()
  findOne(@Param('id') id: string, @Request() req) {
    const userId = req.user?.userId || req.query?.mockUserId;
    return this.conversationsService.findById(id, userId);
  }

  @Patch(':id/participants')
  addParticipants(
    @Param('id') id: string,
    @Body() body: { userIds: string[] },
    @Request() req,
  ) {
    const requesterId = req.user?.userId || req.user?.id || req.user?._id || req.user?.sub;
    return this.conversationsService.addParticipants(
      id,
      body.userIds,
      requesterId,
    );
  }

  @Patch(':id/pending-participants/:targetUserId/approve')
  approveMemberRequest(
    @Param('id') id: string,
    @Param('targetUserId') targetUserId: string,
    @Request() req,
  ) {
    const requesterId = req.user?.userId || req.user?.id || req.user?._id || req.user?.sub;
    return this.conversationsService.approveMemberRequest(
      id,
      targetUserId,
      requesterId,
    );
  }

  @Patch(':id/pending-participants/:targetUserId/reject')
  rejectMemberRequest(
    @Param('id') id: string,
    @Param('targetUserId') targetUserId: string,
    @Request() req,
  ) {
    const requesterId = req.user?.userId || req.user?.id || req.user?._id || req.user?.sub;
    return this.conversationsService.rejectMemberRequest(
      id,
      targetUserId,
      requesterId,
    );
  }

  @Delete(':id/participants/:targetUserId')
  removeParticipant(
    @Param('id') id: string,
    @Param('targetUserId') targetUserId: string,
    @Request() req,
  ) {
    const requesterId = req.user?.userId || req.user?.id || req.user?._id || req.user?.sub;
    return this.conversationsService.removeParticipant(
      id,
      targetUserId,
      requesterId,
    );
  }

  @Patch('read/all')
  @Patch('all/read')
  markAllAsReadExplicit(@Request() req) {
    const userId = req.user?.userId || req.user?.id || req.user?._id || req.user?.sub || req.body?.mockUserId;
    return this.conversationsService.markAllAsReadGlobally(userId);
  }

  @Patch(':id/read')
  markAsRead(@Param('id') id: string, @Request() req) {
    const userId = req.user?.userId || req.user?.id || req.user?._id || req.user?.sub || req.body?.mockUserId;
    if (id === 'all') {
      return this.conversationsService.markAllAsReadGlobally(userId);
    }
    return this.conversationsService.markAsRead(id, userId);
  }

  @Patch(':id/unread')
  markAsUnread(@Param('id') id: string, @Request() req) {
    const userId = req.user?.userId || req.user?.id || req.user?._id || req.user?.sub || req.body?.mockUserId;
    return this.conversationsService.markAsUnread(id, userId);
  }

  @Patch(':id/mute')
  mute(
    @Param('id') id: string,
    @Body() body: { duration: number },
    @Request() req,
  ) {
    const userId = req.user.userId;
    return this.conversationsService.muteConversation(
      id,
      userId,
      body.duration,
    );
  }

  @Patch(':id/unmute')
  unmute(@Param('id') id: string, @Request() req) {
    const userId = req.user.userId;
    return this.conversationsService.unmuteConversation(id, userId);
  }

  @Patch(':id/disappearing')
  updateDisappearing(
    @Param('id') id: string,
    @Body() body: { enabled: boolean; duration: number },
    @Request() req,
  ) {
    return this.conversationsService.updateDisappearingMessages(
      id,
      body.enabled,
      body.duration,
      req.user.userId,
    );
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() body: { name?: string; avatar?: string; description?: string },
    @Request() req,
  ) {
    const requesterId = req.user?.userId;
    return this.conversationsService.update(id, body, requesterId);
  }
  @Post(':id/join')
  join(@Param('id') id: string, @Request() req) {
    const userId = req.user?.userId || req.user?.id || req.user?._id || req.user?.sub;
    return this.conversationsService.joinCommunityGroup(id, userId);
  }

  @Patch(':id/accept')
  acceptInvite(@Param('id') id: string, @Request() req) {
    const userId = req.user?.userId || req.body?.mockUserId;
    return this.conversationsService.acceptInvite(id, userId);
  }

  @Patch(':id/reject')
  rejectInvite(@Param('id') id: string, @Request() req) {
    const userId = req.user?.userId || req.body?.mockUserId;
    return this.conversationsService.rejectInvite(id, userId);
  }

  @Patch(':id/leave')
  leaveConversation(@Param('id') id: string, @Request() req) {
    const userId = req.user?.userId || req.body?.mockUserId;
    return this.conversationsService.leaveConversation(id, userId);
  }

  @Delete(':id')
  deleteConversation(@Param('id') id: string, @Request() req) {
    const userId = req.user?.userId || req.body?.mockUserId;
    return this.conversationsService.deleteConversation(id, userId);
  }

  @Post(':id/pin/:messageId')
  pinMessage(
    @Param('id') conversationId: string,
    @Param('messageId') messageId: string,
    @Request() req,
  ) {
    const userId = req.user?.userId || req.body?.mockUserId;
    return this.conversationsService.pinMessage(
      conversationId,
      messageId,
      userId,
    );
  }

  @Delete(':id/pin/:messageId')
  unpinMessage(
    @Param('id') conversationId: string,
    @Param('messageId') messageId: string,
    @Request() req,
  ) {
    const userId = req.user?.userId || req.body?.mockUserId;
    return this.conversationsService.unpinMessage(
      conversationId,
      messageId,
      userId,
    );
  }
}
