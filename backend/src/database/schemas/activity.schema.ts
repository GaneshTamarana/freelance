import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';

export type ActivityDocument = Activity & Document;

@Schema({ timestamps: true })
export class Activity {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  })
  userId: string; // Recipient

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true })
  actorId: string; // person who triggered the activity

  @Prop({
    type: String,
    enum: [
      // Social
      'mention',
      'post_mention',
      'reply',
      'meeting_invite',
      'meeting_update',
      'meeting_reminder',
      'community_added',
      'group_added',
      'post_like',
      'post_comment',
      'post_share',
      'story_like',
      'story_comment',
      'direct_message',
      'system_alert',
      'follow',
      'follow_request',
      'follow_request_accepted',
      'course_like',
      // Freelance
      'freelance_order_placed',
      'freelance_order_accepted',
      'freelance_order_declined',
      'freelance_order_completed',
      'freelance_order_cancelled',
      'freelance_milestone_done',
      'freelance_payment_released',
      'freelance_dispute_raised',
      'freelance_proposal_accepted',
      // Jobs
      'job_status_update',
    ],
    required: true,
  })
  type: string;

  @Prop({ type: String, required: true })
  entityType: string; // 'message', 'post', 'meeting', 'community', etc.

  @Prop({ type: MongooseSchema.Types.ObjectId, required: true })
  entityId: string; // ID of the related entity

  @Prop({ type: String })
  content: string; // Description or preview text

  @Prop({ type: Object })
  metadata: any; // Additional data (e.g., conversationId, teamId, etc.)

  @Prop({ type: Boolean, default: false })
  isRead: boolean;
}

export const ActivitySchema = SchemaFactory.createForClass(Activity);
