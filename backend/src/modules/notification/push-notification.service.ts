import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { FirebaseAdminService } from '../../firebase/firebase-admin.service.js';
import { User, UserDocument } from '../../database/schemas/user.schema.js';
import { RedisService } from '../../infrastructure/redis/redis.service.js';
import { RegisterTokenDto } from './dto/register-token.dto.js';
import {
  NotificationType,
  FcmPayload,
  TTL_MAP,
  buildPayload,
} from './notification-payload.builder.js';

export interface PushNotificationPayload {
  title: string;
  body: string;
  type: string;
  entityId?: string;
  chatId?: string;
  callId?: string;
  meetingId?: string;
  activityId?: string;
  conversationType?: string;
  callerName?: string;
  callerId?: string;
  callerAvatar?: string;
  icon?: string;
  badge?: string;
  imageUrl?: string;
  [key: string]: any;
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    @InjectModel(User.name)
    private userModel: Model<UserDocument>,
    private firebaseAdminService: FirebaseAdminService,
    private redisService: RedisService,
  ) { }

  /**
   * Register or update an FCM token for a user.
   * Fixes token fan-out duplication by pulling the token from any other users first.
   */
  async registerToken(
    userId: string,
    dto: RegisterTokenDto,
  ): Promise<{ success: boolean }> {
    try {
      const { token } = dto;

      // Remove this token from ANY other user first (device reassignment)
      await this.userModel.updateMany(
        { fcmTokens: token, _id: { $ne: new Types.ObjectId(userId) } },
        { $pull: { fcmTokens: token } } as any,
      );

      // Upsert — add token only if not already present for this user
      await this.userModel.findByIdAndUpdate(
        userId,
        { $addToSet: { fcmTokens: token } },
        { new: true },
      );

      this.logger.log(`FCM token registered for user ${userId}`);
      return { success: true };
    } catch (error) {
      this.logger.error(`Failed to register token for user ${userId}:`, error);
      return { success: false };
    }
  }

  /**
   * Remove an FCM token (logout / token refresh).
   */
  async removeToken(userId: string, token: string): Promise<void> {
    await this.userModel.findByIdAndUpdate(userId, {
      $pull: { fcmTokens: token },
    });
  }

  /**
   * Remove all tokens for a user (account logout from all devices).
   */
  async removeAllTokensForUser(userId: string): Promise<void> {
    await this.userModel.findByIdAndUpdate(userId, {
      $set: { fcmTokens: [] },
    });
  }

  /**
   * Redis idempotency lock: skips sending if a notification with this key was sent in the last 30s.
   */
  async sendWithDedup(
    userId: string,
    notificationKey: string,
    payload: any,
  ): Promise<void> {
    if (!this.redisService.isReady()) {
      // Bypass dedup if Redis is down
      await this.sendFcm(userId, payload);
      return;
    }

    const ttl = payload.type === 'call' ? 2 : 30;
    const lockKey = `notif:dedup:${notificationKey}`;
    const acquired = await this.redisService.set(lockKey, '1', ttl, 'NX');
    if (!acquired) {
      this.logger.log(`Duplicate notification suppressed for key: ${notificationKey}`);
      return;
    }
    await this.sendFcm(userId, payload);
  }

  /**
   * Send a push notification to all devices of a specific user.
   */
  async sendToUser(
    recipientId: string,
    payload: PushNotificationPayload,
    senderId?: string,
  ): Promise<void> {
    if (!this.firebaseAdminService.isInitialized()) return;

    // Self-notification guard: never send to the sender's own tokens
    if (senderId && senderId.toString() === recipientId.toString()) return;

    // Create unique key per event for deduplication (avoiding timestamps)
    const uniqueId =
      payload.activityId ||
      payload.chatId ||
      payload.callId ||
      payload.meetingId ||
      payload.entityId ||
      'fallback';
    const notificationKey = `notif:${payload.type}:${uniqueId}:${recipientId}`;

    await this.sendWithDedup(recipientId, notificationKey, payload);
  }

  /**
   * Send push notifications to multiple users.
   */
  async sendToUsers(
    userIds: string[],
    payload: PushNotificationPayload,
    senderId?: string,
  ): Promise<void> {
    if (!this.firebaseAdminService.isInitialized() || userIds.length === 0)
      return;

    await Promise.all(
      userIds.map((uid) => this.sendToUser(uid, payload, senderId)),
    );
  }

  /**
   * Resolve user tokens and dispatch batch FCM push notifications
   */
  async sendToUsersBatch(
    userIds: string[],
    payload: PushNotificationPayload,
    senderId?: string,
  ): Promise<void> {
    if (!this.firebaseAdminService.isInitialized() || userIds.length === 0) return;

    // Filter out senderId if present
    const recipientIds = senderId
      ? userIds.filter((uid) => uid.toString() !== senderId.toString())
      : userIds;

    if (recipientIds.length === 0) return;

    // Fetch users and their fcmTokens
    const users = await this.userModel
      .find({ _id: { $in: recipientIds } })
      .select('fcmTokens notificationPreferences')
      .lean()
      .exec();

    // Map template copy payload
    const finalPayload = buildPayload(payload.type as any, payload);

    const notifications: Array<{ token: string; payload: any }> = [];

    for (const user of users) {
      const prefs = (user as any).notificationPreferences;
      if (prefs) {
        const channels = prefs.channels || {};
        const activity = prefs.activity || {};
        const jobs = prefs.jobs || {};

        if (channels.push === false) continue;
        if (payload.type === 'message' && activity.directMessages === false) continue;
        if (payload.type === 'mention' && activity.mentionsAndTags === false) continue;
        if (payload.type === 'call' && jobs.interviewVideoCalls === false) continue;
        if (payload.type === 'comment' && activity.commentsAndLikes === false) continue;
      }

      const tokens = (user as any).fcmTokens || [];
      for (const token of tokens) {
        notifications.push({
          token,
          payload: {
            notification: {
              title: finalPayload.notification.title,
              body: finalPayload.notification.body,
            },
            data: {
              type: payload.type,
              title: finalPayload.notification.title,
              body: finalPayload.notification.body,
              ...finalPayload.data,
              chatId: payload.chatId || '',
              callId: payload.callId || '',
              meetingId: payload.meetingId || '',
              activityId: payload.activityId || '',
              entityId: payload.entityId || '',
              icon: payload.icon || '',
            },
            ttl: finalPayload.ttl,
          },
        });
      }
    }

    if (notifications.length > 0) {
      await this.sendBatch(notifications);
    }
  }

  /**
   * Sends FCM multicast message to single user's devices. Sets high priority and correct TTL.
   */
  async sendFcm(userId: string, payload: any): Promise<void> {
    try {
      const user = await this.userModel
        .findById(userId)
        .select('fcmTokens notificationPreferences')
        .lean();
      if (!user) return;

      // Check notification preferences before sending
      const pref = user.notificationPreferences;
      if (pref) {
        const channels = pref.channels || {};
        const activity = pref.activity || {};
        const jobs = pref.jobs || {};

        if (channels.push === false) return;
        if (payload.type === 'message' && activity.directMessages === false) return;
        if (payload.type === 'mention' && activity.mentionsAndTags === false) return;
        if (payload.type === 'call' && jobs.interviewVideoCalls === false) return;
        if (payload.type === 'comment' && activity.commentsAndLikes === false) return;
      }

      // Skip push notification if user is actively viewing this conversation
      if (payload.chatId) {
        const isViewing = await this.redisService.get(
          `presence:conversation:${payload.chatId}:${userId}`,
        );
        if (isViewing) return;
      }

      // Rate limiting: max 10 notifications per user per minute
      const rateKey = `notif:rate:${userId}`;
      const count = await this.redisService.incr(rateKey);
      if (count === 1) await this.redisService.expire(rateKey, 60);
      if (count > 10) {
        this.logger.warn(`Rate limit exceeded for user ${userId}`);
        return;
      }

      const tokens: string[] = Array.from(new Set(user.fcmTokens || []));
      this.logger.log(`[FCM-DEBUG] Resolved ${tokens.length} tokens for user ${userId}`);
      if (tokens.length === 0) return;

      const messaging = this.firebaseAdminService.getMessaging();
      if (!messaging) {
        this.logger.error('[FCM-DEBUG] Firebase Admin messaging is not initialized!');
        return;
      }

      const clickUrl = this.buildClickUrl(payload);
      const isCall = payload.type === 'call';
      const type = payload.type || payload.data?.type || 'activity';
      const ttl = payload.ttl || TTL_MAP[type as NotificationType] || 86400;

      const message: any = {
        tokens,
        ...(!isCall && {
          notification: {
            title: payload.notification?.title || payload.title,
            body: payload.notification?.body || payload.body,
            ...(payload.imageUrl && { imageUrl: payload.imageUrl }),
          },
        }),
        data: {
          title: payload.notification?.title || payload.title || '',
          body: payload.notification?.body || payload.body || '',
          type,
          tag: payload.data?.tag || payload.tag || type,
          entityId: payload.entityId || payload.data?.entityId || '',
          chatId: payload.chatId || payload.data?.chatId || '',
          callId: payload.callId || payload.data?.callId || '',
          meetingId: payload.meetingId || payload.data?.meetingId || '',
          activityId: payload.activityId || payload.data?.activityId || '',
          conversationType: payload.conversationType || '',
          callerName: payload.callerName || '',
          callerId: payload.callerId || '',
          callerAvatar: payload.callerAvatar || '',
          icon: payload.icon || '',
          clickUrl,
          timestamp: Date.now().toString(),
          ...payload.data,
        },
        webpush: {
          headers: {
            Urgency: 'high',
            TTL: String(ttl),
          },
          ...(!isCall && {
            notification: {
              title: payload.notification?.title || payload.title,
              body: payload.notification?.body || payload.body,
              icon: payload.icon || '/icons/notification-icon-192.png',
              badge: payload.badge || '/icons/notification-badge-72.png',
              tag: payload.data?.tag || payload.tag || type,
              requireInteraction: false,
              vibrate: [200, 100, 200],
              data: {
                url: clickUrl,
                type,
                tag: payload.data?.tag || payload.tag || type,
                entityId: payload.entityId || payload.data?.entityId || '',
                chatId: payload.chatId || payload.data?.chatId || '',
                callId: payload.callId || payload.data?.callId || '',
                meetingId: payload.meetingId || payload.data?.meetingId || '',
                activityId: payload.activityId || payload.data?.activityId || '',
              },
            },
          }),
          fcmOptions: {
            link: clickUrl,
          },
        },
        android: {
          priority: 'high',
          ...(!isCall && {
            notification: {
              icon: 'notification_icon',
              color: '#6366f1',
              sound: 'default',
              clickAction: 'FLUTTER_NOTIFICATION_CLICK',
              channelId: 'eduprova_messages',
            },
          }),
        },
        apns: {
          headers: {
            'apns-priority': '10',
            ...(isCall && { 'apns-push-type': 'voip' }),
          },
          payload: {
            aps: {
              sound: 'default',
              category: isCall ? 'INCOMING_CALL' : 'GENERAL',
              ...(isCall && { 'content-available': 1 }),
            },
          },
        },
      };

      this.logger.log(`[FCM-DEBUG] Dispatching FCM message for user ${userId}. Type: ${type}, Tokens: ${tokens.length}`);
      const response = await messaging.sendEachForMulticast(message);

      this.logger.log(
        `[FCM-DEBUG] FCM Result for User ${userId}: ${response.successCount} sent, ${response.failureCount} failed.`,
      );

      const deadTokens: string[] = [];
      response.responses.forEach((resp, idx) => {
        if (!resp.success) {
          const code = resp.error?.code;
          if (
            code === 'messaging/invalid-registration-token' ||
            code === 'messaging/registration-token-not-registered'
          ) {
            deadTokens.push(tokens[idx]);
          }
        }
      });

      if (deadTokens.length > 0) {
        await this.removeStaleTokens(userId, deadTokens);
      }
    } catch (error) {
      this.logger.error(`sendFcm failed for user ${userId}:`, error);
    }
  }

  private async removeStaleTokens(userId: string, tokens: string[]): Promise<void> {
    await this.userModel.findByIdAndUpdate(userId, {
      $pullAll: { fcmTokens: tokens },
    });
    this.logger.log(`Cleaned up ${tokens.length} stale tokens for user ${userId}`);
  }

  private async removeStaleToken(token: string): Promise<void> {
    await this.userModel.updateMany(
      { fcmTokens: token },
      { $pull: { fcmTokens: token } } as any,
    );
  }

  /**
   * Sends batch notifications to multiple tokens. Handles chunking, priorities, TTL, and cleanup.
   */
  async sendBatch(
    notifications: Array<{ token: string; payload: FcmPayload }>,
  ): Promise<void> {
    const messaging = this.firebaseAdminService.getMessaging();
    if (!messaging || notifications.length === 0) return;

    const BATCH_SIZE = 500; // Firebase max per multicast call
    const chunks: Array<Array<{ token: string; payload: FcmPayload }>> = [];

    for (let i = 0; i < notifications.length; i += BATCH_SIZE) {
      chunks.push(notifications.slice(i, i + BATCH_SIZE));
    }

    await Promise.allSettled(
      chunks.map(async (chunk) => {
        const payload = chunk[0].payload;
        const type = payload.data?.type || 'activity';
        const ttl = payload.ttl || TTL_MAP[type as NotificationType] || 86400;
        const clickUrl = this.buildClickUrl(payload as any);

        const multicastMessage = {
          tokens: chunk.map((n) => n.token),
          notification: payload.notification,
          data: {
            ...payload.data,
            clickUrl,
            timestamp: Date.now().toString(),
          },
          android: { priority: 'high' as const },
          webpush: {
            headers: {
              Urgency: 'high',
              TTL: String(ttl),
            },
            notification: {
              title: payload.notification?.title,
              body: payload.notification?.body,
              icon: '/icons/notification-icon-192.png',
              badge: '/icons/notification-badge-72.png',
              tag: payload.data?.tag || type,
              data: {
                url: clickUrl,
                type,
                tag: payload.data?.tag || type,
                ...payload.data,
              },
            },
            fcmOptions: {
              link: clickUrl,
            },
          },
        };

        const response = await messaging.sendEachForMulticast(multicastMessage as any);

        // Clean up stale/invalid tokens automatically
        for (let idx = 0; idx < response.responses.length; idx++) {
          const resp = response.responses[idx];
          if (!resp.success) {
            const code = resp.error?.code;
            if (
              code === 'messaging/invalid-registration-token' ||
              code === 'messaging/registration-token-not-registered'
            ) {
              await this.removeStaleToken(chunk[idx].token);
            }
          }
        }
      })
    );
  }

  /**
   * Build click URL based on notification type.
   */
  private buildClickUrl(payload: PushNotificationPayload): string {
    const baseUrl = process.env.FRONTEND_URL || 'http://localhost:3000';

    switch (payload.type) {
      case 'message':
      case 'chat':
        return payload.chatId
          ? `${baseUrl}/workroom/${payload.chatId}`
          : `${baseUrl}/seller/workroom`;
      case 'order':
        return payload.orderId
          ? `${baseUrl}/workroom/${payload.orderId}`
          : `${baseUrl}/seller/orders`;
      case 'proposal':
        return payload.projectId
          ? `${baseUrl}/client/projects/${payload.projectId}`
          : `${baseUrl}/client/projects`;
      case 'activity':
      default:
        return `${baseUrl}/notifications`;
    }
  }
}

export { NotificationsService as PushNotificationService };
