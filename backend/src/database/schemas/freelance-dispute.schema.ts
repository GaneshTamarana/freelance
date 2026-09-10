import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';

export type FreelanceDisputeDocument = FreelanceDispute & Document;

export enum DisputeStatus {
  OPEN = 'open',
  UNDER_REVIEW = 'under_review',
  RESOLVED_REFUND = 'resolved_refund',
  RESOLVED_RELEASE = 'resolved_release',
  RESOLVED_PARTIAL = 'resolved_partial',
  CLOSED = 'closed',
}

export enum DisputeReason {
  QUALITY_ISSUE = 'quality_issue',
  DEADLINE_MISSED = 'deadline_missed',
  NON_DELIVERY = 'non_delivery',
  SCOPE_DISPUTE = 'scope_dispute',
  COMMUNICATION_BREAKDOWN = 'communication_breakdown',
  OTHER = 'other',
}

@Schema({ _id: false })
class DisputeMessage {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'User',
    required: false,
    default: null,
  })
  senderId: MongooseSchema.Types.ObjectId | null;

  @Prop({ required: true, enum: ['client', 'freelancer', 'admin'] })
  role: string;

  @Prop({ required: true }) text: string;
  @Prop({ default: Date.now }) timestamp: Date;
}
const DisputeMessageSchema = SchemaFactory.createForClass(DisputeMessage);

@Schema({ timestamps: true })
export class FreelanceDispute {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'FreelanceOrder',
    required: true,
  })
  orderId: MongooseSchema.Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Contract', index: true })
  contractId?: MongooseSchema.Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true })
  raisedBy: MongooseSchema.Types.ObjectId;

  @Prop({ required: true, enum: ['client', 'freelancer'] })
  raisedByRole: string;

  @Prop({ required: true, enum: Object.values(DisputeReason) })
  reason: string;

  @Prop({ required: true, maxlength: 2000 })
  description: string;

  @Prop({
    type: String,
    enum: Object.values(DisputeStatus),
    default: DisputeStatus.OPEN,
  })
  status: string;

  @Prop({ type: [DisputeMessageSchema], default: [] })
  thread: DisputeMessage[];

  @Prop() resolution?: string;
  @Prop() resolvedAt?: Date;
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User' })
  resolvedBy?: MongooseSchema.Types.ObjectId;
  // For RESOLVED_PARTIAL: percentage (0-100) refunded to client; remainder goes to seller
  @Prop({ min: 0, max: 100 }) refundPercent?: number;
}

export const FreelanceDisputeSchema =
  SchemaFactory.createForClass(FreelanceDispute);
FreelanceDisputeSchema.index({ orderId: 1 }, { unique: true });
FreelanceDisputeSchema.index({ raisedBy: 1, status: 1 });
