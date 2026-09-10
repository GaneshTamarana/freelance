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
        const learningPref = pref.learning || {};
        const jobsPref = pref.jobs || {};
        const securityPref = pref.security || {};

        const type = data.type || '';

        let canCreate = true;

        if (['comment_mention', 'post_mention', 'mention'].includes(type) && activityPref.mentionsAndTags === false) canCreate = false;
        if (['post_comment', 'post_like', 'comment_like'].includes(type) && activityPref.commentsAndLikes === false) canCreate = false;
        if (['direct_message', 'reply'].includes(type) && activityPref.directMessages === false) canCreate = false;
        if (['meeting_invite', 'interview_invite', 'interview_reminder'].includes(type) && jobsPref.interviewVideoCalls === false) canCreate = false;
        if (['course_update', 'live_class_scheduled', 'lesson_added'].includes(type) && learningPref.courseUpdatesAndDeadlines === false) canCreate = false;
        if (['job_alert', 'recruiter_application'].includes(type) && jobsPref.jobAndInterviewAlerts === false) canCreate = false;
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
          meetingId: data.metadata?.meetingId,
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
      'community_added',
      'meeting_invite',
      'meeting_update',
      'meeting_reminder',
      'reply',
    ];

    const query: any = {
      userId,
    };

    switch (filter) {
      case 'social':
        query.type = { $in: ['follow', 'mention', 'post_mention', 'reply', 'story_like'] };
        break;
      case 'posts':
        query.type = { $in: ['post_like', 'post_comment', 'post_share', 'course_like'] };
        break;
      case 'comments':
        query.type = { $in: ['post_comment', 'reply', 'story_comment'] };
        break;
      case 'live':
        query.type = { $in: ['live_started', 'live_upcoming'] };
        break;
      case 'freelance':
        query.type = { $regex: '^freelance_', $options: 'i' };
        break;
      case 'meetings':
        query.type = { $regex: '^meeting_', $options: 'i' };
        break;
      case 'communities':
        query.type = { $in: ['community_added', 'group_added'] };
        break;
      case 'messages':
        query.type = { $in: ['direct_message', 'message', 'reply'] };
        break;
      case 'courses':
        query.type = {
          $in: [
            'course_enrolled',
            'course_completed',
            'new_lesson',
            'certificate_issued',
            'doubt_answered',
            'course_like',
          ],
        };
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

    if (activities.length > 0) {
      const postIds: any[] = [];
      const commentIds: any[] = [];
      const courseIds: any[] = [];

      activities.forEach((act) => {
        const type = act.type;
        const entityType = act.entityType;
        const entityId = act.metadata?.postId || act.entityId;

        if (entityType === 'course' || type === 'course_like') {
          const cid = act.metadata?.courseId || act.entityId;
          if (cid) courseIds.push(cid);
        } else if (
          entityType === 'comment' ||
          ['reply', 'comment_like', 'comment_mention'].includes(type)
        ) {
          const cid = act.metadata?.commentId || act.entityId;
          if (cid) commentIds.push(cid);
        } else if (
          entityType === 'post' ||
          ['post_like', 'post_comment', 'post_mention', 'post_share'].includes(type)
        ) {
          if (entityId) postIds.push(entityId);
        }
      });

      const getModel = (name: string) => {
        try {
          return this.activityModel.db.model(name);
        } catch {
          return null;
        }
      };
      const postModel = getModel('Post');
      const commentModel = getModel('Comment');
      const courseModel = getModel('Course');

      const [posts, comments, courses] = await Promise.all([
        postIds.length > 0 && postModel
          ? postModel
            .find({ _id: { $in: postIds } })
            .select('caption media pdfUrl fileType')
            .lean()
          : [],
        commentIds.length > 0 && commentModel
          ? commentModel
            .find({ _id: { $in: commentIds } })
            .select('content postId')
            .lean()
          : [],
        courseIds.length > 0 && courseModel
          ? courseModel
            .find({ _id: { $in: courseIds } })
            .select('title thumbnail')
            .lean()
          : [],
      ]);

      const parentPostIds = comments.map((c) => (c as any).postId).filter(Boolean);
      const parentPosts =
        parentPostIds.length > 0 && postModel
          ? await postModel
            .find({ _id: { $in: parentPostIds } })
            .select('caption media pdfUrl fileType')
            .lean()
          : [];

      const postMap = new Map<string, any>(posts.map((p) => [p._id.toString(), p] as [string, any]));
      const commentMap = new Map<string, any>(comments.map((c) => [c._id.toString(), c] as [string, any]));
      const courseMap = new Map<string, any>(courses.map((c) => [c._id.toString(), c] as [string, any]));
      const parentPostMap = new Map<string, any>(parentPosts.map((p) => [p._id.toString(), p] as [string, any]));

      let socialService: any = null;
      try {
        const { SocialService } = await import('../social/social.service.js');
        socialService = this.moduleRef.get(SocialService, { strict: false });
      } catch {
        // Social module removed in freelance backend
      }

      return Promise.all(
        activities.map(async (act) => {
          const doc = (act.toObject ? act.toObject() : act) as any;
          if ((doc.type === 'follow_request' || doc.type === 'follow') && doc.actorId && doc.actorId._id && socialService) {
            const senderId = doc.actorId._id.toString();
            const recipientId = userId;
            doc.isFollowedByThem = await socialService.isFollowing(recipientId, senderId);
          }

          try {
            if (doc.entityType === 'course' || doc.type === 'course_like') {
              const cid = (doc.metadata?.courseId || doc.entityId)?.toString();
              const course = courseMap.get(cid);
              if (course) {
                doc.entity = {
                  caption: (course as any).title,
                  media: (course as any).thumbnail ? [{ url: (course as any).thumbnail }] : [],
                };
              }
            } else if (
              doc.entityType === 'comment' ||
              ['reply', 'comment_like', 'comment_mention'].includes(doc.type)
            ) {
              const cid = (doc.metadata?.commentId || doc.entityId)?.toString();
              const comment = commentMap.get(cid);
              if (comment) {
                doc.entity = comment;
                const parentPostId = (comment as any).postId?.toString();
                const post = parentPostMap.get(parentPostId);
                if (post) {
                  doc.postEntity = post;
                }
              }
            } else if (
              doc.entityType === 'post' ||
              ['post_like', 'post_comment', 'post_mention', 'post_share'].includes(doc.type)
            ) {
              const pid = (doc.metadata?.postId || doc.entityId)?.toString();
              const post = postMap.get(pid);
              if (post) {
                doc.entity = post;
              }
            }
          } catch (e) {
            this.logger.error(`Failed to fetch activity entity: ${e.message}`);
          }

          return doc;
        })
      );
    }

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
      case 'post_mention':
        return {
          title: `🔔 ${actorName} mentioned you`,
          body: preview || 'You were mentioned in a post',
          type: 'mention',
        };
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
      case 'meeting_invite':
        return {
          title: `📅 Meeting Invite from ${actorName}`,
          body: preview || 'You have been invited to a meeting',
          type: 'meeting',
        };
      case 'meeting_update':
        return {
          title: `📅 Meeting Updated`,
          body: preview || `${actorName} updated a meeting`,
          type: 'meeting',
        };
      case 'community_added':
        return {
          title: `👥 Added to Community`,
          body: `${actorName} added you to a community`,
          type: 'activity',
        };
      case 'group_added':
        return {
          title: `👥 Added to Group`,
          body: `${actorName} added you to a group`,
          type: 'activity',
        };
      case 'post_like':
        return {
          title: `❤️ Post Liked`,
          body: `${actorName} liked your post`,
          type: 'activity',
        };
      case 'story_like':
        return {
          title: `❤️ Story Liked`,
          body: `${actorName} liked your story`,
          type: 'activity',
        };
      case 'course_like':
        return {
          title: `❤️ Course Liked`,
          body: `${actorName} liked your course`,
          type: 'activity',
        };
      case 'post_comment':
        return {
          title: `💬 ${actorName} commented on your post`,
          body: preview || 'Tap to view the comment',
          type: 'activity',
        };
      case 'story_comment':
        return {
          title: `💬 ${actorName} sent a message about your story`,
          body: preview || 'Tap to view the message',
          type: 'activity',
        };
      case 'post_share':
        return {
          title: `🚀 Post Shared`,
          body: `${actorName} shared your post`,
          type: 'activity',
        };
      case 'follow':
        return {
          title: `👤 New Follower`,
          body: `${actorName} started following you`,
          type: 'activity',
        };
      case 'job_applied':
        return {
          title: `💼 New Job Application`,
          body: `${actorName} applied for "${content || 'your job'}"`,
          type: 'activity',
        };
      case 'job_status_update':
        return {
          title: `💼 Job Application Update`,
          body: `Your application for "${content || 'the job'}" has been updated`,
          type: 'activity',
        };
      case 'job_created':
        return {
          title: `💼 New Job Posting`,
          body: `New opportunity: "${content}" at ${actorName}`,
          type: 'activity',
        };
      case 'live_upcoming':
        return {
          title: `📅 Live Class Starting Soon`,
          body: preview || `Get ready! ${actorName} is going live soon.`,
          type: 'meeting',
        };
      case 'live_started':
        return {
          title: `🎥 ${actorName} is LIVE now!`,
          body: preview || `Join the session: "${content || 'Live Class'}"`,
          type: 'meeting',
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
