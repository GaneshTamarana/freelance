import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type FailedRefundDocument = FailedRefund & Document;

export enum RefundReason {
  ORDER_CANCELLED = 'order_cancelled',
  DISPUTE_PARTIAL = 'dispute_partial',
  DISPUTE_FULL = 'dispute_full',
}

@Schema({ timestamps: true })
export class FailedRefund {
  @Prop({ required: true })
  orderId: string;

  @Prop({ required: true })
  razorpayPaymentId: string;

  /** Amount in rupees (not paise). */
  @Prop({ required: true })
  amount: number;

  @Prop({ type: String, enum: RefundReason, required: true })
  reason: RefundReason;

  @Prop({ default: 0 })
  retryCount: number;

  @Prop()
  lastAttemptAt?: Date;

  @Prop()
  lastError?: string;

  /** True once a successful gateway refund is confirmed. */
  @Prop({ default: false })
  resolved: boolean;

  /** Set to true after MAX_REFUND_RETRY_ATTEMPTS to flag for manual admin action. */
  @Prop({ default: false })
  requiresManualReview: boolean;
}

export const FailedRefundSchema = SchemaFactory.createForClass(FailedRefund);

FailedRefundSchema.index({ resolved: 1, retryCount: 1 }); // Scheduler query
FailedRefundSchema.index({ razorpayPaymentId: 1 }); // Dedup guard
