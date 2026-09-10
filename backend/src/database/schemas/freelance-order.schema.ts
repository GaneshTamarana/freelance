import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema, Types } from 'mongoose';

export type FreelanceOrderDocument = FreelanceOrder & Document;

export enum FreelanceOrderStatus {
  PENDING_SELLER_ACCEPTANCE = 'pending_seller_acceptance',
  AWAITING_PAYMENT = 'awaiting_payment',
  DECLINED = 'declined',
  PENDING_REQUIREMENTS = 'pending_requirements',
  IN_PROGRESS = 'in_progress',
  DELIVERED = 'delivered',
  UNDER_REVIEW = 'under_review',
  REVISION_REQUESTED = 'revision_requested',
  AT_RISK = 'at_risk',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
  DISPUTED = 'disputed',
}

export type MilestoneStatus =
  | 'pending'
  | 'in-progress'
  | 'delivered'
  | 'revision'
  | 'completed'
  | 'released'
  | 'cancelled';

@Schema({ _id: false })
export class DeliveryFile {
  @Prop({ required: true }) name: string;
  @Prop({ required: true }) url: string;
  @Prop({ required: true }) size: string;
  @Prop({ required: true }) type: string;
}
const DeliveryFileSchema = SchemaFactory.createForClass(DeliveryFile);

@Schema()
export class FreelanceMilestone {
  @Prop({ required: true }) title: string;
  @Prop() description?: string;
  @Prop({ required: true }) amount: number;
  @Prop({ required: true }) dueDate: Date;
  @Prop({
    type: String,
    enum: [
      'pending',
      'in-progress',
      'delivered',
      'revision',
      'completed',
      'released',
      'cancelled',
    ],
    default: 'pending',
  })
  status: MilestoneStatus;
  @Prop() completedAt?: Date;
}
const FreelanceMilestoneSchema =
  SchemaFactory.createForClass(FreelanceMilestone);

@Schema({ timestamps: true })
export class FreelanceOrder {
  // Auto-generated human-readable ID like ORD-102938
  @Prop({ required: true, unique: true }) orderId: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true })
  clientId: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true })
  freelancerId: Types.ObjectId;

  // Source: either from a Gig purchase or from a Project proposal acceptance
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Gig' })
  gigId?: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'FreelanceProject' })
  projectId?: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Proposal' })
  proposalId?: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Contract', index: true })
  contractId?: Types.ObjectId;

  @Prop({ required: true }) projectTitle: string;
  @Prop({ required: true }) totalAmount: number;
  @Prop({ default: 'INR' }) currency: string;

  @Prop({ required: true }) deadline: Date;

  @Prop({
    enum: FreelanceOrderStatus,
    default: FreelanceOrderStatus.PENDING_REQUIREMENTS,
  })
  status: string;

  @Prop({ type: [FreelanceMilestoneSchema], default: [] })
  milestones: FreelanceMilestone[];

  // Requirements submitted by client to start the project
  @Prop({ default: false }) requirementsSubmitted: boolean;
  @Prop() requirementsText?: string;

  // Escrow reference
  @Prop() razorpayOrderId?: string;
  @Prop() razorpayPaymentId?: string;
  @Prop({ default: false }) isPaid: boolean;

  @Prop({ enum: ['basic', 'standard', 'premium'] })
  packageType?: string;

  @Prop()
  requestExpiresAt?: Date;

  @Prop()
  paymentExpiresAt?: Date;

  @Prop()
  acceptedAt?: Date;

  @Prop()
  startedAt?: Date;

  // Delivery tracking
  @Prop() deliveryUrl?: string; // Legacy field for single URL
  @Prop({ type: [DeliveryFileSchema], default: [] })
  deliveryFiles: DeliveryFile[];
  @Prop() deliveryNote?: string;
  @Prop() deliveredAt?: Date;
  @Prop() completedAt?: Date;

  // Financial safety
  @Prop({ default: false }) isClaimed: boolean;

  // Revision tracking
  @Prop({ default: 3 }) revisionsAllowed: number;
  @Prop({ default: 0 }) revisionsUsed: number;

  // Live-session tracking (for session-type gigs)
  @Prop({ type: [String], default: [] }) proposedSessionTimes: string[];
  @Prop() sessionDurationMinutes?: number;
  @Prop() scheduledSessionAt?: Date;
  @Prop({
    type: String,
    enum: [
      'not_scheduled',
      'proposed',
      'scheduled',
      'in_progress',
      'completed',
    ],
    default: 'not_scheduled',
  })
  sessionStatus?: string;
  @Prop() sessionStartedAt?: Date;
  @Prop() sessionEndedAt?: Date;
}

export const FreelanceOrderSchema =
  SchemaFactory.createForClass(FreelanceOrder);
FreelanceOrderSchema.index({ clientId: 1 }); // Fast client order listing
FreelanceOrderSchema.index({ clientId: 1, status: 1 });
FreelanceOrderSchema.index({ isPaid: 1, clientId: 1 }); // For recommended clients aggregation
FreelanceOrderSchema.index({ freelancerId: 1, status: 1 });
FreelanceOrderSchema.index({ freelancerId: 1, createdAt: -1 }); // For seller order history
FreelanceOrderSchema.index({ status: 1, updatedAt: -1 }); // For managing active jobs efficiently
FreelanceOrderSchema.index(
  { razorpayPaymentId: 1 },
  { sparse: true, unique: true },
); // Idempotency: one order per payment ID
FreelanceOrderSchema.index({ proposalId: 1 }, { sparse: true, unique: true }); // Prevent duplicate orders per proposal

// Performance optimization for scheduler queries
FreelanceOrderSchema.index({ status: 1, requestExpiresAt: 1 });
FreelanceOrderSchema.index({ status: 1, paymentExpiresAt: 1 });
FreelanceOrderSchema.index({ status: 1, 'milestones.dueDate': 1 });
