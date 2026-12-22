import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  Activity,
  ActivityDocument,
} from '../../database/schemas/activity.schema.js';
import { MessagingGateway } from '../socket/messaging.gateway.js';
import { ModuleRef } from '@nestjs/core';
import { PushNotificationService as NotificationsService } from '../notification/push-notification.service.js';

@Injectable()
export class ActivityService {
  private readonly logger = new Logger(ActivityService.name);
  private messagingGateway: MessagingGateway;

  constructor(
    @InjectModel(Activity.name) private activityModel: Model<ActivityDocument>,
    private moduleRef: ModuleRef,
    private notificationsService: NotificationsService,
  ) { }

  onModuleInit() {
    this.messagingGateway = this.moduleRef.get(MessagingGateway, {
      strict: false,
    });
  }

  async create(
    data: Partial<Activity>,
    options?: { skipPush?: boolean },
  ): Promise<ActivityDocument | null> {
    if (data.userId) {
      const userModel = this.activityModel.db.model('User');
      const user = await userModel.findById(data.userId).select('notificationPreferences').lean();

      if (user && (user as any).notificationPreferences) {
        const pref = (user as any).notificationPreferences;
        const activityPref = pref.activity || {};
        const securityPref = pref.security || {};

        const type = data.type || '';

        let canCreate = true;

        if (type === 'mention' && activityPref.mentionsAndTags === false) canCreate = false;
        if (['direct_message', 'reply'].includes(type) && activityPref.directMessages === false) canCreate = false;
        if (['security_alert', 'login_alert'].includes(type) && securityPref.securityAndLoginAlerts === false) canCreate = false;

        if (!canCreate) {
          this.logger.log(`Activity ${type} suppressed for user ${data.userId} due to preferences`);
          return null; // Return null gracefully as it was suppressed
        }
      }
    }

    const activity = await this.activityModel.create(data);
    const populated = await activity.populate(
      'actorId',
      'firstName lastName name avatar email username',
    );

    // Emit socket event to the recipient
    if (this.messagingGateway?.server) {
      this.messagingGateway.server
        .to(`user_${data.userId}`)
        .emit('activity:new', populated);
    }

    // Also emit unread count update
    if (data.userId && this.messagingGateway?.server) {
      const unreadCount = await this.getUnreadCount(data.userId);
      this.messagingGateway.server
        .to(`user_${data.userId}`)
        .emit('activity:unread_count', { count: unreadCount });
    }

    // ── FCM Push Notification for offline users ───────────────────────
    // Note: skip push for 'direct_message' and 'reply' here as they are
    // already handled by MessagingGateway with better 'offline' filtering.
    const skipPushTypes = ['direct_message', 'reply', 'mention'];
    if (
      data.userId &&
      !skipPushTypes.includes(data.type || '') &&
      !options?.skipPush
    ) {
      const actorObj = (populated as any).actorId;
      const actorName = actorObj?.firstName
        ? `${actorObj.firstName} ${actorObj.lastName || ''}`.trim()
        : actorObj?.name || actorObj?.username || 'Someone';

      const { title, body, type } = this.buildActivityNotification(
        data.type || '',
        actorName,
        data.content,
      );

      this.notificationsService
        .sendToUser(data.userId, {
          title,
          body,
          type,
          icon: actorObj?.avatar,
          activityId: activity._id.toString(),
          entityId: data.entityId?.toString(),
          chatId: data.metadata?.conversationId,
        })
        .catch((e) =>
          this.logger.error('Activity push notification failed:', e),
        );
    }
    // ─────────────────────────────────────────────────────

    return populated;
  }

  async findAll(userId: string, filter: string, page = 1, limit = 20) {
    const MESSAGING_TYPES = [
      'direct_message',
      'message',
      'group_added',
      'reply',
    ];

    const query: any = {
      userId,
    };

    switch (filter) {
      case 'freelance':
        query.type = { $regex: '^freelance_', $options: 'i' };
        break;
      case 'messages':
        query.type = { $in: ['direct_message', 'message', 'reply'] };
        break;
      case 'all':
      default:
        query.type = { $in: MESSAGING_TYPES };
        break;
    }

    const activities = await this.activityModel
      .find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('actorId', 'firstName lastName name avatar email username')
      .exec();

    return activities;
  }

  async markAsRead(activityId: string, userId: string) {
    const activity = await this.activityModel.findOneAndUpdate(
      { _id: activityId, userId },
      { isRead: true },
      { new: true },
    );

    if (activity && this.messagingGateway?.server) {
      const unreadCount = await this.getUnreadCount(userId);
      this.messagingGateway.server
        .to(`user_${userId}`)
        .emit('activity:unread_count', { count: unreadCount });
    }

    return activity;
  }

  async markAllAsRead(userId: string) {
    await this.activityModel.updateMany(
      { userId, isRead: false },
      { isRead: true },
    );

    if (this.messagingGateway?.server) {
      this.messagingGateway.server
        .to(`user_${userId}`)
        .emit('activity:unread_count', { count: 0 });
    }
  }

  async getUnreadCount(userId: string): Promise<number> {
    return (this.activityModel as any)
      .countDocuments({
        userId,
        isRead: false,
        type: { $ne: 'direct_message' }
      })
      .maxTimeMS(8000);
  }

  async deleteManyByEntityId(entityId: string): Promise<void> {
    await this.activityModel.deleteMany({ entityId });
  }

  private buildActivityNotification(
    activityType: string,
    actorName: string,
    content?: string,
  ): {
    title: string;
    body: string;
    type: 'message' | 'call' | 'meeting' | 'activity' | 'mention';
  } {
    const preview = content
      ? content.length > 80
        ? `${content.substring(0, 77)}...`
        : content
      : '';

    switch (activityType) {
      case 'mention':
        return {
          title: `🔔 ${actorName} mentioned you`,
          body: preview || 'You were mentioned in a message',
          type: 'mention',
        };
      case 'reply':
        return {
          title: `💬 ${actorName} replied to you`,
          body: preview || 'You have a new reply',
          type: 'message',
        };
      case 'direct_message':
        return {
          title: actorName,
          body: preview || 'Sent you a message',
          type: 'message',
        };
      case 'group_added':
        return {
          title: `👥 Added to Group`,
          body: `${actorName} added you to a group`,
          type: 'activity',
        };
      case 'follow':
        return {
          title: `👤 New Follower`,
          body: `${actorName} started following you`,
          type: 'activity',
        };
      default:
        return {
          title: `🔔 New Activity`,
          body: preview || `${actorName} has new activity for you`,
          type: 'activity',
        };
    }
  }
}
