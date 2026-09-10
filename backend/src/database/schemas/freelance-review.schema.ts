import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';

export type FreelanceReviewDocument = FreelanceReview & Document;

@Schema({ timestamps: true })
export class FreelanceReview {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'FreelanceOrder',
    required: true,
  })
  orderId: MongooseSchema.Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Contract', index: true })
  contractId?: MongooseSchema.Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Gig' })
  gigId?: MongooseSchema.Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true })
  reviewerId: MongooseSchema.Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true })
  revieweeId: MongooseSchema.Types.ObjectId;

  @Prop({ required: true, min: 1, max: 5 }) rating: number;
  @Prop({ required: true, maxlength: 1000 }) comment: string;

  // Which party is reviewing (client reviews freelancer, or vice versa)
  @Prop({
    required: true,
    enum: ['client_to_freelancer', 'freelancer_to_client'],
  })
  reviewType: string;
}

export const FreelanceReviewSchema =
  SchemaFactory.createForClass(FreelanceReview);
FreelanceReviewSchema.index({ orderId: 1, reviewType: 1 }, { unique: true });
FreelanceReviewSchema.index({ revieweeId: 1 });
