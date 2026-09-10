import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  Request,
  Req,
  HttpCode,
  HttpStatus,
  ParseIntPipe,
  DefaultValuePipe,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { NotificationService } from './notification.service.js';
import { PushNotificationService } from './push-notification.service.js';
import { RegisterTokenDto } from './dto/register-token.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { Throttle } from '@nestjs/throttler';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationController {
  constructor(
    private readonly notificationService: NotificationService,
    private readonly pushNotificationService: PushNotificationService,
  ) {}

  @Get()
  async getNotifications(
    @Request() req,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
  ) {
    return this.notificationService.getUserNotifications(
      req.user.userId || req.user.id,
      page,
      limit,
    );
  }

  @Patch(':id/read')
  async markAsRead(@Param('id') id: string, @Request() req) {
    return this.notificationService.markAsRead(
      id,
      req.user.userId || req.user.id,
    );
  }

  @Patch('read-all')
  async markAllAsRead(@Request() req) {
    return this.notificationService.markAllAsRead(
      req.user.userId || req.user.id,
    );
  }

  @Delete(':id')
  async deleteNotification(
    @Param('id') id: string,
    @Request() req,
  ): Promise<any> {
    return this.notificationService.delete(id, req.user.userId || req.user.id);
  }

  @Delete()
  async deleteAll(@Request() req): Promise<any> {
    return this.notificationService.deleteAll(req.user.userId || req.user.id);
  }

  /**
   * POST /notifications/register-token
   * Store FCM token mapped to the authenticated user.
   */
  @Post('register-token')
  @HttpCode(HttpStatus.OK)
  @Throttle({ short: { limit: 10, ttl: 60000 } })
  async registerToken(@Body() dto: RegisterTokenDto, @Req() req: any) {
    const userId =
      req.user?.userId || req.user?.id || req.user?._id || req.user?.sub;
    if (!userId) {
      new Logger('NotificationController').warn(
        `Registration failed: user context missing. req.user: ${JSON.stringify(req.user)}`,
      );
      throw new UnauthorizedException(
        'User not authenticated for notification registration',
      );
    }
    return this.pushNotificationService.registerToken(userId, dto);
  }

  /**
   * DELETE /notifications/token
   * Remove a specific FCM token (on logout or token refresh).
   */
  @Delete('token')
  @HttpCode(HttpStatus.OK)
  async removeToken(@Body() body: { token: string }, @Req() req: any) {
    const userId =
      req.user?.userId || req.user?.id || req.user?._id || req.user?.sub;
    await this.pushNotificationService.removeToken(userId, body.token);
    return { success: true };
  }

  /**
   * DELETE /notifications/tokens
   * Remove all FCM tokens for the user (full logout).
   */
  @Delete('tokens')
  @HttpCode(HttpStatus.OK)
  async removeAllTokens(@Req() req: any) {
    const userId =
      req.user?.userId || req.user?.id || req.user?._id || req.user?.sub;
    await this.pushNotificationService.removeAllTokensForUser(userId);
    return { success: true };
  }
}

