import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Query,
  UseGuards,
  Request,
  Logger,
} from '@nestjs/common';
import { ActivityService } from './activity.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { SkipThrottle } from '@nestjs/throttler';

@Controller('activity')
@UseGuards(JwtAuthGuard)
export class ActivityController {
  private readonly logger = new Logger(ActivityController.name);

  constructor(private readonly activityService: ActivityService) {}

  @SkipThrottle()
  @Get()
  async getActivities(
    @Request() req,
    @Query('filter') filter: string,
    @Query('page') page: string,
    @Query('limit') limit: string,
  ) {
    try {
      const userId = req.user?.userId || req.user?.id;
      const activities = await this.activityService.findAll(
        userId,
        filter,
        parseInt(page) || 1,
        parseInt(limit) || 20,
      );
      console.log(`[ActivityController] Fetched ${activities.length} activities for user ${userId} with filter ${filter}`);
      return activities;
    } catch (e: any) {
      require('fs').appendFileSync('error.log', 'Activity Error: ' + (e.stack || e.message) + '\n');
      throw e;
    }
  }

  @SkipThrottle()
  @Get('unread-count')
  async getUnreadCount(@Request() req) {
    try {
      const userId = req.user?.userId || req.user?.id || req.user?.sub;
      // Use MongoDB maxTimeMS to cancel the query server-side after 8 seconds
      const count = await this.activityService.getUnreadCount(userId);
      return { count };
    } catch (err) {
      const userId = req.user?.userId || req.user?.id || req.user?.sub;
      this.logger.error(
        `Failed to fetch unread count for user ${userId}: ${err.message}`,
      );
      return { count: 0 };
    }
  }

  @Patch(':id/read')
  async markAsRead(@Param('id') id: string, @Request() req) {
    const userId = req.user?.userId || req.user?.id;
    return this.activityService.markAsRead(id, userId);
  }

  @Post('mark-all-read')
  async markAllRead(@Request() req) {
    const userId = req.user?.userId || req.user?.id;
    await this.activityService.markAllAsRead(userId);
    return { success: true };
  }
}
