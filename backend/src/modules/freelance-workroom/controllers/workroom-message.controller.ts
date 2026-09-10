import { Controller, Get, Post, Param, Body, UseGuards, Req, NotFoundException, ForbiddenException } from '@nestjs/common';
import { WorkroomMessageService } from '../services/workroom-message.service.js';
import { WorkroomService } from '../services/workroom.service.js';
import { ActivityService } from '../services/activity.service.js';
import { TimelineMapper } from '../mappers/timeline.mapper.js';
import { CreateMessageDto } from '../dto/create-message.dto.js';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard.js';

@Controller('workrooms')
@UseGuards(JwtAuthGuard)
export class WorkroomMessageController {
  constructor(
    private readonly messageService: WorkroomMessageService,
    private readonly workroomService: WorkroomService,
    private readonly activityService: ActivityService,
    private readonly timelineMapper: TimelineMapper,
  ) {}

  @Get(':id/messages')
  async getMessages(@Param('id') id: string, @Req() req) {
    const userId = req.user.userId || req.user.id || req.user._id;

    // Resolve workroom first to support both workroom._id and orderId
    let workroom = await this.workroomService.findById(id);
    if (!workroom) {
      workroom = await this.workroomService.findByOrderId(id);
    }
    if (!workroom) {
      throw new NotFoundException('Workroom not found');
    }

    const isParticipant =
      workroom.clientId.toString() === userId ||
      workroom.freelancerId.toString() === userId;

    if (!isParticipant) {
      throw new ForbiddenException('Access denied');
    }

    const workroomId = workroom._id.toString();

    // Fetch messages and activities in parallel using the resolved workroom._id
    const [messages, activities] = await Promise.all([
      this.messageService.findByWorkroomId(workroomId, userId),
      this.activityService.findByWorkroomId(workroomId),
    ]);

    // Map into unified timeline
    return this.timelineMapper.toTimeline(messages, activities);
  }

  @Post(':id/messages')
  async sendMessage(
    @Param('id') id: string,
    @Body() body: CreateMessageDto,
    @Req() req,
  ) {
    const userId = req.user.userId || req.user.id || req.user._id;

    let workroom = await this.workroomService.findById(id);
    if (!workroom) {
      workroom = await this.workroomService.findByOrderId(id);
    }
    if (!workroom) {
      throw new NotFoundException('Workroom not found');
    }

    const workroomId = workroom._id.toString();
    return this.messageService.sendMessage(
      workroomId,
      userId,
      body.content,
      (body.type || 'TEXT') as any,
    );
  }
}
