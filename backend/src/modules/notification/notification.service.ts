import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  Notification,
  NotificationDocument,
  NotificationType,
} from '../../database/schemas/notification.schema.js';

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  constructor(
    @InjectModel(Notification.name)
    private notificationModel: Model<NotificationDocument>,
  ) {}

  async create(payload: {
    recipientId: string;
    title: string;
    message: string;
    type?: NotificationType;
    data?: Record<string, any>;
  }): Promise<NotificationDocument> {
    this.logger.log(
      `Creating notification for user ${payload.recipientId}: ${payload.title}`,
    );
    return this.notificationModel.create({
      ...payload,
      recipientId: new Types.ObjectId(payload.recipientId),
    } as any) as any;
  }

  async getUserNotifications(userId: string, page = 1, limit = 20) {
    const safeLimit = Math.min(limit, 50);
    if (!userId || !Types.ObjectId.isValid(userId)) {
      return { data: [], total: 0, page, limit: safeLimit, totalPages: 0 };
    }
    const skip = (Math.max(1, page) - 1) * safeLimit;
    const [data, total] = await Promise.all([
      this.notificationModel
        .find({ recipientId: new Types.ObjectId(userId) } as any)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(safeLimit)
        .lean(),
      this.notificationModel.countDocuments({
        recipientId: new Types.ObjectId(userId),
      } as any),
    ]);
    return {
      data,
      total,
      page,
      limit: safeLimit,
      totalPages: Math.ceil(total / safeLimit),
    };
  }

  async markAsRead(notificationId: string, userId: string) {
    if (!userId || !Types.ObjectId.isValid(userId) || !notificationId || !Types.ObjectId.isValid(notificationId)) {
      return null;
    }
    return this.notificationModel.findOneAndUpdate(
      {
        _id: new Types.ObjectId(notificationId),
        recipientId: new Types.ObjectId(userId),
      },
      { $set: { isRead: true } },
      { new: true },
    );
  }

  async markAllAsRead(userId: string) {
    if (!userId || !Types.ObjectId.isValid(userId)) return { modifiedCount: 0 };
    return this.notificationModel.updateMany(
      { recipientId: new Types.ObjectId(userId), isRead: false },
      { $set: { isRead: true } },
    );
  }

  async delete(notificationId: string, userId: string): Promise<any> {
    if (!userId || !Types.ObjectId.isValid(userId) || !notificationId || !Types.ObjectId.isValid(notificationId)) {
      return { deletedCount: 0 };
    }
    return this.notificationModel.deleteOne({
      _id: new Types.ObjectId(notificationId),
      recipientId: new Types.ObjectId(userId),
    });
  }

  async deleteAll(userId: string): Promise<any> {
    if (!userId || !Types.ObjectId.isValid(userId)) return { deletedCount: 0 };
    return this.notificationModel.deleteMany({
      recipientId: new Types.ObjectId(userId),
    });
  }
}
