import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';

export type ReportDocument = Report & Document;

@Schema({ timestamps: true })
export class Report {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true })
  reporterId: MongooseSchema.Types.ObjectId;

  @Prop({ required: true, enum: ['user', 'group', 'post', 'story', 'course', 'gig'] })
  reportedEntityType: string;

  @Prop({ required: true, type: MongooseSchema.Types.ObjectId })
  reportedEntityId: MongooseSchema.Types.ObjectId;

  /** For post reports — populated from Posts collection */
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Post' })
  postId: MongooseSchema.Types.ObjectId;

  /** For story reports — populated from Stories collection */
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Story' })
  storyId: MongooseSchema.Types.ObjectId;

  @Prop({ required: true })
  reason: string;

  @Prop()
  description: string;

  @Prop({ type: Number, default: 0, min: 0, max: 100 })
  aiRiskScore: number;

  @Prop({ type: Number, default: 1 })
  flagCount: number;

  @Prop({
    default: 'pending',
    enum: ['pending', 'reviewed', 'resolved', 'dismissed'],
  })
  status: string;
}

export const ReportSchema = SchemaFactory.createForClass(Report);

// Compound index to prevent duplicate reports from same user on same entity
ReportSchema.index({ reporterId: 1, reportedEntityId: 1 }, { unique: false });
