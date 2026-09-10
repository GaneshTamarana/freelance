import { Controller, Get, Param, UseGuards, Req, ForbiddenException, NotFoundException } from '@nestjs/common';
import { WorkroomService } from '../services/workroom.service.js';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard.js';

@Controller('workrooms')
@UseGuards(JwtAuthGuard)
export class WorkroomController {
  constructor(private readonly workroomService: WorkroomService) {}

  @Get()
  async getWorkrooms(@Req() req) {
    const userId = req.user.userId || req.user.id || req.user._id;
    return this.workroomService.findByUserId(userId);
  }

  @Get(':id')
  async getWorkroom(@Param('id') id: string, @Req() req) {
    const userId = req.user.userId || req.user.id || req.user._id;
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

    return workroom;
  }
}
