import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export enum NotificationType {
  INFO = 'info',
  SUCCESS = 'success',
  WARNING = 'warning',
  ERROR = 'error',
  ORDER_UPDATE = 'order_update',
  PROPOSAL_ACCEPTED = 'proposal_accepted',
  PROPOSAL_RECEIVED = 'proposal_received',
  DELIVERY_SUBMITTED = 'delivery_submitted',
  LEVEL_UP = 'level_up',
  PAYMENT_RECEIVED = 'payment_received',
  WITHDRAWAL_REQUESTED = 'withdrawal_requested',
  MESSAGE_RECEIVED = 'message_received',
}

@Schema({ timestamps: true })
export class Notification {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  recipientId: Types.ObjectId;

  @Prop({ required: true })
  title: string;

  @Prop({ required: true })
  message: string;

  @Prop({
    enum: NotificationType,
    default: NotificationType.INFO,
    type: String,
  })
  type: NotificationType;

  @Prop({ default: false })
  isRead: boolean;

  @Prop({ type: Object })
  data: Record<string, any>;
}

export type NotificationDocument = Notification & Document;
export const NotificationSchema = SchemaFactory.createForClass(Notification);

// Auto-delete notifications after 90 days to prevent unbounded collection growth
NotificationSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: 90 * 24 * 60 * 60, name: 'ttl_notifications_90d' },
);
